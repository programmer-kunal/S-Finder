import fs from "node:fs";
import path from "node:path";

interface BulkCatalogItem {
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

interface BulkCache {
  generatedAt: string;
  tvmazeItems: BulkCatalogItem[];
  wikidataItems: BulkCatalogItem[];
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
const MAX_CHUNK_BYTES = 80_000; // Keep every SQL file well under D1's 100 KB limit

const CACHE_DIR = path.resolve(__dirname, ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "bulk_catalog.json");
const CHUNKS_DIR = path.resolve(__dirname, "chunks");
const CUSTOM_SEED_FILE = path.resolve(__dirname, "seed_custom_catalog.sql");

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
          console.warn(`[Backoff] HTTP ${res.status} on ${url.slice(0, 80)}... Retrying in ${waitMs}ms (attempt ${attempt + 1})`);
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
        console.warn(`[Backoff] Error (${err?.message || err}) on ${url.slice(0, 80)}... Retrying in ${waitMs}ms (attempt ${attempt + 1})`);
        await sleep(waitMs);
        continue;
      }
      throw err;
    }
  }
  throw new Error(`Exhausted retries for ${url}`);
}

/**
 * Reads existing CUSTOM catalog normalized titles from seed_custom_catalog.sql
 * so bulk ingestion never duplicates or overwrites our 64 hero entries.
 */
function loadExistingCustomKeys(): Set<string> {
  const keys = new Set<string>();
  if (!fs.existsSync(CUSTOM_SEED_FILE)) {
    return keys;
  }
  const sql = fs.readFileSync(CUSTOM_SEED_FILE, "utf8");
  const titleRegex = /'custom-[^']+',\s*'CUSTOM',\s*'[^']+',\s*'(MOVIE|SERIES)',\s*'((?:[^']|'')*)',\s*(?:NULL|'(?:[^']|'')*'),\s*'([^']*)',\s*(\d{4})/g;
  let match: RegExpExecArray | null;
  while ((match = titleRegex.exec(sql)) !== null) {
    const mediaType = match[1];
    const normTitle = match[3];
    const year = match[4];
    keys.add(`${normTitle}|${mediaType}|${year}`);
    keys.add(`${normTitle}|${mediaType}`);
  }
  return keys;
}

// ============================================================================
// PART A: TVmaze Bulk Index Harvester (Target: ~450-500 Series & Anime)
// ============================================================================

