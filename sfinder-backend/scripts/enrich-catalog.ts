import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { TROPE_DICTIONARY } from "../src/catalog/tropes";

interface RemoteStubWikidataRow {
  id: string;
  provider_id: string;
  title: string;
  original_title: string | null;
  release_year: number | null;
  synopsis: string | null;
  poster_url: string | null;
  genres_json: string;
}

interface RemoteUntaggedRow {
  id: string;
  provider: string;
  title: string;
  synopsis: string | null;
  genres_json: string;
  trope_tags: string | null;
}

interface EnrichedWikidataRecord {
  id: string;
  qid: string;
  title: string;
  wikiTitle: string | null;
  enrichedSynopsis: string | null;
  enrichedPosterUrl: string | null;
  enrichedOriginalTitle: string | null;
}

interface EnrichCache {
  generatedAt: string;
  stubRowsQueried: number;
  untaggedRowsQueried: number;
  enrichedRecords: EnrichedWikidataRecord[];
  untaggedRows: RemoteUntaggedRow[];
  stats: {
    wikidataBatchRequests: number;
    mediaWikiBatchRequests: number;
    rateLimitRetries: number;
  };
}

const USER_AGENT = "SFinderCatalogBot/1.1 (https://github.com/programmer-kunal/S-Finder)";
const REQUEST_DELAY_MS = 400;
const BACKOFF_DELAYS_MS = [2000, 5000, 10000];
const MAX_CHUNK_STATEMENTS = 150;
const MAX_CHUNK_BYTES = 80_000;

const BACKEND_ROOT = path.resolve(__dirname, "..");
const CACHE_DIR = path.resolve(__dirname, ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "enrich_wikidata.json");
const CHUNKS_DIR = path.resolve(__dirname, "chunks");

let rateLimitRetries = 0;

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function sqlString(value: string | null | undefined): string {
  if (value === null || value === undefined) return "NULL";
  return `'${value.replace(/'/g, "''")}'`;
}

function queryRemoteD1<T = any>(sql: string): T[] {
  const singleLineSql = sql.replace(/\s+/g, " ").trim();
  const cmd = `npx wrangler d1 execute sfinder-catalog --remote --json --command "${singleLineSql.replace(/"/g, '\\"')}"`;
  const raw = execSync(cmd, {
    cwd: BACKEND_ROOT,
    encoding: "utf8",
    maxBuffer: 25 * 1024 * 1024
  });
  const parsed = JSON.parse(raw);
  const firstResult = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!firstResult?.success) {
    throw new Error(`Remote D1 query failed: ${raw}`);
  }
  return (firstResult.results || []) as T[];
}

async function fetchWithBackoff(
  url: string,
  options: RequestInit = {},
  timeoutMs = 15000
): Promise<Response> {
  const headers = new Headers(options.headers || {});
  if (!headers.has("User-Agent")) {
    headers.set("User-Agent", USER_AGENT);
  }

  for (let attempt = 0; attempt <= BACKOFF_DELAYS_MS.length; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal
      });
      clearTimeout(timer);

      if (res.status === 429 || res.status === 503 || res.status === 504) {
        if (attempt < BACKOFF_DELAYS_MS.length) {
          rateLimitRetries++;
          const waitMs = BACKOFF_DELAYS_MS[attempt];
          console.warn(`[Backoff] HTTP ${res.status} on ${url.slice(0, 80)}... Retrying in ${waitMs}ms`);
          await sleep(waitMs);
          continue;
        }
      }
      return res;
    } catch (err: any) {
      clearTimeout(timer);
      if (attempt < BACKOFF_DELAYS_MS.length) {
        rateLimitRetries++;
        const waitMs = BACKOFF_DELAYS_MS[attempt];
        console.warn(`[Backoff] Error (${err?.message || err}) on ${url.slice(0, 80)}... Retrying in ${waitMs}ms`);
        await sleep(waitMs);
        continue;
      }
      throw err;
    }
  }
  throw new Error(`Exhausted retries for ${url}`);
}

