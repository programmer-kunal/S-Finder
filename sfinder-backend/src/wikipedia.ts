import { Candidate, VerifiedEntertainmentItem } from "./types";
import { normalizeCountryString, COUNTRY_ALIAS_MAP } from "./tvmaze";

export class WikipediaBudgetExceededError extends Error {
  constructor(message = "Exceeded maximum allowed Wikipedia API requests budget") {
    super(message);
    this.name = "WikipediaBudgetExceededError";
  }
}

export class WikipediaError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = "WikipediaError";
  }
}

export interface WikipediaSearchResultItem {
  pageid: number;
  title: string;
  snippet?: string;
}

export interface WikipediaPageSummary {
  type?: string;
  title: string;
  displaytitle?: string;
  pageid?: number;
  extract?: string;
  description?: string;
  thumbnail?: { source: string; width: number; height: number };
  originalimage?: { source: string; width: number; height: number };
  content_urls?: { desktop?: { page?: string } };
}

const COMMON_GENRE_KEYWORDS: [RegExp, string][] = [
  [/\b(action)\b/i, "Action"],
  [/\b(comedy|romantic comedy|rom-com|sitcom)\b/i, "Comedy"],
  [/\b(drama|melodrama)\b/i, "Drama"],
  [/\b(romance|romantic)\b/i, "Romance"],
  [/\b(thriller|psychological thriller)\b/i, "Thriller"],
  [/\b(sci-fi|science fiction)\b/i, "Science Fiction"],
  [/\b(horror|supernatural)\b/i, "Horror"],
  [/\b(mystery|detective|whodunit)\b/i, "Mystery"],
  [/\b(crime|gangster|noir)\b/i, "Crime"],
  [/\b(fantasy)\b/i, "Fantasy"],
  [/\b(anime)\b/i, "Anime"],
  [/\b(animation|animated)\b/i, "Animation"],
  [/\b(documentary|docuseries)\b/i, "Documentary"],
  [/\b(adventure)\b/i, "Adventure"],
  [/\b(family|children)\b/i, "Family"],
  [/\b(history|historical|period drama)\b/i, "History"],
  [/\b(war|military)\b/i, "War"],
  [/\b(musical|music)\b/i, "Musical"]
];

const DISQUALIFIED_DESCRIPTION_PATTERNS = [
  /\b(disambiguation page)\b/i,
  /\b(album|soundtrack|song|single|discography|extended play|ep)\b/i,
  /\b(actor|actress|director|producer|screenwriter|filmmaker|politician|footballer|cricketer|person|musician|singer)\b/i,
  /\b(village|city|town|municipality|county|river|lake|mountain|railway station)\b/i,
  /\b(video game|board game|card game)\b/i,
  /\b(company|business|airline|organization|university|school|institute)\b/i,
  /\b(list of|index of|awards and nominations)\b/i
];

const MOVIE_PATTERNS = /\b(film|movie|feature film|motion picture|telefilm)\b/i;
const TV_PATTERNS = /\b(television series|tv series|tv show|drama series|sitcom|miniseries|anime series|soap opera|telenovela|web series|animated series|docuseries)\b/i;

/**
 * Strips provider and Wikipedia disambiguation suffixes from a title.
 * e.g. "Inception (film)" -> "Inception"
 *      "Dark (TV series)" -> "Dark"
 *      "Avatar (2009 film)" -> "Avatar"
 *      "Yeh Rishta Kya Kehlata Hai (Indian TV series)" -> "Yeh Rishta Kya Kehlata Hai"
 */
export function stripWikipediaTitleSuffix(rawTitle: string): string {
  if (!rawTitle) return "";
  return rawTitle
    .replace(/\s*\((?:\d{4}\s+)?(?:film|movie|television series|tv series|miniseries|anime series|anime|indian tv series|web series|serial|franchise|soundtrack)[^)]*\)$/i, "")
    .trim();
}

export class WikipediaResolver {
  private callCount = 0;

  constructor(
    private baseUrl = "https://en.wikipedia.org",
    private timeoutMs = 2500,
    private maxCalls = 6,
    private attribution = "Data provided by Wikipedia (CC BY-SA 4.0)",
    private fetchFn: typeof fetch = fetch
  ) {}

  getCallCount(): number {
    return this.callCount;
  }

  private incrementAndCheckBudget() {
    if (this.callCount >= this.maxCalls) {
      throw new WikipediaBudgetExceededError(
        `Exceeded maximum allowed Wikipedia API requests budget (max ${this.maxCalls})`
      );
    }
    this.callCount++;
  }

