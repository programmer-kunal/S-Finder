import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { extractDeterministicTropes } from "../src/catalog/tropes";

interface ModernCatalogItem {
  id: string;
  provider: "TVMAZE" | "WIKIDATA";
  providerId: string;
  mediaType: "SERIES" | "MOVIE";
  title: string;
  originalTitle: string | null;
  normalizedTitle: string;
  releaseYear: number | null;
  genres: string[];
  primaryGenre: string | null;
  countries: string[];
  primaryCountry: string | null;
  synopsis: string;
  rating: number | null;
  voteCount: number | null;
  popularityScore: number | null;
  posterUrl: string;
  catalogSource: string;
  tropeTags: string;
  providerUpdatedAt: number | null;
}

interface ExistingD1Snapshot {
  existingIds: Set<string>;
  existingProviderKeys: Set<string>;
  existingTitleYearKeys: Set<string>;
  customTitleKeys: Set<string>;
}

interface ModernCache {
  generatedAt: string;
  tvmazeItems: ModernCatalogItem[];
  wikidataItems: ModernCatalogItem[];
  stats: {
    rateLimitRetries: number;
    tvmazeRequests: number;
    sparqlRequests: number;
    wikipediaBatchRequests: number;
  };
}

const USER_AGENT = "SFinderCatalogBot/1.1 (https://github.com/programmer-kunal/S-Finder)";
const REQUEST_DELAY_MS = 400;
const BACKOFF_DELAYS_MS = [2000, 5000, 10000];
const MAX_CHUNK_STATEMENTS = 150;
const MAX_CHUNK_BYTES = 80_000;

const BACKEND_ROOT = path.resolve(__dirname, "..");
const CACHE_DIR = path.resolve(__dirname, ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "modern_2020s.json");
const CHUNKS_DIR = path.resolve(__dirname, "chunks");