function cleanSynopsis(rawExtract: string): string | null {
  const cleaned = (rawExtract || "").replace(/\s+/g, " ").trim();
  if (cleaned.length < 40) return null;
  if (/\bmay refer to\b/i.test(cleaned.slice(0, 120))) return null;

  if (cleaned.length <= 450) return cleaned;
  const cut = cleaned.slice(0, 450);
  const lastPeriod = cut.lastIndexOf(".");
  return lastPeriod >= 160 ? cut.slice(0, lastPeriod + 1) : `${cut.trim()}...`;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWordMatch(text: string, term: string): boolean {
  const regex = new RegExp(`\\b${escapeRegex(term.toLowerCase())}\\b`, "i");
  return regex.test(text);
}

/**
 * Deterministic, high-precision canonical trope extractor backed by TROPE_DICTIONARY.
 * Strictly avoids speculative guessing: requires either a canonical/multi-word phrase hit
 * or >= 2 distinct word-boundary keyword/synonym hits (with domain guards on generic words).
 */
function extractDeterministicTropes(
  title: string,
  synopsis: string | null,
  genresJson: string
): string[] {
  let genres: string[] = [];
  try {
    const parsed = JSON.parse(genresJson || "[]");
    if (Array.isArray(parsed)) {
      genres = parsed.filter((g): g is string => typeof g === "string");
    }
  } catch {
    genres = [];
  }

  const combinedText = `${title || ""} ${synopsis || ""} ${genres.join(" ")}`.toLowerCase();
  if (combinedText.trim().length < 10) return [];

  const matchedTags = new Set<string>();
  const genresLower = genres.map(g => g.toLowerCase());

  for (const [tropeKey, def] of Object.entries(TROPE_DICTIONARY)) {
    // 1. Canonical phrase match
    if (hasWordMatch(combinedText, tropeKey)) {
      // Special guard for family comedy: require comedy genre or explicit sitcom/family comedy phrasing
      if (tropeKey === "family comedy" && !genresLower.some(g => g.includes("comedy")) && !hasWordMatch(combinedText, "sitcom")) {
        continue;
      }
      matchedTags.add(def.canonical);
      continue;
    }

    // 2. Multi-word synonym match (high specificity)
    const multiWordHit = def.synonyms.some(syn => syn.includes(" ") && hasWordMatch(combinedText, syn));
    if (multiWordHit) {
      if (tropeKey === "time travel" && !genresLower.some(g => g.includes("sci") || g.includes("fantasy") || g.includes("mystery") || g.includes("supernatural")) && !hasWordMatch(combinedText, "time travel") && !hasWordMatch(combinedText, "time loop")) {
        continue;
      }
      matchedTags.add(def.canonical);
      continue;
    }

    // 3. Multi-token keyword/synonym co-occurrence (>= 2 distinct terms)
    const candidateTerms = Array.from(new Set([...def.keywords, ...def.synonyms]));
    const hits = candidateTerms.filter(t => hasWordMatch(combinedText, t));

    if (tropeKey === "time travel") {
      // Prevent false hits on ordinary historical dramas mentioning "time" and "past"
      const hasTemporalTrigger = hits.some(h => ["loop", "time loop", "time travel", "timeline", "temporal", "time slip", "dimension"].includes(h));
      if (hasTemporalTrigger && hits.length >= 2) {
        matchedTags.add(def.canonical);
      }
    } else if (tropeKey === "family comedy") {
      const hasComedy = genresLower.some(g => g.includes("comedy")) || hits.includes("comedy") || hits.includes("sitcom");
      const hasFamily = hits.includes("family") || hits.includes("household");
      if (hasComedy && hasFamily) {
        matchedTags.add(def.canonical);
      }
    } else if (hits.length >= 2) {
      matchedTags.add(def.canonical);
    }
  }

  return Array.from(matchedTags);
}

// ============================================================================
// PASS A: Backfill Stub Wikidata Movies via Wikidata wbgetentities + MediaWiki
// ============================================================================

async function enrichStubWikidataMovies(
  stubRows: RemoteStubWikidataRow[]
): Promise<{
  records: EnrichedWikidataRecord[];
  wikidataBatchRequests: number;
  mediaWikiBatchRequests: number;
}> {
  const qids = Array.from(new Set(stubRows.map(r => r.provider_id).filter(q => /^Q\d+$/.test(q))));
  console.log(`[Pass A] Resolving ${qids.length} stub Wikidata QIDs in batches of 50...`);

  const qidMeta = new Map<string, { wikiTitle: string | null; originalTitle: string | null }>();
  let wikidataBatchRequests = 0;

  for (let i = 0; i < qids.length; i += 50) {
    const batch = qids.slice(i, i + 50);
    wikidataBatchRequests++;
    const wdUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(
      batch.join("|")
    )}&props=sitelinks|claims|labels&sitefilter=enwiki&languages=en&format=json`;

    console.log(`[Wikidata wbgetentities] Batch #${wikidataBatchRequests} (${i + 1}-${i + batch.length}/${qids.length})...`);
    const res = await fetchWithBackoff(wdUrl, { headers: { Accept: "application/json" } }, 15000);
    if (res.ok) {
      const data = (await res.json()) as any;
      const entities = data?.entities || {};
      for (const qid of batch) {
        const ent = entities[qid];
        if (!ent) continue;
        const wikiTitle: string | null = ent?.sitelinks?.enwiki?.title || null;
        const p1476 = ent?.claims?.P1476?.[0]?.mainsnak?.datavalue?.value?.text;
        const enLabel = ent?.labels?.en?.value;
        const originalTitle =
          typeof p1476 === "string" && p1476.trim() !== "" && p1476.trim() !== enLabel
            ? p1476.trim()
            : null;
        qidMeta.set(qid, { wikiTitle, originalTitle });
      }
    } else {
      console.warn(`[Wikidata wbgetentities] HTTP ${res.status} on batch #${wikidataBatchRequests}`);
    }
    await sleep(REQUEST_DELAY_MS);
  }

  // Group stub rows with a resolved wikiTitle (or fallback to title) for MediaWiki batch query
  const targets = stubRows.map(row => {
    const meta = qidMeta.get(row.provider_id);
    return {
      row,
      wikiTitle: meta?.wikiTitle || row.title,
      hasOfficialSitelink: Boolean(meta?.wikiTitle),
      originalTitle: meta?.originalTitle || null
    };
  });

  const wikiDetailsByTitle = new Map<string, { synopsis: string | null; posterUrl: string | null }>();
  const uniqueWikiTitles = Array.from(new Set(targets.map(t => t.wikiTitle).filter(Boolean)));
  let mediaWikiBatchRequests = 0;

  console.log(`[Pass A] Fetching MediaWiki pageimages|extracts for ${uniqueWikiTitles.length} titles (20/request)...`);

  for (let i = 0; i < uniqueWikiTitles.length; i += 20) {
    const batch = uniqueWikiTitles.slice(i, i + 20);
    mediaWikiBatchRequests++;
    const mwUrl =
      `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages|extracts` +
      `&piprop=thumbnail&pithumbsize=500&pilicense=any&pilimit=max` +
      `&exintro=1&explaintext=1&exlimit=20&redirects=1&titles=${encodeURIComponent(batch.join("|"))}`;

    console.log(`[MediaWiki Batch] Request #${mediaWikiBatchRequests} (${i + 1}-${i + batch.length}/${uniqueWikiTitles.length})...`);
    const res = await fetchWithBackoff(mwUrl, { headers: { Accept: "application/json" } }, 15000);

    if (res.ok) {
      const data = (await res.json()) as any;
      const queryObj = data?.query || {};
      const pagesObj = queryObj.pages || {};

      const normalizeMap = new Map<string, string>();
      for (const n of queryObj.normalized || []) {
        normalizeMap.set(n.to, n.from);
      }
      const redirectMap = new Map<string, string>();
      for (const r of queryObj.redirects || []) {
        const origFrom = normalizeMap.get(r.from) || r.from;
        redirectMap.set(r.to, origFrom);
      }

      for (const page of Object.values<any>(pagesObj)) {
        if (!page || page.missing !== undefined) continue;
        const pageTitle: string = page.title || "";
        const reqTitle = redirectMap.get(pageTitle) || normalizeMap.get(pageTitle) || pageTitle;

        let posterUrl: string | null = page?.thumbnail?.source || null;
        if (
          typeof posterUrl !== "string" ||
          !posterUrl.startsWith("https://") ||
          posterUrl.toLowerCase().endsWith(".svg") ||
          posterUrl.toLowerCase().includes(".svg.png")
        ) {
          posterUrl = null;
        }

        const synopsis = cleanSynopsis(page?.extract || "");
        // Guard against non-film disambiguation matches when no enwiki sitelink existed
        const isFilmLike = !synopsis || /\b(film|movie|cinema|directed by|animated|documentary|screenplay)\b/i.test(synopsis.slice(0, 260));
        const safeSynopsis = isFilmLike ? synopsis : null;
        const safePoster = isFilmLike ? posterUrl : null;

        wikiDetailsByTitle.set(reqTitle, { synopsis: safeSynopsis, posterUrl: safePoster });
        wikiDetailsByTitle.set(pageTitle, { synopsis: safeSynopsis, posterUrl: safePoster });
      }
    } else {
      console.warn(`[MediaWiki Batch] HTTP ${res.status} on batch #${mediaWikiBatchRequests}`);
    }

    await sleep(REQUEST_DELAY_MS);
  }

  const records: EnrichedWikidataRecord[] = targets.map(t => {
    const mw = wikiDetailsByTitle.get(t.wikiTitle);
    const currentSynLen = (t.row.synopsis || "").trim().length;
    const candidateSyn = mw?.synopsis || null;
    const enrichedSynopsis =
      candidateSyn && currentSynLen < 80 && candidateSyn.length > currentSynLen
        ? candidateSyn
        : null;

    const currentPoster = (t.row.poster_url || "").trim();
    const enrichedPosterUrl = !currentPoster && mw?.posterUrl ? mw.posterUrl : null;

    const currentOrig = (t.row.original_title || "").trim();
    const enrichedOriginalTitle = !currentOrig && t.originalTitle ? t.originalTitle : null;

    return {
      id: t.row.id,
      qid: t.row.provider_id,
      title: t.row.title,
      wikiTitle: t.hasOfficialSitelink ? t.wikiTitle : null,
      enrichedSynopsis,
      enrichedPosterUrl,
      enrichedOriginalTitle
    };
  });

  return { records, wikidataBatchRequests, mediaWikiBatchRequests };
}

