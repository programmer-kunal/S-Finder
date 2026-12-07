import { getResolvedConfig } from "./config";
import { CatalogRepository } from "./catalog/catalogRepository";
import { extractDeterministicTropes } from "./catalog/tropes";
import { CatalogItem } from "./catalog/types";
import { Deduplicator } from "./deduplicator";
import { GeminiDiagnosticInfo, requestGeminiSimilarCandidates } from "./gemini";
import {
  classifyGeminiFailure,
  createExternalResolvers,
  mapVerifiedItemToCatalogItem,
  resolveCandidatesAcrossProviders,
  scheduleBackgroundCaching,
  slicePaginatedResults
} from "./pipeline";
import {
  CandidateRejection,
  DiagnosticStage,
  Env,
  ExecutionContext,
  PipelineDiagnostic,
  SearchMode,
  SimilarRequest,
  SimilarResponse,
  SimilarSeedInfo,
  VerifiedEntertainmentItem
} from "./types";

export interface SimilarityIntent {
  isSimilarity: true;
  seedTitle: string;
  inferredMediaType?: "MOVIE" | "SERIES";
}

const GENERIC_NON_TITLE_SEEDS = new Set([
  "action", "comedy", "drama", "thriller", "horror", "romance", "sci-fi", "scifi",
  "mystery", "crime", "fantasy", "documentary", "animation", "adventure", "family",
  "this", "that", "it", "them", "these", "those", "me", "you", "something", "anything"
]);

function inferMediaTypeFromNoun(rawNoun?: string): "MOVIE" | "SERIES" | undefined {
  if (!rawNoun) return undefined;
  const noun = rawNoun.toLowerCase().trim().replace(/\s+/g, " ");
  if (
    noun === "movie" ||
    noun === "movies" ||
    noun === "film" ||
    noun === "films" ||
    noun === "cinema" ||
    noun === "मूवी" ||
    noun === "मूवीज" ||
    noun === "फिल्म" ||
    noun === "फिल्में"
  ) {
    return "MOVIE";
  }
  if (
    noun === "show" ||
    noun === "shows" ||
    noun === "series" ||
    noun === "web series" ||
    noun === "webseries" ||
    noun === "anime" ||
    noun === "drama" ||
    noun === "dramas" ||
    noun === "kdrama" ||
    noun === "k-drama" ||
    noun === "kdramas" ||
    noun === "k-dramas" ||
    noun === "सीरीज" ||
    noun === "शो" ||
    noun === "ड्रामा" ||
    noun === "एनीमे"
  ) {
    return "SERIES";
  }
  return undefined;
}