  /**
   * Searches Wikipedia for entertainment pages matching the query.
   */
  async search(query: string, limit = 5): Promise<WikipediaSearchResultItem[]> {
    this.incrementAndCheckBudget();

    const cleanQuery = query.trim();
    if (!cleanQuery) return [];

    const url = `${this.baseUrl}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQuery)}&srlimit=${limit}&format=json&utf8=1`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const res = await this.fetchFn(url, {
        headers: {
          "Accept": "application/json",
          "User-Agent": "SFinderCatalogBot/1.1 (https://github.com/programmer-kunal/S-Finder)"
        },
        signal: controller.signal
      });

      if (!res.ok) {
        throw new WikipediaError(`Wikipedia search failed with HTTP ${res.status}`, res.status);
      }

      const data = await res.json() as any;
      const searchItems = data?.query?.search || [];

      return searchItems.map((item: any) => ({
        pageid: item.pageid,
        title: item.title,
        snippet: item.snippet ? item.snippet.replace(/<[^>]+>/g, "") : undefined
      }));
    } catch (err: any) {
      if (err.name === "AbortError") {
        throw new WikipediaError("Wikipedia search timed out");
      }
      if (err instanceof WikipediaError || err instanceof WikipediaBudgetExceededError) {
        throw err;
      }
      throw new WikipediaError(`Wikipedia network failure: ${err.message}`);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Fetches the clean REST summary for a Wikipedia article.
   */
  async fetchPageSummary(pageTitle: string): Promise<WikipediaPageSummary | null> {
    this.incrementAndCheckBudget();

    const normalizedTitle = pageTitle.trim().replace(/\s+/g, "_");
    if (!normalizedTitle) return null;

    const url = `${this.baseUrl}/api/rest_v1/page/summary/${encodeURIComponent(normalizedTitle)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const res = await this.fetchFn(url, {
        headers: {
          "Accept": "application/json",
          "User-Agent": "SFinderCatalogBot/1.1 (https://github.com/programmer-kunal/S-Finder)"
        },
        signal: controller.signal
      });

      if (res.status === 404) {
        return null;
      }

      if (!res.ok) {
        throw new WikipediaError(`Wikipedia summary failed with HTTP ${res.status}`, res.status);
      }

      const summary = await res.json() as WikipediaPageSummary;
      return summary;
    } catch (err: any) {
      if (err.name === "AbortError") {
        throw new WikipediaError("Wikipedia page summary timed out");
      }
      if (err instanceof WikipediaError || err instanceof WikipediaBudgetExceededError) {
        throw err;
      }
      throw new WikipediaError(`Wikipedia summary network failure: ${err.message}`);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Validates whether a Wikipedia summary represents a genuine movie or TV series.
   */
  isEntertainmentPage(summary: WikipediaPageSummary): boolean {
    if (!summary || !summary.title) return false;
    if (summary.type === "disambiguation") return false;
    if (summary.title.endsWith("(disambiguation)")) return false;

    const desc = summary.description || "";
    const extract = summary.extract || "";
    const combined = `${desc} ${extract.substring(0, 300)}`;

    // 1. Explicitly reject biographies of people (directors, actors, musicians, etc.)
    if (/\b(actor|actress|director|producer|screenwriter|filmmaker|politician|footballer|cricketer|person|musician|singer|author|writer|artist)\b/i.test(desc)) {
      return false;
    }

    // 2. Explicitly reject music releases and video games
    if (/\b(album|soundtrack|song|single|discography|extended play|ep|video game|board game)\b/i.test(desc)) {
      return false;
    }

    // 3. Explicitly reject places, organizations, lists
    if (/\b(village|city|town|municipality|county|river|lake|mountain|railway station|company|business|airline|university|school|list of|index of)\b/i.test(desc)) {
      return false;
    }

    // 4. Must match movie or television series pattern
    return MOVIE_PATTERNS.test(combined) || TV_PATTERNS.test(combined);
  }

  /**
   * Infers media type: MOVIE vs TV_SERIES.
   */
  inferMediaType(summary: WikipediaPageSummary, fallbackMediaType?: string): "MOVIE" | "TV_SERIES" {
    const desc = summary.description || "";
    const extract = summary.extract ? summary.extract.substring(0, 300) : "";
    const combined = `${desc} ${extract}`;

    if (TV_PATTERNS.test(combined)) {
      return "TV_SERIES";
    }
    if (MOVIE_PATTERNS.test(combined)) {
      return "MOVIE";
    }

    if (fallbackMediaType === "MOVIE" || fallbackMediaType === "SERIES") {
      return fallbackMediaType === "MOVIE" ? "MOVIE" : "TV_SERIES";
    }

    return "MOVIE";
  }

  /**
   * Extracts release year from description or the opening sentences.
   */
  extractReleaseYear(summary: WikipediaPageSummary): number | null {
    const desc = summary.description || "";
    const descMatch = desc.match(/\b(19\d{2}|20\d{2})\b/);
    if (descMatch) {
      return parseInt(descMatch[1], 10);
    }

    const extract = summary.extract ? summary.extract.substring(0, 200) : "";
    const extractMatch = extract.match(/\b(19\d{2}|20\d{2})\b/);
    if (extractMatch) {
      return parseInt(extractMatch[1], 10);
    }

    return null;
  }

  /**
   * Extracts relevant genres from description and lead paragraph.
   */
  extractGenres(summary: WikipediaPageSummary): string[] {
    const text = `${summary.description || ""} ${summary.extract ? summary.extract.substring(0, 400) : ""}`;
    const foundGenres: string[] = [];

    for (const [pattern, canonicalGenre] of COMMON_GENRE_KEYWORDS) {
      if (pattern.test(text) && !foundGenres.includes(canonicalGenre)) {
        foundGenres.push(canonicalGenre);
      }
    }

    return foundGenres.length > 0 ? foundGenres : ["Entertainment"];
  }

  /**
   * Extracts country of origin from summary text.
   */
  extractCountry(summary: WikipediaPageSummary): string | null {
    const text = `${summary.description || ""} ${summary.extract ? summary.extract.substring(0, 300) : ""}`.toLowerCase();
    
    for (const [alias, code] of COUNTRY_ALIAS_MAP.entries()) {
      if (alias.length >= 4 && text.includes(alias)) {
        return alias.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
    }
    return null;
  }

  /**
   * Maps a verified Wikipedia summary into a VerifiedEntertainmentItem.
   */
  mapSummaryToVerifiedItem(
    summary: WikipediaPageSummary,
    matchExplanation: string,
    fallbackMediaType?: string
  ): VerifiedEntertainmentItem {
    const title = stripWikipediaTitleSuffix(summary.title);
    const mediaType = this.inferMediaType(summary, fallbackMediaType);
    const releaseYear = this.extractReleaseYear(summary);
    const genres = this.extractGenres(summary);
    const country = this.extractCountry(summary);

    let posterUrl: string | null = null;
    if (summary.originalimage?.source && !summary.originalimage.source.endsWith(".svg")) {
      posterUrl = summary.originalimage.source;
    } else if (summary.thumbnail?.source && !summary.thumbnail.source.endsWith(".svg")) {
      posterUrl = summary.thumbnail.source;
    }

    return {
      id: `wikipedia-${summary.pageid || encodeURIComponent(summary.title.toLowerCase())}`,
      title,
      originalTitle: summary.displaytitle ? summary.displaytitle.replace(/<[^>]+>/g, "").trim() : undefined,
      releaseYear: releaseYear ?? undefined,
      mediaType,
      genres,
      originalLanguage: undefined,
      countryOfOrigin: country || undefined,
      rating: undefined,
      synopsis: summary.extract || "Verified entertainment entry from Wikipedia.",
      posterUrl: posterUrl ?? undefined,
      matchExplanation,
      catalogSource: this.attribution
    };
  }

  /**
   * Resolves a candidate title using Wikipedia search + summary.
   */
  async resolveCandidate(
    candidate: Candidate,
    matchExplanation: string
  ): Promise<VerifiedEntertainmentItem | null> {
    try {
      // 1. Direct page summary attempt with canonical title
      const directSummary = await this.fetchPageSummary(candidate.canonicalTitle);
      if (directSummary && this.isEntertainmentPage(directSummary)) {
        return this.mapSummaryToVerifiedItem(directSummary, matchExplanation, candidate.expectedMediaType);
      }

      // 2. Search query for entertainment page if direct title was ambiguous
      const mediaKeyword = candidate.expectedMediaType === "MOVIE" ? "film" : "series";
      const searchResults = await this.search(`${candidate.canonicalTitle} ${mediaKeyword}`, 3);

      for (const result of searchResults) {
        const summary = await this.fetchPageSummary(result.title);
        if (summary && this.isEntertainmentPage(summary)) {
          return this.mapSummaryToVerifiedItem(summary, matchExplanation, candidate.expectedMediaType);
        }
      }

      return null;
    } catch {
      return null;
    }
  }
}
