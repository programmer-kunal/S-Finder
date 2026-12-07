import { getResolvedConfig } from "./config";
import { BroadDiscoveryEngine } from "./catalog/discoveryEngine";
import { CatalogRepository } from "./catalog/catalogRepository";
import { extractDeterministicTropes } from "./catalog/tropes";
import { CatalogItem } from "./catalog/types";
import { GeminiDiagnosticInfo, GeminiError, GeminiQuotaExceededError, GeminiTimeoutError, requestGeminiCandidates } from "./gemini";
import { evaluateSemanticRelevance } from "./relevance";
import { matchesCountryFilter, matchesGenreFilter, TvMazeResolver } from "./tvmaze";
import {
  Candidate,
  CandidateRejection,
  DiagnosticStage,
  DiscoverRequest,
  DiscoverResponse,
  Env,
  ExecutionContext,
  PipelineDiagnostic,
  SearchMode,
  VerifiedEntertainmentItem
} from "./types";
import {
  extractWikidataCountries,
  extractWikidataCountry,
  extractWikidataGenres,
  extractWikidataReleaseYear,
  isFilmInstance,
  matchesMovieCountryFilter,
  matchesMovieGenreFilter,
  WikidataResolver
} from "./wikidata";
import { WikipediaResolver } from "./wikipedia";
import { detectSimilarityQuery, executeSimilarityPipeline } from "./similar";
import { Deduplicator } from "./deduplicator";

const COMMON_GENRES = new Set([
  "action", "comedy", "drama", "thriller", "romance", "horror",
  "sci-fi", "science fiction", "fantasy", "mystery", "crime",
  "animation", "anime", "documentary", "adventure", "family"
]);

const NARRATIVE_OR_MOOD_PREFIXES = [
  "i'm in the mood",
  "in the mood",
  "i vaguely remember",
  "vaguely remember",
  "i remember",
  "looking for a",
  "show about",
  "series about",
  "movie about"
];

/**
 * Maps a verified external entertainment item into a CatalogItem for non-blocking D1 background caching.
 */