function cleanExtractedSeedTitle(raw: string): string {
  return raw
    .trim()
    .replace(/^[:\-–—\s]+|[:\-–—\s]+$/g, "")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isValidSeedCandidate(seedTitle: string, fullQuery: string): boolean {
  if (seedTitle.length < 2 || seedTitle.length > 80) {
    return false;
  }

  const lowerSeed = seedTitle.toLowerCase();
  if (GENERIC_NON_TITLE_SEEDS.has(lowerSeed)) {
    return false;
  }

  // Guard against false triggers inside conversational/narrative clauses
  if (/\blikes\b/i.test(fullQuery)) {
    return false;
  }
  if (/^like\b.*\blike\b/i.test(fullQuery.trim())) {
    return false;
  }
  if (/\b(jisme|jismein|where\s+a|someone\s+who|a\s+man|a\s+woman|a\s+girl|a\s+boy)\b/i.test(lowerSeed)) {
    return false;
  }

  // Reject long sentence fragments accidentally captured after "like"
  const words = lowerSeed.split(/\s+/).filter(Boolean);
  if (words.length > 7) {
    return false;
  }

  return true;
}

/**
 * Detects whether a free-text discovery query expresses similarity intent
 * (e.g. "movies like John Wick", "shows similar to Dark", "KGF jaisi movie", "KGF जैसी मूवी")
 * while guarding against idiomatic or narrative uses of "like"/"likes".
 */
export function detectSimilarityQuery(rawQuery: string): SimilarityIntent | null {
  if (typeof rawQuery !== "string") return null;
  const trimmed = rawQuery.trim();
  if (!trimmed || trimmed.length > 140) return null;

  // Quick negative guard for literal "likes" / "like ... like ..." phrases
  if (/\blikes\b/i.test(trimmed) || /^like\b.*\blike\b/i.test(trimmed)) {
    return null;
  }

  // Pattern 1: Hinglish & Devanagari Hindi similarity markers ("KGF jaisi movie", "Dark ke jaise show", "KGF जैसी मूवी")
  const hinglishRegex =
    /^(?:(?:mujhe|hume|koi|find|suggest|recommend|मुझे|हमें|कोई)\s+)*(.+?)\s+(?:ke\s+(?:jaisi|jaise|jaisa)|ki\s+tarah|jaisi|jaise|jaisa|जैसी|जैसे|जैसा|की\s+तरह)(?:\s+(movies?|films?|cinema|shows?|series|web\s+series|webseries|anime|dramas?|k-dramas?|kdramas?|मूवीज?|फिल्में|फिल्म|सीरीज|शो|ड्रामा|एनीमे))?(?:\s+(?:chahiye|batao|bataiye|dikhao|dikhaye|suggest\s+karo|recommend\s+karo|please|pls|बताओ|चाहिए|दिखाओ))?[\s?!.,]*$/i;

  const hinglishMatch = trimmed.match(hinglishRegex);
  if (hinglishMatch) {
    const seedTitle = cleanExtractedSeedTitle(hinglishMatch[1]);
    if (isValidSeedCandidate(seedTitle, trimmed)) {
      return {
        isSimilarity: true,
        seedTitle,
        inferredMediaType: inferMediaTypeFromNoun(hinglishMatch[2])
      };
    }
  }

  // Pattern 2: English "<media/pronoun> similar to / like <title>" ("movies like John Wick", "something like Inception")
  const englishPrefixRegex =
    /^(?:(?:find|suggest|recommend|show\s+me|want|need|looking\s+for)\s+)?(?:(?:a|an|some|any|good|great|top|best)\s+)?(movies?|films?|cinema|shows?|series|web\s+series|webseries|anime|dramas?|k-dramas?|kdramas?|something|anything|titles?|content)\s+(?:similar\s+to|like|resembling)\s+(.+?)(?:\s+(?:please|pls))?[\s?!.,]*$/i;

  const englishPrefixMatch = trimmed.match(englishPrefixRegex);
  if (englishPrefixMatch) {
    const seedTitle = cleanExtractedSeedTitle(englishPrefixMatch[2]);
    if (isValidSeedCandidate(seedTitle, trimmed)) {
      return {
        isSimilarity: true,
        seedTitle,
        inferredMediaType: inferMediaTypeFromNoun(englishPrefixMatch[1])
      };
    }
  }

  // Pattern 3: Bare "similar to <title>" ("similar to Dark")
  const bareSimilarRegex =
    /^(?:titles?\s+)?similar\s+to\s+(.+?)(?:\s+(?:please|pls))?[\s?!.,]*$/i;

  const bareSimilarMatch = trimmed.match(bareSimilarRegex);
  if (bareSimilarMatch) {
    const seedTitle = cleanExtractedSeedTitle(bareSimilarMatch[1]);
    if (isValidSeedCandidate(seedTitle, trimmed)) {
      return {
        isSimilarity: true,
        seedTitle
      };
    }
  }

  return null;
}

function buildSeedSummary(seedItem: CatalogItem): SimilarSeedInfo {
  return {
    id: seedItem.id,
    title: seedItem.title,
    releaseYear: seedItem.releaseYear,
    mediaType: seedItem.mediaType,
    posterUrl: seedItem.posterUrl,
    genres: seedItem.genres
  };
}

function isSameAsSeed(
  item: { id?: string; title: string; originalTitle?: string | null },
  seedItem: CatalogItem | null,
  effectiveSeedTitle: string
): boolean {
  if (seedItem?.id && item.id && item.id === seedItem.id) {
    return true;
  }

  const excludedNormTitles = new Set<string>();
  const normEffective = Deduplicator.normalizeTitle(effectiveSeedTitle);
  if (normEffective) excludedNormTitles.add(normEffective);

  if (seedItem?.title) {
    const normSeed = Deduplicator.normalizeTitle(seedItem.title);
    if (normSeed) excludedNormTitles.add(normSeed);
  }
  if (seedItem?.originalTitle) {
    const normOrig = Deduplicator.normalizeTitle(seedItem.originalTitle);
    if (normOrig) excludedNormTitles.add(normOrig);
  }

  const normItemTitle = Deduplicator.normalizeTitle(item.title);
  if (normItemTitle && excludedNormTitles.has(normItemTitle)) {
    return true;
  }
  if (item.originalTitle) {
    const normItemOrig = Deduplicator.normalizeTitle(item.originalTitle);
    if (normItemOrig && excludedNormTitles.has(normItemOrig)) {
      return true;
    }
  }

  return false;
}

function excludeSeedItems<T extends { id?: string; title: string; originalTitle?: string | null }>(
  items: T[],
  seedItem: CatalogItem | null,
  effectiveSeedTitle: string
): T[] {
  return items.filter(item => !isSameAsSeed(item, seedItem, effectiveSeedTitle));
}

function inferGenresFromText(text: string): string[] {
  const lower = text.toLowerCase();
  const patterns: Array<[RegExp, string]> = [
    [/\baction\b/i, "Action"],
    [/\bthriller\b/i, "Thriller"],
    [/\b(crime|gangster|mafia|mobster|hitman|assassin)\b/i, "Crime"],
    [/\b(sci-fi|science fiction)\b/i, "Science-Fiction"],
    [/\bmystery\b/i, "Mystery"],
    [/\bhorror\b/i, "Horror"],
    [/\bdrama\b/i, "Drama"],
    [/\bcomedy\b/i, "Comedy"],
    [/\b(romance|romantic)\b/i, "Romance"],
    [/\b(anime|animated|animation)\b/i, "Animation"],
    [/\bfantasy\b/i, "Fantasy"],
    [/\badventure\b/i, "Adventure"]
  ];
  const genres: string[] = [];
  for (const [regex, label] of patterns) {
    if (regex.test(lower)) {
      genres.push(label);
    }
  }
  return genres.length > 0 ? genres : ["Drama"];
}

export async function executeSimilarityPipeline(
  request: SimilarRequest,
  env: Env,
  fetchFn: typeof fetch = fetch,
  ctx?: ExecutionContext
): Promise<SimilarResponse> {
  const startTime = Date.now();
  const config = getResolvedConfig(env);

  const rawSeedId = typeof request.seedId === "string" ? request.seedId.trim() : "";
  const rawSeedTitle = typeof request.seedTitle === "string" ? request.seedTitle.trim() : "";
  const displayQuery =
    (typeof request.query === "string" && request.query.trim()) ||
    rawSeedTitle ||
    rawSeedId;

  if (!rawSeedId && !rawSeedTitle) {
    return {
      mode: "ERROR",
      query: "",
      resolvedCount: 0,
      items: [],
      disclaimer: "seedId or seedTitle must not be empty.",
      fallbackUsed: false,
      error: "Invalid request: seedId or seedTitle is required."
    };
  }

  if (rawSeedTitle.length > 300 || rawSeedId.length > 200) {
    return {
      mode: "ERROR",
      query: displayQuery.substring(0, 50),
      resolvedCount: 0,
      items: [],
      disclaimer: "Seed identifier exceeds maximum allowed length.",
      fallbackUsed: false,
      error: "Invalid request: seedId or seedTitle is too long."
    };
  }

  const rawContentType = request.mediaType || request.contentType || "ALL";
  const contentType = (rawContentType === "MOVIES" ? "MOVIE" : rawContentType) as
    | "ALL"
    | "MOVIE"
    | "SERIES";
  const requestedLimit = Math.min(100, Math.max(1, request.limit ?? 20));
  const requestedPage = Math.max(1, request.page ?? 1);

  // 1. Resolve Seed Metadata & Local D1 Similarity Cushion
  let seedItem: CatalogItem | null = null;
  let d1SimilarItems: VerifiedEntertainmentItem[] = [];
  let d1TotalCount = 0;
  let d1PosterVerifiedCount = 0;

  if (env.DB) {
    try {
      const repo = new CatalogRepository(env.DB);
      seedItem = await repo.findSeedItem({
        seedId: rawSeedId || undefined,
        seedTitle: rawSeedTitle || undefined,
        mediaType: contentType
      });

      if (seedItem) {
        const effectiveLookupTitle = seedItem.title;
        const d1Result = await repo.findSimilar({
          seed: seedItem,
          seedTitle: effectiveLookupTitle,
          mediaType: contentType,
          genre: request.genre,
          country: request.country,
          limit: 500
        });

        d1SimilarItems = excludeSeedItems(d1Result.items, seedItem, effectiveLookupTitle);
        d1TotalCount = d1Result.totalCount;
        d1PosterVerifiedCount = d1SimilarItems.filter(it => Boolean(it.posterUrl)).length;
      }
    } catch (err) {
      console.error("[S-Finder] D1 similarity lookup failed:", err);
    }
  }

  const effectiveSeedTitle = seedItem?.title || rawSeedTitle || rawSeedId;
  const seedSummary = seedItem ? buildSeedSummary(seedItem) : undefined;

  // Deep Pagination Fast-Path: Serve page 2+ purely from D1 if available
  const startIndex = (requestedPage - 1) * requestedLimit;
  if (requestedPage > 1 && d1SimilarItems.length > startIndex) {
    const paged = slicePaginatedResults(
      d1SimilarItems,
      requestedPage,
      requestedLimit,
      d1TotalCount
    );
    return {
      mode: "CATALOG_SEARCH",
      query: displayQuery,
      seed: seedSummary,
      resolvedCount: paged.items.length,
      totalCount: paged.totalCount,
      page: requestedPage,
      hasMore: paged.hasMore,
      items: paged.items,
      disclaimer:
        "Displaying matching titles from verified entertainment catalog sources.",
      fallbackUsed: false
    };
  }

  // Adaptive timeout budget: 4,000ms (no retry) when D1 already has >= 5 poster-verified items, else 9,000ms
  const hasStrongD1Cushion = seedItem !== null && d1PosterVerifiedCount >= 5;
  const adaptiveGeminiTimeoutMs = Math.min(
    config.geminiTimeoutMs,
    hasStrongD1Cushion ? 4000 : 9000
  );
  const allowGeminiRetry = !hasStrongD1Cushion;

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
  const candidateRejections: CandidateRejection[] = [];

  // 2. AI Similarity Discovery (Gemini -> Parallel TVmaze/Wikidata/Wikipedia)
  if (env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim() !== "") {
    try {
      const retryDelayMs = env.RETRY_DELAY_MS
        ? parseInt(env.RETRY_DELAY_MS, 10)
        : undefined;
      const candidates = await requestGeminiSimilarCandidates({
        apiKey: env.GEMINI_API_KEY,
        seedTitle: effectiveSeedTitle,
        seedYear: seedItem?.releaseYear,
        seedGenres: seedItem?.genres,
        seedSynopsis: seedItem?.synopsis,
        mediaType: contentType,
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
        onDiagnostic: info => {
          geminiDiagInfo = info;
        }
      });

      // Strictly strip any candidate echoing the seed title itself before hitting external APIs
      const nonSeedCandidates = excludeSeedItems(
        candidates.map(c => ({
          id: undefined,
          title: c.canonicalTitle,
          originalTitle: null,
          candidate: c
        })),
        seedItem,
        effectiveSeedTitle
      ).map(wrapped => wrapped.candidate);

      if (geminiDiagInfo?.parseError) {
        diagnosticStage = "GEMINI_INVALID_RESPONSE";
      } else if (nonSeedCandidates.length === 0) {
        diagnosticStage = "GEMINI_ZERO_CANDIDATES";
      } else {
        try {
          const resolved = await resolveCandidatesAcrossProviders({
            candidates: nonSeedCandidates,
            contentType,
            genre: request.genre,
            country: request.country,
            config,
            tvmazeResolver,
            wikidataResolver,
            wikipediaResolver,
            candidateRejections
          });
          tvmazeDurationMs = resolved.tvmazeDurationMs;
          wikidataDurationMs = resolved.wikidataDurationMs;
          wikipediaDurationMs = resolved.wikipediaDurationMs;
          if (resolved.hasResolutionError) {
            diagnosticStage = "CATALOG_RESOLUTION_ERROR";
          }

          // Re-enforce strict seed exclusion + mediaType filter + prioritize poster-verified items
          const acceptedLiveItems = excludeSeedItems(
            resolved.liveResolvedItems,
            seedItem,
            effectiveSeedTitle
          ).filter(item => {
            if (contentType === "ALL") return true;
            return Deduplicator.normalizeMediaType(item.mediaType) === contentType;
          });

          const mergedLive = Deduplicator.mergeAndDeduplicate(acceptedLiveItems);
          const posterLive = mergedLive.filter(it => Boolean(it.posterUrl));
          const unposteredLive = mergedLive.filter(it => !it.posterUrl);
          const d1TopPosterSlice = d1SimilarItems.filter(it => Boolean(it.posterUrl)).slice(0, 4);

          const merged = excludeSeedItems(
            Deduplicator.mergeAndDeduplicate([
              ...posterLive,
              ...d1TopPosterSlice,
              ...unposteredLive,
              ...d1SimilarItems
            ]),
            seedItem,
            effectiveSeedTitle
          );

          verifiedItems = merged;
          if (verifiedItems.length > 0) {
            diagnosticStage = "AI_ENHANCED_SUCCESS";
            scheduleBackgroundCaching(acceptedLiveItems, env, ctx);
          } else if (
            candidateRejections.length > 0 &&
            candidateRejections.every(r => r.reason === "LOOKUP_ERROR")
          ) {
            diagnosticStage = "CATALOG_RESOLUTION_ERROR";
          } else {
            diagnosticStage = "CATALOG_NO_CANDIDATES_RESOLVED";
          }
        } catch {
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

  // 3. Return AI-enhanced merged similarity response
  if (verifiedItems.length > 0) {
    const diag: PipelineDiagnostic = {
      stage: diagnosticStage,
      configuredModel: config.primaryModel,
      geminiDurationMs: geminiDiagInfo?.durationMs,
      tvmazeDurationMs,
      wikidataDurationMs,
      wikipediaDurationMs,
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
      catalogRecordsReturned: verifiedItems.length,
      candidateRejections,
      finalMode: "AI_ENHANCED",
      fallbackUsed: false,
      totalElapsedMs: Date.now() - startTime
    };
    console.log("[S-Finder Similar Diagnostic]", JSON.stringify(diag));

    const paged = slicePaginatedResults(
      verifiedItems,
      requestedPage,
      requestedLimit,
      Math.max(verifiedItems.length, d1TotalCount)
    );

    return {
      mode: "AI_ENHANCED",
      query: displayQuery,
      seed: seedSummary,
      resolvedCount: paged.items.length,
      totalCount: paged.totalCount,
      page: requestedPage,
      hasMore: paged.hasMore,
      items: paged.items,
      disclaimer:
        "Recommendations match tone, tropes, and story DNA against verified entertainment catalog records.",
      fallbackUsed: false,
      diagnostic: diag
    };
  }

  let resolvedSeedSummary = seedSummary;

  // 3b. Wikipedia + External Resolver Seed Fallback when seed was absent from D1 and Gemini returned 0 live items
  if (!seedItem && d1SimilarItems.length === 0 && env.DB && rawSeedTitle) {
    try {
      const seedCandidate = {
        canonicalTitle: rawSeedTitle,
        expectedMediaType: (contentType === "SERIES" ? "TV_SERIES" : "MOVIE") as any,
        matchReason: "Seed metadata lookup"
      };

      const [wikiOutcome, extOutcome] = await Promise.allSettled([
        wikipediaResolver.getCallCount() < 4
          ? (async (): Promise<VerifiedEntertainmentItem | null> => {
              const hits = await wikipediaResolver.search(rawSeedTitle, 3);
              for (const hit of hits.slice(0, 3)) {
                const summary = await wikipediaResolver.fetchPageSummary(hit.title);
                if (!summary || !wikipediaResolver.isEntertainmentPage(summary)) continue;
                const inferredType = wikipediaResolver.inferMediaType(summary);
                if (contentType === "MOVIE" && inferredType !== "MOVIE") continue;
                if (contentType === "SERIES" && inferredType !== "TV_SERIES") continue;
                const item = wikipediaResolver.mapSummaryToVerifiedItem(
                  summary,
                  "Seed metadata resolved from Wikipedia.",
                  inferredType
                );
                const fullText = `${summary.description || ""} ${summary.extract || ""}`.trim();
                item.genres = inferGenresFromText(fullText);
                return item;
              }
              return null;
            })()
          : Promise.resolve(null),
        contentType === "SERIES"
          ? tvmazeResolver.resolveCandidates([seedCandidate])
          : wikidataResolver.resolveCandidates([seedCandidate])
      ]);

      const wikiSeed = wikiOutcome.status === "fulfilled" ? wikiOutcome.value : null;
      const extItems = extOutcome.status === "fulfilled" ? extOutcome.value : [];
      const extSeed = extItems.length > 0 ? extItems[0] : null;

      let chosenVerified: VerifiedEntertainmentItem | null = null;
      if (wikiSeed && extSeed) {
        chosenVerified = {
          ...extSeed,
          title: wikiSeed.title || extSeed.title,
          synopsis: wikiSeed.synopsis || extSeed.synopsis,
          posterUrl: wikiSeed.posterUrl || extSeed.posterUrl,
          genres: Array.from(new Set([...(extSeed.genres || []), ...(wikiSeed.genres || [])]))
        };
      } else {
        chosenVerified = wikiSeed || extSeed;
      }

      if (chosenVerified) {
        const syntheticSeed = mapVerifiedItemToCatalogItem(chosenVerified);
        const repo = new CatalogRepository(env.DB);
        const d1FallbackRes = await repo.findSimilar({
          seed: syntheticSeed,
          seedTitle: syntheticSeed.title,
          mediaType: contentType,
          genre: request.genre,
          country: request.country,
          limit: 500
        });
        d1SimilarItems = excludeSeedItems(
          d1FallbackRes.items,
          syntheticSeed,
          syntheticSeed.title
        );
        d1TotalCount = d1FallbackRes.totalCount;
        resolvedSeedSummary = buildSeedSummary(syntheticSeed);
      }
    } catch {
      // Ignore transient external lookup errors during synthetic seed fallback
    }
  }

  // 4. Local D1 Fallback when Gemini is unavailable / fails / resolves zero external titles
  if (d1SimilarItems.length > 0) {
    const usedFallback = geminiFailed || geminiTimedOut || Boolean(env.GEMINI_API_KEY?.trim());
    const paged = slicePaginatedResults(
      d1SimilarItems,
      requestedPage,
      requestedLimit,
      d1TotalCount
    );
    return {
      mode: "CATALOG_SEARCH",
      query: displayQuery,
      seed: resolvedSeedSummary,
      resolvedCount: paged.items.length,
      totalCount: paged.totalCount,
      page: requestedPage,
      hasMore: paged.hasMore,
      items: paged.items,
      disclaimer:
        "Displaying similar titles matched directly from our verified catalog.",
      fallbackUsed: usedFallback,
      error: failureReason || undefined
    };
  }

  // 5. Empty response
  return {
    mode: "EMPTY",
    query: displayQuery,
    seed: seedSummary,
    resolvedCount: 0,
    totalCount: 0,
    page: requestedPage,
    hasMore: false,
    items: [],
    disclaimer: geminiFailed
      ? "AI similarity discovery is temporarily unavailable, and no matching catalog items were found."
      : "No similar verified titles found for that seed title.",
    fallbackUsed: geminiFailed,
    error: failureReason || undefined
  };
}