// ============================================================================
// Chunked SQL Output
// ============================================================================

function writeEnrichChunks(statements: string[]): string[] {
  if (!fs.existsSync(CHUNKS_DIR)) {
    fs.mkdirSync(CHUNKS_DIR, { recursive: true });
  } else {
    for (const file of fs.readdirSync(CHUNKS_DIR)) {
      if (file.startsWith("enrich_") && file.endsWith(".sql")) {
        fs.unlinkSync(path.join(CHUNKS_DIR, file));
      }
    }
  }

  const nowIso = new Date().toISOString();
  const files: string[] = [];
  let current: string[] = [];
  let currentBytes = 0;

  const flush = () => {
    if (current.length === 0) return;
    const idx = files.length + 1;
    const name = `enrich_${idx < 10 ? "0" + idx : idx}.sql`;
    const filePath = path.join(CHUNKS_DIR, name);
    const header = `-- S Finder Catalog Enrichment Chunk ${idx} (${current.length} statements)\n-- Generated: ${nowIso}\n\n`;
    fs.writeFileSync(filePath, header + current.join("\n"), "utf8");
    files.push(filePath);
    current = [];
    currentBytes = 0;
  };

  for (const stmt of statements) {
    const line = `${stmt.trim()}\n`;
    const bytes = Buffer.byteLength(line, "utf8");
    if (current.length >= MAX_CHUNK_STATEMENTS || (currentBytes + bytes > MAX_CHUNK_BYTES && current.length > 0)) {
      flush();
    }
    current.push(line);
    currentBytes += bytes;
  }
  flush();

  return files;
}