export function mapVerifiedItemToCatalogItem(item: VerifiedEntertainmentItem): CatalogItem {
  const normTitle = (item.title || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  let provider: "TVMAZE" | "WIKIDATA" | "WIKIPEDIA" | "CUSTOM" = "WIKIPEDIA";
  let providerId = item.id;
  if (item.id.startsWith("tvmaze-")) {
    provider = "TVMAZE";
    providerId = item.id.replace("tvmaze-", "");
  } else if (item.id.startsWith("wikidata-")) {
    provider = "WIKIDATA";
    providerId = item.id.replace("wikidata-", "");
  } else if (item.id.startsWith("wikipedia-")) {
    provider = "WIKIPEDIA";
    providerId = item.id.replace("wikipedia-", "");
  }

  const mediaType = item.mediaType === "MOVIE" ? "MOVIE" : "SERIES";
  const extractedTropes = extractDeterministicTropes(item.title, item.synopsis, item.genres || []);

  return {
    id: item.id,
    provider,
    providerId,
    mediaType,
    title: item.title,
    originalTitle: item.originalTitle ?? null,
    normalizedTitle: normTitle,
    releaseYear: item.releaseYear ?? null,
    genres: item.genres || [],
    primaryGenre: item.genres?.[0] ?? null,
    countries: item.countriesOfOrigin || (item.countryOfOrigin ? [item.countryOfOrigin] : []),
    primaryCountry: item.countryOfOrigin ?? null,
    synopsis: item.synopsis ?? null,
    rating: item.rating ?? null,
    voteCount: null,
    popularityScore: null,
    posterUrl: item.posterUrl ?? null,
    catalogSource: item.catalogSource,
    tropeTags: extractedTropes.length > 0 ? extractedTropes.join(" ") : null,
    providerUpdatedAt: null,
    indexedAt: Date.now()
  };
}

export const MAX_PAGINATION_ITEMS = 500;

export function slicePaginatedResults(
  allItems: VerifiedEntertainmentItem[],
  requestedPage: number,
  requestedLimit: number,
  totalCountHint: number
): {
  items: VerifiedEntertainmentItem[];
  totalCount: number;
  hasMore: boolean;
} {
  const startIndex = (requestedPage - 1) * requestedLimit;
  const totalCount = Math.max(allItems.length, totalCountHint);
  if (startIndex >= MAX_PAGINATION_ITEMS) {
    return { items: [], totalCount, hasMore: false };
  }

  const paged = allItems.slice(startIndex, startIndex + requestedLimit);
  const effectiveCap = Math.min(MAX_PAGINATION_ITEMS, totalCount);
  const hasMore = paged.length > 0 && (startIndex + paged.length < effectiveCap);
  return { items: paged, totalCount, hasMore };
}

export function scheduleBackgroundCaching(
  itemsToCache: VerifiedEntertainmentItem[],
  env: Env,
  ctx?: ExecutionContext
): void {
  if (ctx && typeof ctx.waitUntil === "function" && env.DB && itemsToCache.length > 0) {
    try {
      const repo = new CatalogRepository(env.DB);
      const externalOnly = itemsToCache.filter(
        it => !it.id.startsWith("tvmaze-") || it.catalogSource.includes("Wikipedia") || it.catalogSource.includes("Wikidata")
      );
      if (externalOnly.length > 0) {
        const catalogItems = externalOnly.map(mapVerifiedItemToCatalogItem);
        ctx.waitUntil(repo.insertBatch(catalogItems).catch(() => {}));
      }
    } catch {}
  }
}

export function createExternalResolvers(
  config: ReturnType<typeof getResolvedConfig>,
  fetchFn: typeof fetch
): {
  tvmazeResolver: TvMazeResolver;
  wikidataResolver: WikidataResolver;
  wikipediaResolver: WikipediaResolver;
} {
  const cappedExternalTimeoutMs = Math.min(config.tvMazeTimeoutMs, 4000);
  const cappedWikiTimeoutMs = Math.min(config.wikipediaTimeoutMs, 4000);
  const wikidataMaxCalls = Math.max(8, config.maxCandidates * 2);

  return {
    tvmazeResolver: new TvMazeResolver(
      config.tvMazeBaseUrl,
      cappedExternalTimeoutMs,
      config.maxTvMazeCalls,
      config.catalogAttribution,
      fetchFn
    ),
    wikidataResolver: new WikidataResolver(
      "https://www.wikidata.org/w/api.php",
      cappedExternalTimeoutMs,
      wikidataMaxCalls,
      "Data provided by Wikidata (CC0)",
      fetchFn
    ),
    wikipediaResolver: new WikipediaResolver(
      config.wikipediaBaseUrl,
      cappedWikiTimeoutMs,
      config.maxWikipediaCalls,
      config.wikipediaAttribution,
      fetchFn
    )
  };
}

export async function resolveCandidatesAcrossProviders(params: {
  candidates: Candidate[];
  contentType: "ALL" | "MOVIE" | "SERIES";
  genre?: string;
  country?: string;
  config: ReturnType<typeof getResolvedConfig>;
  tvmazeResolver: TvMazeResolver;
  wikidataResolver: WikidataResolver;
  wikipediaResolver: WikipediaResolver;
  candidateRejections: CandidateRejection[];
}): Promise<{
  candidatesToResolve: Candidate[];
  liveResolvedItems: VerifiedEntertainmentItem[];
  tvmazeDurationMs?: number;
  wikidataDurationMs?: number;
  wikipediaDurationMs?: number;
  hasResolutionError: boolean;
}> {
  const seenCandidateTitles = new Set<string>();
  const uniqueCandidates: Candidate[] = [];
  for (const c of params.candidates) {
    const norm = c.canonicalTitle.toLowerCase().trim().replace(/[^a-z0-9]/g, "");
    if (!seenCandidateTitles.has(norm)) {
      seenCandidateTitles.add(norm);
      uniqueCandidates.push(c);
    }
  }

  const candidateBudget = Math.min(
    params.config.maxCandidates,
    Math.max(1, params.config.maxTvMazeCalls - 1)
  );
  const candidatesToResolve = uniqueCandidates.slice(0, candidateBudget);

  const tvmazeCandidates: Candidate[] = [];
  const wikidataCandidates: Candidate[] = [];
  for (const c of candidatesToResolve) {
    if (params.contentType === "MOVIE") {
      wikidataCandidates.push({ ...c, expectedMediaType: "MOVIE" });
    } else if (params.contentType === "SERIES") {
      tvmazeCandidates.push(c);
    } else if (c.expectedMediaType === "MOVIE") {
      wikidataCandidates.push(c);
    } else {
      tvmazeCandidates.push(c);
    }
  }

  let tvmazeDurationMs: number | undefined;
  let wikidataDurationMs: number | undefined;
  let wikipediaDurationMs: number | undefined;

  const [tvmazeResult, wikidataResult, wikipediaResult] = await Promise.allSettled([
    tvmazeCandidates.length > 0
      ? (async () => {
          const start = Date.now();
          const items = await params.tvmazeResolver.resolveCandidates(
            tvmazeCandidates,
            (rejection) => params.candidateRejections.push(rejection),
            { genre: params.genre, country: params.country }
          );
          tvmazeDurationMs = Date.now() - start;
          return items;
        })()
      : Promise.resolve([]),
    wikidataCandidates.length > 0
      ? (async () => {
          const start = Date.now();
          const items = await params.wikidataResolver.resolveCandidates(
            wikidataCandidates,
            (rejection) => params.candidateRejections.push(rejection),
            { genre: params.genre, country: params.country }
          );
          wikidataDurationMs = Date.now() - start;
          return items;
        })()
      : Promise.resolve([]),
    (async () => {
      const start = Date.now();
      const settled = await Promise.allSettled(
        candidatesToResolve.slice(0, 3).map(c =>
          params.wikipediaResolver.resolveCandidate(c, c.matchReason)
        )
      );
      const wikiItems: VerifiedEntertainmentItem[] = [];
      for (const outcome of settled) {
        if (outcome.status === "fulfilled" && outcome.value) {
          wikiItems.push(outcome.value);
        }
      }
      wikipediaDurationMs = Date.now() - start;
      return wikiItems;
    })()
  ]);

  const hasResolutionError =
    tvmazeResult.status === "rejected" || wikidataResult.status === "rejected";
  const tvmazeResolved = tvmazeResult.status === "fulfilled" ? tvmazeResult.value : [];
  const wikidataResolved = wikidataResult.status === "fulfilled" ? wikidataResult.value : [];
  const wikipediaResolved = wikipediaResult.status === "fulfilled" ? wikipediaResult.value : [];

  return {
    candidatesToResolve,
    liveResolvedItems: [...tvmazeResolved, ...wikidataResolved, ...wikipediaResolved],
    tvmazeDurationMs,
    wikidataDurationMs,
    wikipediaDurationMs,
    hasResolutionError
  };
}

export function classifyGeminiFailure(
  error: any,
  geminiDiagInfo?: GeminiDiagnosticInfo
): {
  geminiTimedOut: boolean;
  diagnosticStage: DiagnosticStage;
  failureReason: string;
} {
  if (error instanceof GeminiTimeoutError || error?.name === "AbortError") {
    return {
      geminiTimedOut: true,
      diagnosticStage: "GEMINI_TIMEOUT",
      failureReason: "Gemini request timed out."
    };
  }

  const httpStatus = geminiDiagInfo?.httpStatus ?? (error instanceof GeminiError ? error.statusCode : undefined);
  const errorStatus = geminiDiagInfo?.errorStatus ?? (error instanceof GeminiError ? error.errorStatus : undefined);
  const errorMsg = geminiDiagInfo?.errorMessage ?? (error instanceof GeminiError ? error.message : undefined);

  const isLocationError =
    (errorStatus === "FAILED_PRECONDITION" || httpStatus === 400) &&
    typeof errorMsg === "string" &&
    (errorMsg.includes("User location is not supported") || errorMsg.includes("location is not supported"));

  if (isLocationError) {
    return {
      geminiTimedOut: false,
      diagnosticStage: "GEMINI_LOCATION_UNSUPPORTED",
      failureReason: "Gemini user location unsupported."
    };
  }
  if (httpStatus === 404 || errorStatus === "NOT_FOUND") {
    return {
      geminiTimedOut: false,
      diagnosticStage: "GEMINI_MODEL_NOT_FOUND",
      failureReason: "Gemini model not found."
    };
  }
  if (httpStatus === 403 || errorStatus === "PERMISSION_DENIED") {
    return {
      geminiTimedOut: false,
      diagnosticStage: "GEMINI_PERMISSION_DENIED",
      failureReason: "Gemini permission denied."
    };
  }
  if (httpStatus === 429 || errorStatus === "RESOURCE_EXHAUSTED" || error instanceof GeminiQuotaExceededError) {
    return {
      geminiTimedOut: false,
      diagnosticStage: "GEMINI_QUOTA_EXCEEDED",
      failureReason: "Gemini quota exceeded."
    };
  }
  if (httpStatus === 400 || errorStatus === "INVALID_ARGUMENT") {
    return {
      geminiTimedOut: false,
      diagnosticStage: "GEMINI_INVALID_ARGUMENT",
      failureReason: "Gemini invalid argument."
    };
  }
  if (httpStatus === 503 || errorStatus === "UNAVAILABLE") {
    return {
      geminiTimedOut: false,
      diagnosticStage: "GEMINI_UPSTREAM_UNAVAILABLE",
      failureReason: "Gemini upstream 503 unavailable."
    };
  }
  return {
    geminiTimedOut: false,
    diagnosticStage: "GEMINI_UPSTREAM_ERROR",
    failureReason: "Gemini request failed."
  };
}

/**
 * Evaluates whether a search query is suitable for direct catalog title search.
 */
export function isDirectCatalogQuery(query: string): boolean {
  if (typeof query !== "string") return false;
  const trimmed = query.trim();
  if (trimmed.length === 0 || trimmed.length > 60) {
    return false;
  }

  const lower = trimmed.toLowerCase();
  for (const prefix of NARRATIVE_OR_MOOD_PREFIXES) {
    if (lower.startsWith(prefix)) {
      return false;
    }
  }

  // Multi-sentence check (contains sentence-ending punctuation followed by whitespace and next word)
  if (/[.?!;]\s+[A-Za-z]/.test(trimmed)) {
    return false;
  }

  // Word count check (split by whitespace)
  const words = trimmed.split(/\s+/).filter(w => w.length > 0);
  if (words.length > 6) {
    return false;
  }

  return true;
}

function logDiscoveryDiagnostic(diag: PipelineDiagnostic) {
  const retryDetails = diag.retryAttempted
    ? ` retryAttempted=true retrySucceeded=${diag.retrySucceeded ?? false}`
    : "";
  const errDetails = diag.geminiHttpStatus 
    ? ` httpStatus=${diag.geminiHttpStatus}${diag.geminiErrorStatus ? ` errorStatus=${diag.geminiErrorStatus}` : ""}${diag.geminiErrorCode ? ` errorCode=${diag.geminiErrorCode}` : ""}${diag.geminiErrorMessage ? ` errorMsg="${diag.geminiErrorMessage}"` : ""}`
    : "";
  console.log(
    `[DiscoveryDiagnostic] stage=${diag.stage} model=${diag.configuredModel || "unknown"} mode=${diag.finalMode} geminiTimedOut=${diag.stage === "GEMINI_TIMEOUT"} elapsedMs=${diag.totalElapsedMs} geminiMs=${diag.geminiDurationMs ?? 0} tvmazeMs=${diag.tvmazeDurationMs ?? 0} wikidataMs=${diag.wikidataDurationMs ?? 0} wikipediaMs=${diag.wikipediaDurationMs ?? 0} relevanceMs=${diag.relevanceDurationMs ?? 0} fallbackUsed=${diag.fallbackUsed} resolvedCount=${diag.catalogRecordsReturned} rejections=${diag.candidateRejections.length}${retryDetails}${errDetails}`
  );
}

export async function executeDiscoveryPipeline(
  request: DiscoverRequest,
  env: Env,
  fetchFn: typeof fetch = fetch,
  ctx?: ExecutionContext
): Promise<DiscoverResponse> {
  const startTime = Date.now();
  const config = getResolvedConfig(env);
  const rawQuery = request?.query;

  // 1. Request Validation
  if (typeof rawQuery !== "string" || rawQuery.trim().length === 0) {
    return {
      mode: "ERROR",
      query: "",
      resolvedCount: 0,
      items: [],
      disclaimer: "Query must not be empty.",
      fallbackUsed: false,
      error: "Invalid query: query string is required."
    };
  }

  const trimmedQuery = rawQuery.trim();
  if (trimmedQuery.length > 1000) {
    return {
      mode: "ERROR",
      query: trimmedQuery.substring(0, 50) + "...",
      resolvedCount: 0,
      items: [],
      disclaimer: "Query exceeds maximum allowed length of 1,000 characters.",
      fallbackUsed: false,
      error: "Query too long: maximum 1,000 characters supported."
    };
  }

  const rawContentType = request.contentType || (request.category === "MOVIES" ? "MOVIE" : "ALL");
  const contentType = (rawContentType === "MOVIES" ? "MOVIE" : rawContentType) as "ALL" | "MOVIE" | "SERIES";
  const category = request.category || "ALL";
  const isSingleWordGenre = COMMON_GENRES.has(trimmedQuery.toLowerCase());
  const isDirectQuery = isDirectCatalogQuery(trimmedQuery);
  const requestedLimit = Math.min(100, Math.max(1, request.limit ?? 20));
  const requestedPage = Math.max(1, request.page ?? 1);

  // Automatic Similarity Routing ("movies like X", "KGF jaisi movie", "shows similar to Y", etc.)
  const similarityIntent = detectSimilarityQuery(trimmedQuery);
  if (similarityIntent) {
    return executeSimilarityPipeline(
      {
        seedTitle: similarityIntent.seedTitle,
        query: trimmedQuery,
        contentType:
          similarityIntent.inferredMediaType && contentType === "ALL"
            ? similarityIntent.inferredMediaType
            : contentType,
        genre: request.genre,
        country: request.country,
        limit: requestedLimit,
        page: requestedPage
      },
      env,
      fetchFn,
      ctx
    );
  }

  const startIndex = (requestedPage - 1) * requestedLimit;
  const queryWords = trimmedQuery.split(/\s+/).filter(w => w.length > 0);
  const hasNarrativeClause =
    /\b(where|about|who|whom|whose|jisme|jismein|story|kahani|remember|vaguely|explain|describ)\b/i.test(trimmedQuery) ||
    /[.?!;]\s+[A-Za-z]/.test(trimmedQuery);
  const isConversationalHinglish =
    /\b(mujhe|muje|muze|hume|humko|chahiye|chahye|chahie|batao|dikhao|dikhaye|bataiye|koi|kaisi|lagta|lagti)\b/i.test(trimmedQuery) ||
    /[\u0900-\u097F]/.test(trimmedQuery);
  const isShortMoodOrRegionalQuery =
    queryWords.length <= 5 && !hasNarrativeClause && !isConversationalHinglish;

  const normDirectQuery = trimmedQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // 1b. Stage 1: D1 Custom Catalog First Evaluation
  let d1HighConfidenceItems: VerifiedEntertainmentItem[] = [];
  let posterVerifiedD1HighConfidence: VerifiedEntertainmentItem[] = [];
  let d1TotalCount = 0;
  let d1FallbackItems: VerifiedEntertainmentItem[] = [];

  if (env.DB) {
    try {
      const broadEngine = new BroadDiscoveryEngine(env.DB);
      const cumulativeLimit = Math.min(MAX_PAGINATION_ITEMS, requestedPage * requestedLimit);
      const d1Result = await broadEngine.discover({
        ...request,
        page: 1,
        limit: cumulativeLimit
      });
      d1TotalCount = d1Result.totalCount || 0;
      d1FallbackItems = d1Result.items || [];

      if (d1Result.highConfidenceItems && d1Result.highConfidenceItems.length > 0) {
        d1HighConfidenceItems = d1Result.highConfidenceItems;
        posterVerifiedD1HighConfidence = d1HighConfidenceItems.filter(
          item => typeof item.posterUrl === "string" && item.posterUrl.startsWith("https://")
        );
      }

      // Prevent deep pagination (> 500 items) from falling through to external AI/API resolvers
      if (startIndex >= MAX_PAGINATION_ITEMS) {
        return {
          ...d1Result,
          page: requestedPage,
          limit: requestedLimit,
          resolvedCount: 0,
          totalCount: d1TotalCount,
          hasMore: false,
          items: []
        };
      }

      // Direct title fast-path (< 100ms): trigger if D1 has a verified exact/prefix title match with poster artwork
      const hasExactOrPrefixTitleWithPoster =
        normDirectQuery.length >= 2 &&
        posterVerifiedD1HighConfidence.some(item => {
          const normTitle = item.title
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          return normTitle === normDirectQuery || normTitle.startsWith(normDirectQuery);
        });

      const isPage2PlusSatisfied =
        requestedPage > 1 && d1FallbackItems.length >= cumulativeLimit;

      const isShortMoodFastPath =
        isShortMoodOrRegionalQuery && posterVerifiedD1HighConfidence.length >= 5;

      const isFullHighConfidenceDirect =
        isDirectQuery &&
        !isConversationalHinglish &&
        !hasNarrativeClause &&
        d1HighConfidenceItems.length >= cumulativeLimit;

      const fastPathRaw = isFullHighConfidenceDirect
        ? d1HighConfidenceItems
        : d1FallbackItems;
      const fastPathSource = Deduplicator.mergeAndDeduplicate(fastPathRaw);

      if (
        startIndex < fastPathSource.length &&
        (isPage2PlusSatisfied ||
          isFullHighConfidenceDirect ||
          (isDirectQuery && hasExactOrPrefixTitleWithPoster) ||
          isShortMoodFastPath)
      ) {
        const paged = slicePaginatedResults(
          fastPathSource,
          requestedPage,
          requestedLimit,
          d1TotalCount
        );
        return {
          ...d1Result,
          mode: "CATALOG_SEARCH",
          fallbackUsed: false,
          page: requestedPage,
          limit: requestedLimit,
          resolvedCount: paged.items.length,
          totalCount: paged.totalCount,
          hasMore: paged.hasMore,
          items: paged.items
        };
      }
    } catch {
      // Graceful fallback to live catalog resolution on D1 unavailability or missing tables
    }
  }

  // Adaptive Gemini & external timeout budgets based on D1 cushion strength
  const hasStrongD1Cushion = posterVerifiedD1HighConfidence.length >= 3;
  const adaptiveGeminiTimeoutMs = Math.min(
    config.geminiTimeoutMs,
    hasStrongD1Cushion ? 4000 : 9000
  );
  const allowGeminiRetry = !hasStrongD1Cushion;
  // 2. Initialize Catalog Resolvers with strict call & timeout budgets
  const { tvmazeResolver, wikidataResolver, wikipediaResolver } = createExternalResolvers(
    config,
    fetchFn
  );

  let verifiedItems: VerifiedEntertainmentItem[] = [];
  let geminiFailed = false;
  let geminiTimedOut = false;
  let failureReason = "";
  let diagnosticStage: DiagnosticStage = "CATALOG_NO_CANDIDATES_RESOLVED";
  let geminiDiagInfo: GeminiDiagnosticInfo | undefined;
  let tvmazeDurationMs: number | undefined;
  let wikidataDurationMs: number | undefined;
  let wikipediaDurationMs: number | undefined;
  let relevanceDurationMs: number | undefined;
  const candidateRejections: CandidateRejection[] = [];

  function buildDiagnostic(
    finalMode: SearchMode,
    fallbackUsed: boolean,
    catalogRecordsReturned: number
  ): PipelineDiagnostic {
    return {
      stage: diagnosticStage,
      configuredModel: config.primaryModel,
      geminiDurationMs: geminiDiagInfo?.durationMs,
      tvmazeDurationMs,
      wikidataDurationMs,
      wikipediaDurationMs,
      relevanceDurationMs,
      geminiHttpStatus: geminiDiagInfo?.httpStatus,
      geminiErrorCode: geminiDiagInfo?.errorCode,
      geminiErrorStatus: geminiDiagInfo?.errorStatus,
      geminiErrorMessage: geminiDiagInfo?.errorMessage,
      geminiFinishReason: geminiDiagInfo?.finishReason,
      hasThoughtParts: geminiDiagInfo?.hasThoughtParts,
      candidatesRawCount: geminiDiagInfo?.rawCandidatesCount,
      candidatesAcceptedCount: geminiDiagInfo?.acceptedCandidatesCount,
      retryAttempted: geminiDiagInfo?.retryAttempted,
      retrySucceeded: geminiDiagInfo?.retrySucceeded,
      tvmazeCallsUsed: tvmazeResolver.getCallCount(),
      wikidataCallsUsed: wikidataResolver.getCallCount(),
      wikipediaCallsUsed: wikipediaResolver.getCallCount(),
      catalogRecordsReturned,
      candidateRejections,
      finalMode,
      fallbackUsed,
      totalElapsedMs: Date.now() - startTime
    };
  }

  // Helper for background caching
  function triggerBackgroundCaching(itemsToCache: VerifiedEntertainmentItem[]) {
    scheduleBackgroundCaching(itemsToCache, env, ctx);
  }

  // 3. Attempt AI-Assisted Context Discovery if Gemini API key exists
  if (env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim() !== "") {
    try {
      const retryDelayMs = env.RETRY_DELAY_MS ? parseInt(env.RETRY_DELAY_MS, 10) : undefined;
      const candidates = await requestGeminiCandidates({
        apiKey: env.GEMINI_API_KEY,
        query: trimmedQuery,
        category,
        contentType,
        genre: request.genre,
        country: request.country,
        model: config.primaryModel,
        baseUrl: config.geminiBaseUrl,
        timeoutMs: adaptiveGeminiTimeoutMs,
        maxCandidates: config.maxCandidates,
        maxOutputTokens: 800,
        allowRetry: allowGeminiRetry,
        fetchFn,
        retryDelayMs: isNaN(retryDelayMs as number) ? undefined : retryDelayMs,
        onDiagnostic: (info) => {
          geminiDiagInfo = info;
        }
      });

      if (geminiDiagInfo?.parseError) {
        diagnosticStage = "GEMINI_INVALID_RESPONSE";
      } else if (candidates.length === 0) {
        diagnosticStage = "GEMINI_ZERO_CANDIDATES";
      } else {
        try {
          const resolved = await resolveCandidatesAcrossProviders({
            candidates,
            contentType,
            genre: request.genre,
            country: request.country,
            config,
            tvmazeResolver,
            wikidataResolver,
            wikipediaResolver,
            candidateRejections
          });
          const candidatesToResolve = resolved.candidatesToResolve;
          const liveResolvedItems = resolved.liveResolvedItems;
          tvmazeDurationMs = resolved.tvmazeDurationMs;
          wikidataDurationMs = resolved.wikidataDurationMs;
          wikipediaDurationMs = resolved.wikipediaDurationMs;
          if (resolved.hasResolutionError) {
            diagnosticStage = "CATALOG_RESOLUTION_ERROR";
          }

          const relevanceStartTime = Date.now();
          const candidateMap = new Map<string, Candidate>();
          for (const c of candidatesToResolve) {
            candidateMap.set(c.canonicalTitle.toLowerCase(), c);
          }

          const acceptedLiveItems: VerifiedEntertainmentItem[] = [];
          for (const item of liveResolvedItems) {
            const candidate = candidateMap.get(item.title.toLowerCase()) || 
              candidatesToResolve.find(c => item.title.toLowerCase().includes(c.canonicalTitle.toLowerCase())) || {
                canonicalTitle: item.title,
                expectedMediaType: item.mediaType as any,
                matchReason: item.matchExplanation
              };

            const relevance = evaluateSemanticRelevance(trimmedQuery, candidate, item);
            item.relevanceScore = relevance.score;

            if (relevance.isAccepted) {
              acceptedLiveItems.push(item);
            } else {
              candidateRejections.push({
                candidateTitle: item.title,
                reason: "LOW_SEMANTIC_RELEVANCE",
                highestScore: relevance.score
              });
            }
          }

          // Rank accepted items by relevance
          acceptedLiveItems.sort((a, b) => {
            const scoreDiff = (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0);
            if (Math.abs(scoreDiff) >= 15) {
              return scoreDiff;
            }
            return 0;
          });

          // Merge D1 High-Confidence items (prioritized first) with live federated discoveries and D1 broad catalog matches
          const combinedItems = Deduplicator.mergeAndDeduplicate([
            ...d1HighConfidenceItems,
            ...acceptedLiveItems,
            ...d1FallbackItems
          ]);

          verifiedItems = combinedItems;
          relevanceDurationMs = Date.now() - relevanceStartTime;

          if (verifiedItems.length > 0) {
            diagnosticStage = "AI_ENHANCED_SUCCESS";
            triggerBackgroundCaching(acceptedLiveItems);
          } else if (candidateRejections.length > 0 && candidateRejections.every(r => r.reason === "LOOKUP_ERROR")) {
            diagnosticStage = "CATALOG_RESOLUTION_ERROR";
          } else {
            diagnosticStage = "CATALOG_NO_CANDIDATES_RESOLVED";
          }
        } catch (resolverErr) {
          diagnosticStage = "CATALOG_RESOLUTION_ERROR";
        }
      }
    } catch (error: any) {
      geminiFailed = true;
      const classified = classifyGeminiFailure(error, geminiDiagInfo);
      geminiTimedOut = classified.geminiTimedOut;
      diagnosticStage = classified.diagnosticStage;
      failureReason = classified.failureReason;
    }
  }

  // 4. Return AI-enhanced results if candidates were resolved
  if (verifiedItems.length > 0) {
    const diag = buildDiagnostic("AI_ENHANCED", false, verifiedItems.length);
    logDiscoveryDiagnostic(diag);

    const paged = slicePaginatedResults(verifiedItems, requestedPage, requestedLimit, d1TotalCount);

    const response: DiscoverResponse = {
      mode: "AI_ENHANCED",
      query: trimmedQuery,
      resolvedCount: paged.items.length,
      totalCount: paged.totalCount,
      page: requestedPage,
      limit: requestedLimit,
      hasMore: paged.hasMore,
      items: paged.items,
      disclaimer: "Verified entertainment recommendations matching your discovery query.",
      fallbackUsed: false,
      diagnostic: diag
    };

    return response;
  }

  // 5. Fallback: Direct Multi-Source Federated Catalog Search
  // If AI was unavailable, quota exceeded, timed out, or resolved 0 candidates:
  if (isDirectQuery || d1FallbackItems.length > 0) {
    try {
      const fallbackItems: VerifiedEntertainmentItem[] = [];
      let tvmazeError: any = null;
      let wikidataError: any = null;

      // A. Movie Fallback via Wikidata (when contentType is MOVIE)
      if (contentType === "MOVIE") {
        try {
          if (wikidataResolver.getCallCount() < 4) {
            const fbStartTime = Date.now();
            const searchResults = await wikidataResolver.searchMovieEntities(trimmedQuery, 5);
            const qids = searchResults.map(s => s.id);
            const entities = await wikidataResolver.getEntities(qids);
            wikidataDurationMs = (wikidataDurationMs ?? 0) + (Date.now() - fbStartTime);

            for (const s of searchResults) {
              const ent = entities[s.id];
              if (!ent || !isFilmInstance(ent)) continue;
              const year = extractWikidataReleaseYear(ent);
              const genres = extractWikidataGenres(ent);
              const countries = extractWikidataCountries(ent);

              if (!matchesMovieGenreFilter(genres, request.genre)) continue;
              if (!matchesMovieCountryFilter(countries, request.country)) continue;

              fallbackItems.push(
                wikidataResolver.mapEntityToVerifiedItem(
                  ent,
                  "Direct title match from Wikidata movie catalog.",
                  year,
                  genres,
                  countries
                )
              );
              if (fallbackItems.length >= config.maxCandidates) break;
            }
          }
        } catch (err) {
          wikidataError = err;
        }
      } else {
        // B. TV Series Fallback via TVMaze (when contentType is SERIES or ALL)
        if (tvmazeResolver.getCallCount() < config.maxTvMazeCalls) {
          try {
            const fbStartTime = Date.now();
            const fallbackResults = await tvmazeResolver.searchShows(trimmedQuery);
            tvmazeDurationMs = (tvmazeDurationMs ?? 0) + (Date.now() - fbStartTime);

            const seenIds = new Set<number>();
            for (const res of fallbackResults) {
              if (res.show && !seenIds.has(res.show.id)) {
                const genrePass = matchesGenreFilter(res.show, request.genre);
                const countryPass = matchesCountryFilter(res.show, request.country);
                if (!genrePass || !countryPass) continue;

                seenIds.add(res.show.id);
                fallbackItems.push(
                  tvmazeResolver.mapShowToVerifiedItem(
                    res.show,
                    "Direct title match from TVmaze catalog."
                  )
                );
              }
              if (fallbackItems.length >= config.maxCandidates) break;
            }
          } catch (err) {
            tvmazeError = err;
          }
        }
      }

      // C. Universal Wikipedia Fallback Search (for both Movies & Series)
      const wikiFallbackItems: VerifiedEntertainmentItem[] = [];
      try {
        if (wikipediaResolver.getCallCount() < 4) {
          const wikiStart = Date.now();
          const wikiSearchResults = await wikipediaResolver.search(trimmedQuery, 3);
          const summaryOutcomes = await Promise.allSettled(
            wikiSearchResults.slice(0, 3).map(res => wikipediaResolver.fetchPageSummary(res.title))
          );
          for (const outcome of summaryOutcomes) {
            if (outcome.status !== "fulfilled" || !outcome.value) continue;
            const summary = outcome.value;
            if (wikipediaResolver.isEntertainmentPage(summary)) {
              const mediaType = wikipediaResolver.inferMediaType(summary);
              if (contentType === "MOVIE" && mediaType !== "MOVIE") continue;
              if (contentType === "SERIES" && mediaType !== "TV_SERIES") continue;

              wikiFallbackItems.push(
                wikipediaResolver.mapSummaryToVerifiedItem(
                  summary,
                  `Direct title match from Wikipedia (${mediaType === "MOVIE" ? "Film" : "Series"}).`,
                  mediaType
                )
              );
            }
            if (wikiFallbackItems.length >= 3) break;
          }
          wikipediaDurationMs = (wikipediaDurationMs ?? 0) + (Date.now() - wikiStart);
        }
      } catch {
        // Ignore isolated Wikipedia fallback errors
      }

      // Combine all sources preserving D1 composite ranking when no external live items arrived
      const hasExternalFallbacks = fallbackItems.length > 0 || wikiFallbackItems.length > 0;
      const mergedFallback = hasExternalFallbacks
        ? Deduplicator.mergeAndDeduplicate([
            ...d1HighConfidenceItems,
            ...fallbackItems,
            ...wikiFallbackItems,
            ...d1FallbackItems
          ])
        : Deduplicator.mergeAndDeduplicate(d1FallbackItems);

      if (mergedFallback.length === 0 && (tvmazeError || wikidataError)) {
        throw (tvmazeError || wikidataError);
      }

      if (mergedFallback.length > 0) {
        triggerBackgroundCaching([...fallbackItems, ...wikiFallbackItems]);

        const genreNotice = isSingleWordGenre 
          ? (contentType === "MOVIE"
              ? " (Wikidata provides keyword search; for complete genre exploration, browse catalog filters.)"
              : " (TVmaze provides keyword search; for complete genre exploration, browse catalog filters.)")
          : "";

        const fallbackDisclaimer = geminiTimedOut
          ? `AI request reached time limit. Showing direct title matches.${genreNotice}`
          : diagnosticStage === "GEMINI_LOCATION_UNSUPPORTED"
            ? `AI discovery is temporarily unavailable in this region. Showing direct title matches.${genreNotice}`
            : `AI semantic matching is resting. Showing direct title matches.${genreNotice}`;

        const pagedFallback = slicePaginatedResults(mergedFallback, requestedPage, requestedLimit, d1TotalCount);

        const diag = buildDiagnostic("CATALOG_SEARCH", true, pagedFallback.items.length);
        logDiscoveryDiagnostic(diag);

        const response: DiscoverResponse = {
          mode: "CATALOG_SEARCH",
          query: trimmedQuery,
          resolvedCount: pagedFallback.items.length,
          totalCount: pagedFallback.totalCount,
          page: requestedPage,
          limit: requestedLimit,
          hasMore: pagedFallback.hasMore,
          items: pagedFallback.items,
          disclaimer: fallbackDisclaimer,
          fallbackUsed: true,
          diagnostic: diag
        };

        return response;
      }
    } catch (err: any) {
      const diag = buildDiagnostic("ERROR", true, 0);
      logDiscoveryDiagnostic(diag);

      const response: DiscoverResponse = {
        mode: "ERROR",
        query: trimmedQuery,
        resolvedCount: 0,
        items: [],
        disclaimer: "Catalog lookup temporarily unavailable. Please check your connection and retry.",
        fallbackUsed: true,
        error: "Unable to retrieve catalog results.",
        diagnostic: diag
      };

      return response;
    }
  }

  // 6. Empty State:
  const formatNoun = contentType === "MOVIE" ? "movies" : "television series";
  let emptyDisclaimer: string;
  if (!isDirectQuery) {
    if (!geminiFailed && diagnosticStage === "CATALOG_NO_CANDIDATES_RESOLVED") {
      emptyDisclaimer = `No ${formatNoun} matched your description with sufficient confidence. Try describing different story elements, mood keywords, or searching directly by title.`;
    } else if (diagnosticStage === "GEMINI_LOCATION_UNSUPPORTED") {
      emptyDisclaimer = `AI discovery is temporarily unavailable in this region. Story and mood searches require AI assistance; try a direct ${contentType === "MOVIE" ? "movie" : "show"} title or genre keyword.`;
    } else if (geminiTimedOut) {
      emptyDisclaimer = `AI discovery reached the time limit. Story and mood searches require AI assistance; try a direct ${contentType === "MOVIE" ? "movie" : "show"} title or genre keyword.`;
    } else if (diagnosticStage === "GEMINI_QUOTA_EXCEEDED") {
      emptyDisclaimer = `AI discovery is currently at capacity. Story and mood searches require AI assistance; try a direct ${contentType === "MOVIE" ? "movie" : "show"} title or genre keyword.`;
    } else {
      emptyDisclaimer = `AI discovery is temporarily unavailable. Story and mood searches require AI assistance; try searching with a direct ${contentType === "MOVIE" ? "movie" : "show"} title or genre keyword.`;
    }
  } else {
    emptyDisclaimer = geminiTimedOut
      ? (contentType === "MOVIE" ? "AI request reached time limit and no matching movies were found in the catalog." : "AI request reached time limit and no matching shows were found in TVmaze catalog.")
      : diagnosticStage === "GEMINI_LOCATION_UNSUPPORTED"
        ? "AI discovery is temporarily unavailable, and no direct catalog matches were found. Try a shorter title or genre keyword."
        : (contentType === "MOVIE" ? "No matching movies found in the catalog." : "No matching shows found in TVmaze catalog.");
  }

  const hasCatalogActivity = tvmazeResolver.getCallCount() > 0 || wikidataResolver.getCallCount() > 0 || wikipediaResolver.getCallCount() > 0;
  const diag = buildDiagnostic("EMPTY", geminiFailed || hasCatalogActivity || !isDirectQuery, 0);
  logDiscoveryDiagnostic(diag);

  const response: DiscoverResponse = {
    mode: "EMPTY",
    query: trimmedQuery,
    resolvedCount: 0,
    items: [],
    disclaimer: emptyDisclaimer,
    fallbackUsed: geminiFailed || hasCatalogActivity || !isDirectQuery,
    diagnostic: diag
  };

  return response;
}
