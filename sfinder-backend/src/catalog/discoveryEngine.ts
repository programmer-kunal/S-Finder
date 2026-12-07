import { ContentType, SearchMode, VerifiedEntertainmentItem } from "../types";
import { CatalogRepository } from "./catalogRepository";
import { analyzeQuery } from "./language";
import { CatalogItem, CatalogSearchParams, CatalogSearchResult, DatabaseAdapter } from "./types";
import { TROPE_DICTIONARY, STOP_WORDS } from "./tropes";

export interface BroadDiscoveryRequest {
  query: string;
  category?: string;
  contentType?: ContentType;
  genre?: string;
  country?: string;
  page?: number;
  limit?: number;
}

export interface BroadDiscoveryResponse {
  mode: SearchMode;
  query: string;
  resolvedCount: number;
  totalCount: number;
  page: number;
  limit: number;
  hasMore: boolean;
  items: VerifiedEntertainmentItem[];
  disclaimer: string;
  fallbackUsed: boolean;
  highConfidenceCount?: number;
  highConfidenceItems?: VerifiedEntertainmentItem[];
}

/**
 * Evaluates whether a D1 catalog item represents a high-confidence match for the query.
 * High confidence criteria:
 * 1. Curated custom user records ('CUSTOM' or 'MANUAL' provider)
 * 2. Exact title or prefix title match
 * 3. Strong multi-token narrative trope match
 * 4. Multi-token significant keyword overlap (>= 2 keywords)
 */