async function main() {
  const forceRefresh = process.argv.includes("--refresh");
  let cache: EnrichCache | null = null;

  if (!forceRefresh && fs.existsSync(CACHE_FILE)) {
    try {
      cache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) as EnrichCache;
      console.log(`[Enrich] Loaded cached data from ${CACHE_FILE} (${cache.enrichedRecords.length} Pass A + ${cache.untaggedRows.length} Pass B candidates).`);
    } catch {
      cache = null;
    }
  }

  if (!cache) {
    console.log("[Enrich] Querying remote D1 for Pass A (stub WIKIDATA movies)...");
    const stubRows = queryRemoteD1<RemoteStubWikidataRow>(`
      SELECT id, provider_id, title, original_title, release_year, synopsis, poster_url, genres_json
      FROM catalog_items
      WHERE provider = 'WIKIDATA'
        AND (LENGTH(COALESCE(synopsis, '')) < 80 OR poster_url IS NULL OR trim(poster_url) = '')
    `);

    console.log("[Enrich] Querying remote D1 for Pass B (missing trope_tags)...");
    const untaggedRows = queryRemoteD1<RemoteUntaggedRow>(`
      SELECT id, provider, title, synopsis, genres_json, trope_tags
      FROM catalog_items
      WHERE (trope_tags IS NULL OR trim(trope_tags) = '')
        AND provider != 'CUSTOM'
    `);

    const passA = await enrichStubWikidataMovies(stubRows);

    cache = {
      generatedAt: new Date().toISOString(),
      stubRowsQueried: stubRows.length,
      untaggedRowsQueried: untaggedRows.length,
      enrichedRecords: passA.records,
      untaggedRows,
      stats: {
        wikidataBatchRequests: passA.wikidataBatchRequests,
        mediaWikiBatchRequests: passA.mediaWikiBatchRequests,
        rateLimitRetries
      }
    };

    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), "utf8");
    console.log(`[Enrich] Saved cache to ${CACHE_FILE}.`);
  }

  // Build Pass A SQL UPDATE statements + track newly enriched synopses for Pass B
  const statements: string[] = [];
  const enrichedSynopsisMap = new Map<string, string>();
  let passASynopsisCount = 0;
  let passAPosterCount = 0;
  let passAOrigTitleCount = 0;
  let passARowsUpdated = 0;

  for (const rec of cache.enrichedRecords) {
    const sets: string[] = [];
    if (rec.enrichedSynopsis) {
      sets.push(`synopsis = CASE WHEN LENGTH(COALESCE(synopsis, '')) < 80 THEN ${sqlString(rec.enrichedSynopsis)} ELSE synopsis END`);
      enrichedSynopsisMap.set(rec.id, rec.enrichedSynopsis);
      passASynopsisCount++;
    }
    if (rec.enrichedPosterUrl) {
      sets.push(`poster_url = CASE WHEN poster_url IS NULL OR trim(poster_url) = '' THEN ${sqlString(rec.enrichedPosterUrl)} ELSE poster_url END`);
      passAPosterCount++;
    }
    if (rec.enrichedOriginalTitle) {
      sets.push(`original_title = CASE WHEN original_title IS NULL OR trim(original_title) = '' THEN ${sqlString(rec.enrichedOriginalTitle)} ELSE original_title END`);
      passAOrigTitleCount++;
    }

    if (sets.length > 0) {
      if (rec.enrichedPosterUrl || rec.enrichedSynopsis) {
        sets.push(`catalog_source = 'Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)'`);
      }
      statements.push(`UPDATE catalog_items SET ${sets.join(", ")} WHERE id = ${sqlString(rec.id)} AND provider = 'WIKIDATA';`);
      passARowsUpdated++;
    }
  }

  // Build Pass B SQL UPDATE statements for deterministic verified trope tags
  let passBRowsTagged = 0;
  let passBSkippedNoMatch = 0;

  for (const row of cache.untaggedRows) {
    if (row.provider === "CUSTOM") continue;
    const effectiveSynopsis = enrichedSynopsisMap.get(row.id) || row.synopsis;
    const tropes = extractDeterministicTropes(row.title, effectiveSynopsis, row.genres_json);
    if (tropes.length === 0) {
      passBSkippedNoMatch++;
      continue;
    }

    const tropeStr = tropes.join(", ");
    statements.push(
      `UPDATE catalog_items SET trope_tags = ${sqlString(tropeStr)} WHERE id = ${sqlString(row.id)} AND (trope_tags IS NULL OR trim(trope_tags) = '') AND provider != 'CUSTOM';`
    );
    passBRowsTagged++;
  }

  const chunkFiles = writeEnrichChunks(statements);

  console.log(`\n========================================================`);
  console.log(`[Enrich] Summary:`);
  console.log(`  Pass A Stub Wikidata Queried : ${cache.stubRowsQueried}`);
  console.log(`  Pass A Rows Updated          : ${passARowsUpdated}`);
  console.log(`    - Enriched Synopses        : ${passASynopsisCount}`);
  console.log(`    - Enriched Posters         : ${passAPosterCount}`);
  console.log(`    - Enriched Original Titles : ${passAOrigTitleCount}`);
  console.log(`  Pass B Untagged Rows Queried : ${cache.untaggedRowsQueried}`);
  console.log(`  Pass B Rows Trope-Tagged     : ${passBRowsTagged}`);
  console.log(`  Pass B Skipped (no clear match): ${passBSkippedNoMatch}`);
  console.log(`  HTTP Requests                : Wikidata=${cache.stats.wikidataBatchRequests}, MediaWiki=${cache.stats.mediaWikiBatchRequests}`);
  console.log(`  Rate-Limit Retries           : ${cache.stats.rateLimitRetries}`);
  console.log(`  Total SQL UPDATE Statements  : ${statements.length}`);
  console.log(`  Chunk Files Written          : ${chunkFiles.length} (enrich_*.sql) in ${CHUNKS_DIR}`);
  console.log(`========================================================`);
}

main().catch(err => {
  console.error("[Enrich] Fatal error:", err);
  process.exit(1);
});