async function harvestTvMazeBulk(
  targetCount = 480,
  customKeys: Set<string>
): Promise<{ items: BulkCatalogItem[]; requests: number }> {
  // Remote D1 already holds pages 0..18 (max_id = 4749).
  // Sample mid-catalog (19-22) and modern anime/K-drama/global pages (155-162, 185-188, 210-213).
  const candidatePages = [19, 20, 21, 155, 160, 185, 195, 210, 22, 23];
  const collected: BulkCatalogItem[] = [];
  const seenIds = new Set<string>();
  let requests = 0;

  const excludedShowTypes = new Set(["News", "Talk Show", "Game Show", "Sports", "Variety"]);

  for (const page of candidatePages) {
    if (collected.length >= targetCount) break;

    const url = `https://api.tvmaze.com/shows?page=${page}`;
    console.log(`[TVmaze] Fetching page ${page} (${collected.length}/${targetCount} collected)...`);
    requests++;
    const res = await fetchWithBackoff(url, { headers: { Accept: "application/json" } }, 15000);

    if (res.status === 404) {
      console.log(`[TVmaze] Page ${page} returned 404 (end of index).`);
      await sleep(REQUEST_DELAY_MS);
      continue;
    }
    if (!res.ok) {
      console.warn(`[TVmaze] Page ${page} failed with HTTP ${res.status}, skipping.`);
      await sleep(REQUEST_DELAY_MS);
      continue;
    }

    const shows = (await res.json()) as any[];
    let pageAdded = 0;

    for (const show of shows) {
      if (collected.length >= targetCount) break;
      if (!show || !show.id || !show.name) continue;
      if (excludedShowTypes.has(show.type)) continue;

      const posterUrl = show.image?.medium || show.image?.original;
      if (typeof posterUrl !== "string" || !posterUrl.startsWith("https://")) continue;

      const synopsis = stripHtml(show.summary);
      if (synopsis.length < 40) continue;

      const rating = typeof show.rating?.average === "number" ? show.rating.average : null;
      const weight = typeof show.weight === "number" ? show.weight : 0;
      const isAnime = show.type === "Animation" || (Array.isArray(show.genres) && show.genres.includes("Anime"));

      // Keep well-rated or popular shows (or anime / K-dramas with solid weight)
      if ((rating === null || rating < 6.2) && weight < 65 && !isAnime) continue;

      const normTitle = normalizeTitle(show.name);
      if (!normTitle) continue;

      const releaseYear = typeof show.premiered === "string" && /^\d{4}/.test(show.premiered)
        ? parseInt(show.premiered.substring(0, 4), 10)
        : null;

      if (customKeys.has(`${normTitle}|SERIES|${releaseYear}`) || customKeys.has(`${normTitle}|SERIES`)) {
        continue;
      }

      const id = `tvmaze-${show.id}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const genres: string[] = Array.isArray(show.genres) ? show.genres.filter((g: any) => typeof g === "string") : [];
      if (show.type === "Animation" && show.language === "Japanese" && !genres.includes("Anime")) {
        genres.unshift("Anime");
      }

      const country = show.network?.country?.name || show.webChannel?.country?.name || null;
      const countries = country ? [country] : [];
      const tropeList = [
        ...genres.map(g => g.toLowerCase()),
        typeof show.type === "string" ? show.type.toLowerCase() : "",
        typeof show.language === "string" ? show.language.toLowerCase() : ""
      ].filter(Boolean);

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
        tropeTags: Array.from(new Set(tropeList)).join(" "),
        providerUpdatedAt: typeof show.updated === "number" ? show.updated * 1000 : null
      });
      pageAdded++;
    }

    console.log(`[TVmaze] Page ${page}: accepted ${pageAdded} high-quality shows (total ${collected.length}).`);
    await sleep(REQUEST_DELAY_MS);
  }

  return { items: collected, requests };
}

// ============================================================================
// PART B: Wikidata SPARQL + MediaWiki Batch Movie Harvester (Target: ~400-500 Movies)
// ============================================================================

interface RawMovieCandidate {
  qid: string;
  title: string;
  wikiTitle: string;
  releaseYear: number | null;
  genres: Set<string>;
  countries: Set<string>;
}

const SPARQL_CHUNKS: Array<{ name: string; defaultCountry: string; query: string }> = [
  {
    name: "Indian Cinema (2000-2025)",
    defaultCountry: "India",
    query: `
SELECT ?film ?filmLabel ?wikiTitle ?pubDate WHERE {
  ?film wdt:P31 wd:Q11424 ;
        wdt:P495 wd:Q668 ;
        wdt:P577 ?pubDate ;
        wdt:P345 ?imdb .
  FILTER(?pubDate >= "2000-01-01T00:00:00Z"^^xsd:dateTime && ?pubDate <= "2025-12-31T00:00:00Z"^^xsd:dateTime)
  ?article schema:about ?film ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?wikiTitle .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 220`
  },
  {
    name: "Hollywood & US Cinema (2012-2025)",
    defaultCountry: "United States",
    query: `
SELECT ?film ?filmLabel ?wikiTitle ?pubDate WHERE {
  ?film wdt:P31 wd:Q11424 ;
        wdt:P495 wd:Q30 ;
        wdt:P577 ?pubDate ;
        wdt:P345 ?imdb .
  FILTER(?pubDate >= "2012-01-01T00:00:00Z"^^xsd:dateTime && ?pubDate <= "2025-12-31T00:00:00Z"^^xsd:dateTime)
  ?article schema:about ?film ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?wikiTitle .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 240`
  },
  {
    name: "Korean & Japanese Cinema (2000-2025)",
    defaultCountry: "South Korea",
    query: `
SELECT ?film ?filmLabel ?wikiTitle ?pubDate ?countryLabel WHERE {
  VALUES ?c { wd:Q884 wd:Q17 }
  ?film wdt:P31 wd:Q11424 ;
        wdt:P495 ?c ;
        wdt:P577 ?pubDate ;
        wdt:P345 ?imdb .
  FILTER(?pubDate >= "2000-01-01T00:00:00Z"^^xsd:dateTime && ?pubDate <= "2025-12-31T00:00:00Z"^^xsd:dateTime)
  ?article schema:about ?film ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?wikiTitle .
  ?c rdfs:label ?countryLabel .
  FILTER(LANG(?countryLabel) = "en")
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 180`
  },
  {
    name: "UK & European Cinema (1995-2024)",
    defaultCountry: "United Kingdom",
    query: `
SELECT ?film ?filmLabel ?wikiTitle ?pubDate ?countryLabel WHERE {
  VALUES ?c { wd:Q145 wd:Q142 }
  ?film wdt:P31 wd:Q11424 ;
        wdt:P495 ?c ;
        wdt:P577 ?pubDate ;
        wdt:P345 ?imdb .
  FILTER(?pubDate >= "1995-01-01T00:00:00Z"^^xsd:dateTime && ?pubDate <= "2024-12-31T00:00:00Z"^^xsd:dateTime)
  ?article schema:about ?film ;
           schema:isPartOf <https://en.wikipedia.org/> ;
           schema:name ?wikiTitle .
  ?c rdfs:label ?countryLabel .
  FILTER(LANG(?countryLabel) = "en")
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
LIMIT 180`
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

async function harvestMoviesBulk(
  targetCount = 450,
  customKeys: Set<string>
): Promise<{ items: BulkCatalogItem[]; sparqlRequests: number; wikipediaBatchRequests: number }> {
  const candidateMap = new Map<string, RawMovieCandidate>();
  let sparqlRequests = 0;

  for (const chunk of SPARQL_CHUNKS) {
    console.log(`[Wikidata SPARQL] Running chunk: ${chunk.name}...`);
    sparqlRequests++;
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(chunk.query)}`;
    try {
      const res = await fetchWithBackoff(
        url,
        { headers: { Accept: "application/sparql-results+json" } },
        25000
      );
      if (!res.ok) {
        console.warn(`[Wikidata SPARQL] Chunk "${chunk.name}" failed with HTTP ${res.status}`);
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
        if (!qid.startsWith("Q") || !title || !wikiTitle) continue;
        if (/^Q\d+$/.test(title)) continue; // Unlabeled QID

        const rawPubDate: string = b?.pubDate?.value || "";
        const yearMatch = /^(\d{4})/.exec(rawPubDate);
        const yearVal = yearMatch ? parseInt(yearMatch[1], 10) : null;
        const releaseYear = yearVal && yearVal >= 1900 && yearVal <= 2030 ? yearVal : null;

        let entry = candidateMap.get(qid);
        if (!entry) {
          entry = {
            qid,
            title,
            wikiTitle,
            releaseYear,
            genres: new Set<string>(),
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

      console.log(`[Wikidata SPARQL] Chunk "${chunk.name}": ${bindings.length} bindings -> ${newQids} unique films (total candidates: ${candidateMap.size}).`);
    } catch (err: any) {
      console.warn(`[Wikidata SPARQL] Chunk "${chunk.name}" error: ${err?.message || err}`);
    }
    await sleep(1500);
  }

  // Filter out items already in CUSTOM seed list before batch MediaWiki enrichment
  const filteredCandidates: RawMovieCandidate[] = [];
  const seenNormMovies = new Set<string>();
  for (const c of candidateMap.values()) {
    const normTitle = normalizeTitle(c.title);
    if (!normTitle) continue;
    const key = `${normTitle}|MOVIE|${c.releaseYear}`;
    if (customKeys.has(key) || customKeys.has(`${normTitle}|MOVIE`)) continue;
    if (seenNormMovies.has(key)) continue;
    seenNormMovies.add(key);
    filteredCandidates.push(c);
  }

  // Batch MediaWiki API calls (20 titles per single HTTP request)
  const movies: BulkCatalogItem[] = [];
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
    console.log(`[MediaWiki Batch] Request #${wikipediaBatchRequests} (titles ${i + 1}-${i + batch.length}, verified movies: ${movies.length}/${targetCount})...`);

    try {
      const res = await fetchWithBackoff(mwUrl, { headers: { Accept: "application/json" } }, 15000);
      if (!res.ok) {
        console.warn(`[MediaWiki Batch] HTTP ${res.status} on batch #${wikipediaBatchRequests}, skipping.`);
        await sleep(REQUEST_DELAY_MS);
        continue;
      }

      const data = (await res.json()) as any;
      const queryObj = data?.query || {};
      const pagesObj = queryObj.pages || {};

      // Map normalized / redirected titles back to original requested wikiTitle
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
        if (rawExtract.length < 40) continue;

        // Trim synopsis cleanly to ~420 chars on sentence boundary
        let synopsis = rawExtract;
        if (synopsis.length > 420) {
          const cut = synopsis.slice(0, 420);
          const lastPeriod = cut.lastIndexOf(".");
          synopsis = lastPeriod >= 180 ? cut.slice(0, lastPeriod + 1) : `${cut.trim()}...`;
        }

        const genres = extractGenresFromCategoriesAndExtract(page?.categories || [], synopsis);

        const countries = Array.from(candidate.countries);
        const normTitle = normalizeTitle(candidate.title);
        const tropeTags = [
          ...genres.map(g => g.toLowerCase()),
          ...countries.map(c => c.toLowerCase()),
          "movie",
          "film"
        ].join(" ");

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
          popularityScore: 70.0,
          posterUrl,
          catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
          tropeTags,
          providerUpdatedAt: null
        });
      }
    } catch (err: any) {
      console.warn(`[MediaWiki Batch] Error on batch #${wikipediaBatchRequests}: ${err?.message || err}`);
    }

    await sleep(REQUEST_DELAY_MS);
  }

  return { items: movies, sparqlRequests, wikipediaBatchRequests };
}

// ============================================================================
// PART C: Deduplication & Chunked D1 SQL Generation
// ============================================================================

function deduplicateItems(
  items: BulkCatalogItem[],
  customKeys: Set<string>
): BulkCatalogItem[] {
  const seenIds = new Set<string>();
  const seenProviderKeys = new Set<string>();
  const seenTitleYearKeys = new Set<string>();
  const unique: BulkCatalogItem[] = [];

  for (const item of items) {
    if (seenIds.has(item.id)) continue;
    const provKey = `${item.provider}|${item.providerId}`;
    if (seenProviderKeys.has(provKey)) continue;

    const titleYearKey = `${item.normalizedTitle}|${item.mediaType}|${item.releaseYear ?? ""}`;
    const titleTypeKey = `${item.normalizedTitle}|${item.mediaType}`;
    if (customKeys.has(titleYearKey) || customKeys.has(titleTypeKey)) continue;
    if (seenTitleYearKeys.has(titleYearKey)) continue;

    seenIds.add(item.id);
    seenProviderKeys.add(provKey);
    seenTitleYearKeys.add(titleYearKey);
    unique.push(item);
  }

  return unique;
}

function writeSqlChunks(items: BulkCatalogItem[]): string[] {
  if (!fs.existsSync(CHUNKS_DIR)) {
    fs.mkdirSync(CHUNKS_DIR, { recursive: true });
  } else {
    // Clean old chunk files so no stale SQL remains
    for (const file of fs.readdirSync(CHUNKS_DIR)) {
      if (file.endsWith(".sql")) {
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
    const fileName = `bulk_${chunkIndex < 10 ? "0" + chunkIndex : chunkIndex}.sql`;
    const filePath = path.join(CHUNKS_DIR, fileName);
    const header = `-- S Finder Bulk Ingestion Chunk ${chunkIndex} (${currentSlice.length} items)\n-- Generated: ${new Date(now).toISOString()}\n\n`;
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
      `ON CONFLICT(id) DO UPDATE SET title=excluded.title,normalized_title=excluded.normalized_title,release_year=COALESCE(excluded.release_year,catalog_items.release_year),genres_json=excluded.genres_json,primary_genre=excluded.primary_genre,countries_json=CASE WHEN excluded.countries_json!='[]' THEN excluded.countries_json ELSE catalog_items.countries_json END,primary_country=COALESCE(excluded.primary_country,catalog_items.primary_country),synopsis=CASE WHEN length(COALESCE(excluded.synopsis,''))>length(COALESCE(catalog_items.synopsis,'')) THEN excluded.synopsis ELSE catalog_items.synopsis END,rating=COALESCE(excluded.rating,catalog_items.rating),popularity_score=COALESCE(excluded.popularity_score,catalog_items.popularity_score),poster_url=COALESCE(excluded.poster_url,catalog_items.poster_url),catalog_source=excluded.catalog_source,trope_tags=COALESCE(excluded.trope_tags,catalog_items.trope_tags),indexed_at=excluded.indexed_at;\n`;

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
  const customKeys = loadExistingCustomKeys();
  console.log(`[BulkIngest] Loaded ${customKeys.size} existing CUSTOM protection keys.`);

  let cache: BulkCache | null = null;
  if (!forceRefresh && fs.existsSync(CACHE_FILE)) {
    try {
      cache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) as BulkCache;
      console.log(`[BulkIngest] Loaded cached harvest from ${CACHE_FILE} (${cache.tvmazeItems.length} TVmaze + ${cache.wikidataItems.length} Wikidata).`);
    } catch {
      cache = null;
    }
  }

  if (!cache) {
    const tvmazeRes = await harvestTvMazeBulk(480, customKeys);
    const movieRes = await harvestMoviesBulk(450, customKeys);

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
    console.log(`[BulkIngest] Saved harvest cache to ${CACHE_FILE}.`);
  }

  const combined = deduplicateItems([...cache.tvmazeItems, ...cache.wikidataItems], customKeys);
  const seriesCount = combined.filter(i => i.mediaType === "SERIES").length;
  const movieCount = combined.filter(i => i.mediaType === "MOVIE").length;

  const chunkFiles = writeSqlChunks(combined);
  console.log(`\n========================================================`);
  console.log(`[BulkIngest] Summary:`);
  console.log(`  Total Deduplicated Items : ${combined.length}`);
  console.log(`  TV Series / Anime (TVmaze): ${seriesCount}`);
  console.log(`  Movies (Wikidata+Wiki)    : ${movieCount}`);
  console.log(`  HTTP Requests             : TVmaze=${cache.stats.tvmazeRequests}, SPARQL=${cache.stats.sparqlRequests}, WikiBatch=${cache.stats.wikipediaBatchRequests}`);
  console.log(`  Rate-Limit Retries        : ${cache.stats.rateLimitRetries}`);
  console.log(`  SQL Chunks Written        : ${chunkFiles.length} files (<= ${MAX_CHUNK_BYTES / 1000}KB & <= ${MAX_CHUNK_STATEMENTS} statements/file) in ${CHUNKS_DIR}`);
  console.log(`========================================================`);
}

main().catch(err => {
  console.error("[BulkIngest] Fatal error:", err);
  process.exit(1);
});