export function isHighConfidenceD1Match(item: CatalogItem, query: string): boolean {
  const analysis = analyzeQuery(query);
  const effectiveQuery =
    analysis.isHindiOrHinglish || analysis.hasTypoCorrection ? analysis.normalizedQuery : query;
  const normQuery = effectiveQuery.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
  const normRawQuery = query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();

  if (!normQuery && !normRawQuery) return false;

  const normTitle = (item.normalizedTitle || item.title || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();

  // Exact title or prefix title match
  if (
    (normRawQuery && (normTitle === normRawQuery || (normRawQuery.length >= 3 && normTitle.startsWith(normRawQuery)))) ||
    (normQuery && (normTitle === normQuery || (normQuery.length >= 3 && normTitle.startsWith(normQuery))))
  ) {
    return true;
  }

  // Strong trope match against normalized multilingual query
  for (const [tropeKey, tropeDef] of Object.entries(TROPE_DICTIONARY)) {
    const queryMatches =
      tropeDef.keywords.some(k => normQuery.includes(k)) || normQuery.includes(tropeKey);
    if (queryMatches) {
      const itemText = `${item.title} ${item.tropeTags || ""} ${item.synopsis || ""}`.toLowerCase();
      if (
        tropeDef.synonyms.some(s => itemText.includes(s)) ||
        (item.tropeTags && item.tropeTags.includes(tropeKey))
      ) {
        return true;
      }
    }
  }

  // Multi-token significant non-stop word overlap (including genres & tropes)
  const queryTokens = normQuery.split(/\s+/).filter(t => t.length >= 4 && !STOP_WORDS.has(t));
  const itemText = `${item.title} ${(item.genres || []).join(" ")} ${item.tropeTags || ""} ${item.synopsis || ""}`.toLowerCase();
  if (queryTokens.length >= 2) {
    const matches = queryTokens.filter(t => itemText.includes(t));
    if (matches.length >= 2) {
      return true;
    }
  } else if (item.provider === "CUSTOM" || item.provider === "MANUAL") {
    // For single-token curated queries, verify at least one substantive token match
    return queryTokens.length === 0 || queryTokens.some(t => itemText.includes(t));
  }

  return false;
}

/**
 * Generates a dynamic, context-aware match explanation for a catalog item based on
 * the user's specific query keywords, tropes, and genres instead of a static template.
 */
export function generateDynamicMatchExplanation(item: CatalogItem, query: string): string {
  const normQuery = query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
  const normTitle = (item.normalizedTitle || item.title || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();

  // 1. Custom curated user addition
  if (item.provider === "CUSTOM" || item.provider === "MANUAL") {
    return `Curated title from your personal S Finder collection.`;
  }

  // 2. Direct title match
  if (normTitle === normQuery || normTitle.startsWith(normQuery)) {
    return `Direct title match from S Finder Catalog.`;
  }

  // 3. Narrative trope detection
  for (const [tropeKey, tropeDef] of Object.entries(TROPE_DICTIONARY)) {
    const queryMatchesTrope = tropeDef.keywords.some(k => normQuery.includes(k)) || normQuery.includes(tropeKey);
    if (queryMatchesTrope) {
      const itemText = `${item.title} ${item.tropeTags || ""} ${item.synopsis || ""}`.toLowerCase();
      const itemHasTrope = tropeDef.synonyms.some(s => itemText.includes(s)) || (item.tropeTags && item.tropeTags.includes(tropeKey));
      if (itemHasTrope) {
        return `Matches your search for ${tropeDef.canonical} in ${item.genres?.[0] || 'entertainment'}.`;
      }
    }
  }

  // 4. Significant query keywords overlap in synopsis
  const queryTokens = normQuery.split(/\s+/).filter(t => t.length >= 4 && !STOP_WORDS.has(t));
  const matchedTokens: string[] = [];
  const synopsisLower = (item.synopsis || "").toLowerCase();
  for (const t of queryTokens) {
    if (synopsisLower.includes(t) && !matchedTokens.includes(t)) {
      matchedTokens.push(t);
    }
  }

  if (matchedTokens.length >= 2) {
    const formatted = matchedTokens.slice(0, 3).map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(", ");
    return `Features ${formatted} elements matching your description.`;
  } else if (matchedTokens.length === 1) {
    const token = matchedTokens[0].charAt(0).toUpperCase() + matchedTokens[0].slice(1);
    return `Matches your search theme: ${token} (${item.genres?.join(", ") || "Entertainment"}).`;
  }

  // 5. Default honest genre & year attribution
  const genreStr = item.genres?.length ? item.genres.join(", ") : "Entertainment";
  return `Context match: ${item.title} (${item.releaseYear || "N/A"}) - ${genreStr}.`;
}

export class BroadDiscoveryEngine {
  private repository: CatalogRepository;

  constructor(private db: DatabaseAdapter) {
    this.repository = new CatalogRepository(db);
  }

  /**
   * Executes a broad catalog discovery search using D1 and SQLite FTS5.
   * Produces up to 100+ candidates across pages with stable ranking and deterministic deduplication.
   */
  async discover(request: BroadDiscoveryRequest): Promise<BroadDiscoveryResponse> {
    const page = Math.max(1, request.page ?? 1);
    const limit = Math.min(500, Math.max(1, request.limit ?? 20));

    // Map content type filter
    let mediaType: "ALL" | "MOVIE" | "SERIES" = "ALL";
    if (request.contentType === "MOVIES" || request.contentType === "MOVIE" || request.category === "MOVIES") {
      mediaType = "MOVIE";
    } else if (request.contentType === "SERIES" || request.category === "TV_SERIES" || request.category === "SERIES") {
      mediaType = "SERIES";
    }

    const searchParams: CatalogSearchParams = {
      query: request.query,
      mediaType,
      genre: request.genre,
      country: request.country,
      page,
      limit
    };

    const searchResult = await this.repository.search(searchParams);

    const verifiedItems: VerifiedEntertainmentItem[] = [];
    const highConfidenceItems: VerifiedEntertainmentItem[] = [];

    for (const item of searchResult.items) {
      const matchExplanation = generateDynamicMatchExplanation(item, request.query);
      const verifiedItem: VerifiedEntertainmentItem = {
        id: item.id,
        title: item.title,
        originalTitle: item.originalTitle ?? undefined,
        releaseYear: item.releaseYear ?? undefined,
        mediaType: item.mediaType === "MOVIE" ? "MOVIE" as any : "TV_SERIES" as any,
        genres: item.genres,
        originalLanguage: undefined,
        countryOfOrigin: item.countries.join(", ") || undefined,
        rating: item.rating ?? undefined,
        synopsis: item.synopsis || "",
        posterUrl: item.posterUrl ?? undefined,
        matchExplanation,
        catalogSource: item.catalogSource
      };

      verifiedItems.push(verifiedItem);

      if (isHighConfidenceD1Match(item, request.query)) {
        highConfidenceItems.push(verifiedItem);
      }
    }

    return {
      mode: searchResult.searchMode === "AI_ENHANCED" ? "AI_ENHANCED" : "CATALOG_SEARCH",
      query: request.query,
      resolvedCount: verifiedItems.length,
      totalCount: searchResult.totalCount,
      page: searchResult.page,
      limit: searchResult.limit,
      hasMore: searchResult.hasMore,
      items: verifiedItems,
      disclaimer: searchResult.disclaimer || "Verified catalog records matched via S Finder Catalog Index.",
      fallbackUsed: searchResult.searchMode !== "AI_ENHANCED",
      highConfidenceCount: highConfidenceItems.length,
      highConfidenceItems
    };
  }
}