let rateLimitRetries = 0;

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalizeTitle(title: string): string {
  return (title || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtml(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function sqlString(value: string | null | undefined): string {
  if (value === null || value === undefined) return "NULL";
  return `'${value.replace(/'/g, "''")}'`;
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

function loadRemoteD1Snapshot(): ExistingD1Snapshot {
  console.log("[ModernIngest] Querying remote D1 snapshot for deduplication...");
  const rows = queryRemoteD1<{
    id: string;
    provider: string;
    provider_id: string;
    media_type: string;
    normalized_title: string;
    release_year: number | null;
  }>("SELECT id, provider, provider_id, media_type, normalized_title, release_year FROM catalog_items;");

  const existingIds = new Set<string>();
  const existingProviderKeys = new Set<string>();
  const existingTitleYearKeys = new Set<string>();
  const customTitleKeys = new Set<string>();

  for (const r of rows) {
    existingIds.add(r.id);
    existingProviderKeys.add(`${r.provider}|${r.provider_id}`);
    const yr = r.release_year ?? "";
    existingTitleYearKeys.add(`${r.normalized_title}|${yr}`);
    existingTitleYearKeys.add(`${r.normalized_title}|${r.media_type}|${yr}`);
    if (r.provider === "CUSTOM" || r.provider === "MANUAL") {
      customTitleKeys.add(`${r.normalized_title}|${r.media_type}|${yr}`);
      customTitleKeys.add(`${r.normalized_title}|${r.media_type}`);
    }
  }

  console.log(`[ModernIngest] Loaded ${rows.length} existing D1 rows (${customTitleKeys.size / 2} protected CUSTOM keys).`);
  return { existingIds, existingProviderKeys, existingTitleYearKeys, customTitleKeys };
}

function computeCombinedTropes(
  title: string,
  synopsis: string,
  genres: string[],
  extraTags: string[] = []
): string {
  const canonicalTropes = extractDeterministicTropes(title, synopsis, genres);
  const all = new Set<string>([
    ...canonicalTropes,
    ...genres.map(g => g.toLowerCase()),
    ...extraTags.map(t => t.toLowerCase()).filter(Boolean)
  ]);
  return Array.from(all).join(" ");
}

// ============================================================================
// PART A: TVmaze Modern 2020-2026 Harvester (Target: ~180-220 Series & Anime)
// ============================================================================

async function harvestModernTvMaze(
  targetCount: number,
  snapshot: ExistingD1Snapshot
): Promise<{ items: ModernCatalogItem[]; requests: number }> {
  // TVmaze pages ~190..315 contain 2020-2026 shows (higher page = newer IDs)
  const candidatePages = [200, 215, 225, 235, 245, 255, 265, 275, 285, 295, 305, 190];
  const collected: ModernCatalogItem[] = [];
  const seenIds = new Set<string>();
  const excludedShowTypes = new Set(["News", "Talk Show", "Game Show", "Sports", "Variety"]);
  let requests = 0;

  for (const page of candidatePages) {
    if (collected.length >= targetCount) break;

    const url = `https://api.tvmaze.com/shows?page=${page}`;
    console.log(`[TVmaze 2020s] Fetching page ${page} (${collected.length}/${targetCount} collected)...`);
    requests++;

    const res = await fetchWithBackoff(url, { headers: { Accept: "application/json" } }, 15000);
    if (res.status === 404) {
      console.log(`[TVmaze 2020s] Page ${page} returned 404, skipping.`);
      await sleep(REQUEST_DELAY_MS);
      continue;
    }
    if (!res.ok) {
      console.warn(`[TVmaze 2020s] Page ${page} returned HTTP ${res.status}, skipping.`);
      await sleep(REQUEST_DELAY_MS);
      continue;
    }

    const shows = (await res.json()) as any[];
    let pageAdded = 0;

    for (const show of shows) {
      if (collected.length >= targetCount) break;
      if (!show || !show.id || !show.name) continue;
      if (excludedShowTypes.has(show.type)) continue;

      // Require 2020-2026 premiere date
      if (typeof show.premiered !== "string" || show.premiered < "2020-01-01" || show.premiered > "2026-12-31") {
        continue;
      }
      const releaseYear = parseInt(show.premiered.substring(0, 4), 10);
      if (isNaN(releaseYear) || releaseYear < 2020 || releaseYear > 2026) continue;

      const posterUrl = show.image?.medium || show.image?.original;
      if (typeof posterUrl !== "string" || !posterUrl.startsWith("https://")) continue;

      const synopsis = stripHtml(show.summary);
      if (synopsis.length < 80) continue;

      const rating = typeof show.rating?.average === "number" ? show.rating.average : null;
      const weight = typeof show.weight === "number" ? show.weight : 0;
      const isAnime = show.type === "Animation" || (Array.isArray(show.genres) && show.genres.includes("Anime"));

      // Keep strong 2020-2026 shows (good rating, strong popularity weight, or modern anime/K-drama)
      if (!((rating !== null && rating >= 6.2) || weight >= 70 || (isAnime && weight >= 45))) {
        continue;
      }

      const normTitle = normalizeTitle(show.name);
      if (!normTitle) continue;

      const id = `tvmaze-${show.id}`;
      if (
        seenIds.has(id) ||
        snapshot.existingIds.has(id) ||
        snapshot.existingProviderKeys.has(`TVMAZE|${show.id}`) ||
        snapshot.existingTitleYearKeys.has(`${normTitle}|${releaseYear}`) ||
        snapshot.customTitleKeys.has(`${normTitle}|SERIES|${releaseYear}`) ||
        snapshot.customTitleKeys.has(`${normTitle}|SERIES`)
      ) {
        continue;
      }
      seenIds.add(id);

      const genres: string[] = Array.isArray(show.genres)
        ? show.genres.filter((g: any) => typeof g === "string")
        : [];
      if (show.type === "Animation" && show.language === "Japanese" && !genres.includes("Anime")) {
        genres.unshift("Anime");
      }
      if (genres.length === 0) genres.push("Drama");

      const country = show.network?.country?.name || show.webChannel?.country?.name || null;
      const countries = country ? [country] : [];
      const tropeTags = computeCombinedTropes(show.name, synopsis, genres, [
        typeof show.type === "string" ? show.type : "",
        typeof show.language === "string" ? show.language : "",
        country || ""
      ]);

      collected.push({
        id,
        provider: "TVMAZE",
        providerId: String(show.id),
        mediaType: "SERIES",
        title: show.name.trim(),
        originalTitle: null,
        normalizedTitle: normTitle,
        releaseYear,
        genres,
        primaryGenre: genres[0] || null,
        countries,
        primaryCountry: country,
        synopsis,
        rating,
        voteCount: null,
        popularityScore: weight,
        posterUrl,
        catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
        tropeTags,
        providerUpdatedAt: typeof show.updated === "number" ? show.updated * 1000 : null
      });
      pageAdded++;
    }

    console.log(`[TVmaze 2020s] Page ${page}: added ${pageAdded} shows (total ${collected.length}).`);
    await sleep(REQUEST_DELAY_MS);
  }

  return { items: collected, requests };
}

// ============================================================================
// PART B: Wikidata SPARQL + MediaWiki Batch 2020-2026 Movies (Target: ~130+)
// ============================================================================

interface RawMovieCandidate {
  qid: string;
  title: string;
  wikiTitle: string;
  releaseYear: number | null;
  countries: Set<string>;
}

const MODERN_MOVIE_SPARQL_CHUNKS: Array<{ name: string; defaultCountry: string; query: string }> = [
  {
    name: "Indian Cinema (2020-2026)",
    defaultCountry: "India",
    query: `
SELECT ?film ?filmLabel ?wikiTitle ?pubDate WHERE {
  ?film wdt:P31 wd:Q11424 ;
        wdt:P495 wd:Q668 ;
        wdt:P577 ?pubDate ;
        wdt:P345 ?imdb .
  FILTER(?pubDate >= "2020-01-01T00:00:00Z"^^xsd:dateTime && ?pubDate <= "2026-12-31T00:00:00Z"^^xsd:dateTime)
  ?article schema:about ?film ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?wikiTitle .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 180`
  },
  {
    name: "Hollywood & US Cinema (2020-2026)",
    defaultCountry: "United States",
    query: `
SELECT ?film ?filmLabel ?wikiTitle ?pubDate WHERE {
  ?film wdt:P31 wd:Q11424 ;
        wdt:P495 wd:Q30 ;
        wdt:P577 ?pubDate ;
        wdt:P345 ?imdb .
  FILTER(?pubDate >= "2020-01-01T00:00:00Z"^^xsd:dateTime && ?pubDate <= "2026-12-31T00:00:00Z"^^xsd:dateTime)
  ?article schema:about ?film ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?wikiTitle .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 220`
  },
  {
    name: "Korean & Japanese / Anime Cinema (2020-2026)",
    defaultCountry: "South Korea",
    query: `
SELECT ?film ?filmLabel ?wikiTitle ?pubDate ?countryLabel WHERE {
  VALUES ?c { wd:Q884 wd:Q17 }
  ?film wdt:P31 wd:Q11424 ;
        wdt:P495 ?c ;
        wdt:P577 ?pubDate ;
        wdt:P345 ?imdb .
  FILTER(?pubDate >= "2020-01-01T00:00:00Z"^^xsd:dateTime && ?pubDate <= "2026-12-31T00:00:00Z"^^xsd:dateTime)
  ?article schema:about ?film ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?wikiTitle .
  ?c rdfs:label ?countryLabel .
  FILTER(LANG(?countryLabel) = "en")
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 160`
  },
  {
    name: "UK & Global Cinema (2020-2026)",
    defaultCountry: "United Kingdom",
    query: `
SELECT ?film ?filmLabel ?wikiTitle ?pubDate ?countryLabel WHERE {
  VALUES ?c { wd:Q145 wd:Q142 wd:Q183 }
  ?film wdt:P31 wd:Q11424 ;
        wdt:P495 ?c ;
        wdt:P577 ?pubDate ;
        wdt:P345 ?imdb .
  FILTER(?pubDate >= "2020-01-01T00:00:00Z"^^xsd:dateTime && ?pubDate <= "2026-12-31T00:00:00Z"^^xsd:dateTime)
  ?article schema:about ?film ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?wikiTitle .
  ?c rdfs:label ?countryLabel .
  FILTER(LANG(?countryLabel) = "en")
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 140`
  }
];

function extractGenresFromCategoriesAndExtract(categories: any[], extract: string): string[] {
  const genreMatchers: Array<[RegExp, string]> = [
    [/\baction\b/i, "Action"],
    [/\bthriller\b|\bsuspense\b/i, "Thriller"],
    [/\bcomedy\b|\bcomic\b/i, "Comedy"],
    [/\bromance\b|\bromantic\b/i, "Romance"],
    [/\bscience fiction\b|\bsci-fi\b/i, "Science-Fiction"],
    [/\bhorror\b/i, "Horror"],
    [/\bmystery\b|\bdetective\b/i, "Mystery"],
    [/\bcrime\b|\bgangster\b|\bheist\b/i, "Crime"],
    [/\badventure\b/i, "Adventure"],
    [/\bfantasy\b/i, "Fantasy"],
    [/\banimated\b|\banimation\b|\banime\b/i, "Animation"],
    [/\bmusical\b/i, "Musical"],
    [/\bhistorical\b|\bhistory\b|\bbiographical\b/i, "History"],
    [/\bdrama\b/i, "Drama"]
  ];

  const haystack = `${categories.map((c: any) => c?.title || "").join(" ")} ${extract}`;
  const found: string[] = [];
  for (const [regex, label] of genreMatchers) {
    if (regex.test(haystack)) {
      found.push(label);
      if (found.length >= 4) break;
    }
  }
  if (found.length === 0) found.push("Drama");
  return found;
}

async function harvestModernMovies(
  targetCount: number,
  snapshot: ExistingD1Snapshot
): Promise<{ items: ModernCatalogItem[]; sparqlRequests: number; wikipediaBatchRequests: number }> {
  const candidateMap = new Map<string, RawMovieCandidate>();
  let sparqlRequests = 0;

  for (const chunk of MODERN_MOVIE_SPARQL_CHUNKS) {
    console.log(`[Wikidata SPARQL 2020s] Running: ${chunk.name}...`);
    sparqlRequests++;
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(chunk.query)}`;
    try {
      const res = await fetchWithBackoff(
        url,
        { headers: { Accept: "application/sparql-results+json" } },
        25000
      );
      if (!res.ok) {
        console.warn(`[Wikidata SPARQL 2020s] "${chunk.name}" HTTP ${res.status}`);
        await sleep(REQUEST_DELAY_MS);
        continue;
      }

      const data = (await res.json()) as any;
      const bindings = data?.results?.bindings || [];
      let newQids = 0;

      for (const b of bindings) {
        const filmUri: string = b?.film?.value || "";
        const qid = filmUri.split("/").pop() || "";
        const title = b?.filmLabel?.value?.trim() || "";
        const wikiTitle = b?.wikiTitle?.value?.trim() || "";
        if (!qid.startsWith("Q") || !title || !wikiTitle || /^Q\d+$/.test(title)) continue;

        const rawPubDate: string = b?.pubDate?.value || "";
        const yearMatch = /^(\d{4})/.exec(rawPubDate);
        const releaseYear = yearMatch ? parseInt(yearMatch[1], 10) : null;
        if (!releaseYear || releaseYear < 2020 || releaseYear > 2026) continue;

        let entry = candidateMap.get(qid);
        if (!entry) {
          entry = {
            qid,
            title,
            wikiTitle,
            releaseYear,
            countries: new Set<string>()
          };
          candidateMap.set(qid, entry);
          newQids++;
        }
        if (b?.countryLabel?.value) {
          const c = b.countryLabel.value.trim();
          entry.countries.add(c === "United States of America" ? "United States" : c);
        } else if (chunk.defaultCountry) {
          entry.countries.add(chunk.defaultCountry);
        }
      }
      console.log(`[Wikidata SPARQL 2020s] "${chunk.name}": ${bindings.length} rows -> ${newQids} unique QIDs.`);
    } catch (err: any) {
      console.warn(`[Wikidata SPARQL 2020s] "${chunk.name}" error: ${err?.message || err}`);
    }
    await sleep(1200);
  }

  const filteredCandidates: RawMovieCandidate[] = [];
  const seenKeys = new Set<string>();

  for (const c of candidateMap.values()) {
    const normTitle = normalizeTitle(c.title);
    if (!normTitle) continue;
    const id = `wikidata-${c.qid}`;
    if (
      snapshot.existingIds.has(id) ||
      snapshot.existingProviderKeys.has(`WIKIDATA|${c.qid}`) ||
      snapshot.existingTitleYearKeys.has(`${normTitle}|${c.releaseYear}`) ||
      snapshot.customTitleKeys.has(`${normTitle}|MOVIE|${c.releaseYear}`) ||
      snapshot.customTitleKeys.has(`${normTitle}|MOVIE`)
    ) {
      continue;
    }
    const localKey = `${normTitle}|${c.releaseYear}`;
    if (seenKeys.has(localKey)) continue;
    seenKeys.add(localKey);
    filteredCandidates.push(c);
  }

  const movies: ModernCatalogItem[] = [];
  let wikipediaBatchRequests = 0;
  const BATCH_SIZE = 20;

  for (let i = 0; i < filteredCandidates.length && movies.length < targetCount; i += BATCH_SIZE) {
    const batch = filteredCandidates.slice(i, i + BATCH_SIZE);
    const titlesParam = batch.map(b => b.wikiTitle).join("|");
    const mwUrl =
      `https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages|extracts|categories` +
      `&piprop=thumbnail&pithumbsize=500&pilicense=any&pilimit=max` +
      `&exintro=1&explaintext=1&exlimit=20&cllimit=max&redirects=1&titles=${encodeURIComponent(titlesParam)}`;

    wikipediaBatchRequests++;
    console.log(`[MediaWiki 2020s Batch #${wikipediaBatchRequests}] Verified movies: ${movies.length}/${targetCount}...`);

    try {
      const res = await fetchWithBackoff(mwUrl, { headers: { Accept: "application/json" } }, 15000);
      if (!res.ok) {
        await sleep(REQUEST_DELAY_MS);
        continue;
      }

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

      const pageByRequestedTitle = new Map<string, any>();
      for (const page of Object.values<any>(pagesObj)) {
        if (!page || page.missing !== undefined) continue;
        const pageTitle: string = page.title || "";
        const reqTitle = redirectMap.get(pageTitle) || normalizeMap.get(pageTitle) || pageTitle;
        pageByRequestedTitle.set(reqTitle, page);
        pageByRequestedTitle.set(pageTitle, page);
      }

      for (const candidate of batch) {
        if (movies.length >= targetCount) break;
        const page = pageByRequestedTitle.get(candidate.wikiTitle) || pageByRequestedTitle.get(candidate.title);
        if (!page) continue;

        const posterUrl: string | undefined = page?.thumbnail?.source;
        if (typeof posterUrl !== "string" || !posterUrl.startsWith("https://")) continue;
        if (posterUrl.toLowerCase().endsWith(".svg") || posterUrl.toLowerCase().includes(".svg.png")) continue;

        const rawExtract: string = (page?.extract || "").replace(/\s+/g, " ").trim();
        if (rawExtract.length < 80) continue;

        let synopsis = rawExtract;
        if (synopsis.length > 420) {
          const cut = synopsis.slice(0, 420);
          const lastPeriod = cut.lastIndexOf(".");
          synopsis = lastPeriod >= 180 ? cut.slice(0, lastPeriod + 1) : `${cut.trim()}...`;
        }

        const genres = extractGenresFromCategoriesAndExtract(page?.categories || [], synopsis);
        const countries = Array.from(candidate.countries);
        const normTitle = normalizeTitle(candidate.title);
        const tropeTags = computeCombinedTropes(candidate.title, synopsis, genres, [
          ...countries,
          "movie",
          "film"
        ]);

        movies.push({
          id: `wikidata-${candidate.qid}`,
          provider: "WIKIDATA",
          providerId: candidate.qid,
          mediaType: "MOVIE",
          title: candidate.title,
          originalTitle: null,
          normalizedTitle: normTitle,
          releaseYear: candidate.releaseYear,
          genres,
          primaryGenre: genres[0] || null,
          countries,
          primaryCountry: countries[0] || null,
          synopsis,
          rating: null,
          voteCount: null,
          popularityScore: 75.0,
          posterUrl,
          catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
          tropeTags,
          providerUpdatedAt: null
        });
      }
    } catch (err: any) {
      console.warn(`[MediaWiki 2020s Batch #${wikipediaBatchRequests}] Error: ${err?.message || err}`);
    }

    await sleep(REQUEST_DELAY_MS);
  }

  return { items: movies, sparqlRequests, wikipediaBatchRequests };
}

function writeModernChunks(items: ModernCatalogItem[]): string[] {
  if (!fs.existsSync(CHUNKS_DIR)) {
    fs.mkdirSync(CHUNKS_DIR, { recursive: true });
  } else {
    for (const file of fs.readdirSync(CHUNKS_DIR)) {
      if (file.startsWith("modern_") && file.endsWith(".sql")) {
        fs.unlinkSync(path.join(CHUNKS_DIR, file));
      }
    }
  }

  const now = Date.now();
  const chunkFiles: string[] = [];
  let currentSlice: string[] = [];
  let currentBytes = 0;

  const flushChunk = () => {
    if (currentSlice.length === 0) return;
    const chunkIndex = chunkFiles.length + 1;
    const fileName = `modern_${chunkIndex < 10 ? "0" + chunkIndex : chunkIndex}.sql`;
    const filePath = path.join(CHUNKS_DIR, fileName);
    const header = `-- S Finder Modern 2020-2026 Chunk ${chunkIndex} (${currentSlice.length} items)\n-- Generated: ${new Date(now).toISOString()}\n\n`;
    fs.writeFileSync(filePath, header + currentSlice.join("\n"), "utf8");
    chunkFiles.push(filePath);
    currentSlice = [];
    currentBytes = 0;
  };

  for (const item of items) {
    const genresJson = JSON.stringify(item.genres);
    const countriesJson = JSON.stringify(item.countries);
    const stmt =
      `INSERT INTO catalog_items (id,provider,provider_id,media_type,title,original_title,normalized_title,release_year,genres_json,primary_genre,countries_json,primary_country,synopsis,rating,vote_count,popularity_score,poster_url,catalog_source,trope_tags,provider_updated_at,indexed_at) ` +
      `VALUES (${sqlString(item.id)},${sqlString(item.provider)},${sqlString(item.providerId)},${sqlString(item.mediaType)},${sqlString(item.title)},${sqlString(item.originalTitle)},${sqlString(item.normalizedTitle)},${item.releaseYear ?? "NULL"},${sqlString(genresJson)},${sqlString(item.primaryGenre)},${sqlString(countriesJson)},${sqlString(item.primaryCountry)},${sqlString(item.synopsis)},${item.rating ?? "NULL"},${item.voteCount ?? "NULL"},${item.popularityScore ?? "NULL"},${sqlString(item.posterUrl)},${sqlString(item.catalogSource)},${sqlString(item.tropeTags)},${item.providerUpdatedAt ?? "NULL"},${now}) ` +
      `ON CONFLICT(id) DO UPDATE SET title=excluded.title,normalized_title=excluded.normalized_title,release_year=COALESCE(excluded.release_year,catalog_items.release_year),genres_json=excluded.genres_json,primary_genre=excluded.primary_genre,countries_json=CASE WHEN excluded.countries_json!='[]' THEN excluded.countries_json ELSE catalog_items.countries_json END,primary_country=COALESCE(excluded.primary_country,catalog_items.primary_country),synopsis=CASE WHEN length(COALESCE(excluded.synopsis,''))>length(COALESCE(catalog_items.synopsis,'')) THEN excluded.synopsis ELSE catalog_items.synopsis END,rating=COALESCE(excluded.rating,catalog_items.rating),popularity_score=COALESCE(excluded.popularity_score,catalog_items.popularity_score),poster_url=COALESCE(excluded.poster_url,catalog_items.poster_url),catalog_source=excluded.catalog_source,trope_tags=COALESCE(excluded.trope_tags,catalog_items.trope_tags),indexed_at=excluded.indexed_at WHERE catalog_items.provider != 'CUSTOM';\n`;

    if (currentSlice.length >= MAX_CHUNK_STATEMENTS || (currentBytes + stmt.length > MAX_CHUNK_BYTES && currentSlice.length > 0)) {
      flushChunk();
    }
    currentSlice.push(stmt);
    currentBytes += Buffer.byteLength(stmt, "utf8");
  }
  flushChunk();

  return chunkFiles;
}

async function main() {
  const forceRefresh = process.argv.includes("--refresh");
  const snapshot = loadRemoteD1Snapshot();

  let cache: ModernCache | null = null;
  if (!forceRefresh && fs.existsSync(CACHE_FILE)) {
    try {
      cache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) as ModernCache;
      console.log(`[ModernIngest] Loaded cached 2020s harvest (${cache.tvmazeItems.length} TVmaze + ${cache.wikidataItems.length} Movies).`);
    } catch {
      cache = null;
    }
  }

  if (!cache) {
    const tvmazeRes = await harvestModernTvMaze(220, snapshot);
    const movieRes = await harvestModernMovies(150, snapshot);

    cache = {
      generatedAt: new Date().toISOString(),
      tvmazeItems: tvmazeRes.items,
      wikidataItems: movieRes.items,
      stats: {
        rateLimitRetries,
        tvmazeRequests: tvmazeRes.requests,
        sparqlRequests: movieRes.sparqlRequests,
        wikipediaBatchRequests: movieRes.wikipediaBatchRequests
      }
    };

    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), "utf8");
    console.log(`[ModernIngest] Saved raw harvest cache to ${CACHE_FILE}.`);
  }

  // Final pass deduplication against snapshot and cross-provider collisions
  const seenIds = new Set<string>();
  const seenTitleYears = new Set<string>();
  const deduped: ModernCatalogItem[] = [];

  for (const item of [...cache.tvmazeItems, ...cache.wikidataItems]) {
    if (
      seenIds.has(item.id) ||
      snapshot.existingIds.has(item.id) ||
      snapshot.existingProviderKeys.has(`${item.provider}|${item.providerId}`) ||
      snapshot.customTitleKeys.has(`${item.normalizedTitle}|${item.mediaType}`)
    ) {
      continue;
    }
    const ty = `${item.normalizedTitle}|${item.mediaType}|${item.releaseYear ?? ""}`;
    if (seenTitleYears.has(ty) || snapshot.existingTitleYearKeys.has(ty)) {
      continue;
    }
    seenIds.add(item.id);
    seenTitleYears.add(ty);
    deduped.push(item);
  }

  const chunkFiles = writeModernChunks(deduped);
  const seriesCount = deduped.filter(i => i.mediaType === "SERIES").length;
  const moviesCount = deduped.filter(i => i.mediaType === "MOVIE").length;

  console.log(`\n========================================================`);
  console.log(`[ModernIngest 2020-2026] Summary:`);
  console.log(`  Total Deduplicated 2020s Items : ${deduped.length}`);
  console.log(`  2020-2026 Series (TVmaze)      : ${seriesCount}`);
  console.log(`  2020-2026 Movies (Wikidata+MW) : ${moviesCount}`);
  console.log(`  HTTP Requests                  : TVmaze=${cache.stats.tvmazeRequests}, SPARQL=${cache.stats.sparqlRequests}, MWBatch=${cache.stats.wikipediaBatchRequests}`);
  console.log(`  Rate-Limit Retries             : ${cache.stats.rateLimitRetries}`);
  console.log(`  SQL Chunks Written             : ${chunkFiles.length} files (modern_*.sql <= 80KB)`);
  console.log(`========================================================`);
}

main().catch(err => {
  console.error("[ModernIngest] Fatal error:", err);
  process.exit(1);
});
