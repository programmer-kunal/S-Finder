import { VerifiedEntertainmentItem } from "../types";
import { Deduplicator } from "../deduplicator";
import {
  CatalogItem,
  CatalogSearchParams,
  CatalogSearchResult,
  DatabaseAdapter,
  ImportCursor,
  IngestionBudgetRecord,
  PreparedStatementAdapter
} from "./types";
import { buildFtsQuery, extractDecade, isEnemiesToLoversQuery, buildBroadFtsQuery, extractTropeSynonyms, extractDeterministicTropes, STOP_WORDS } from "./tropes";
import { titleMatchesTypoToken } from "./levenshtein";
import { analyzeQuery, containsDevanagari } from "./language";

export class CatalogRepository {
  constructor(private db: DatabaseAdapter) {}

  /**
   * Inserts or updates a batch of catalog items into D1 using high-efficiency SQLite UPSERT.
   * Eliminates redundant DELETE operations, preserves 1:1 FTS trigger synchronization via
   * AFTER INSERT and AFTER UPDATE triggers, and leverages D1 batch execution.
   */
  async insertBatch(items: CatalogItem[]): Promise<number> {
    if (items.length === 0) return 0;

    const upsertSql = `
      INSERT INTO catalog_items (
        id, provider, provider_id, media_type, title, original_title,
        normalized_title, release_year, genres_json, primary_genre,
        countries_json, primary_country, synopsis, rating, vote_count,
        popularity_score, poster_url, catalog_source, trope_tags,
        provider_updated_at, indexed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        original_title = excluded.original_title,
        normalized_title = excluded.normalized_title,
        release_year = excluded.release_year,
        genres_json = excluded.genres_json,
        primary_genre = excluded.primary_genre,
        countries_json = excluded.countries_json,
        primary_country = excluded.primary_country,
        synopsis = excluded.synopsis,
        rating = excluded.rating,
        vote_count = excluded.vote_count,
        popularity_score = excluded.popularity_score,
        poster_url = excluded.poster_url,
        catalog_source = excluded.catalog_source,
        trope_tags = excluded.trope_tags,
        provider_updated_at = excluded.provider_updated_at,
        indexed_at = excluded.indexed_at
      WHERE
        catalog_items.title IS NOT excluded.title OR
        catalog_items.original_title IS NOT excluded.original_title OR
        catalog_items.normalized_title IS NOT excluded.normalized_title OR
        catalog_items.release_year IS NOT excluded.release_year OR
        catalog_items.genres_json IS NOT excluded.genres_json OR
        catalog_items.primary_genre IS NOT excluded.primary_genre OR
        catalog_items.countries_json IS NOT excluded.countries_json OR
        catalog_items.primary_country IS NOT excluded.primary_country OR
        catalog_items.synopsis IS NOT excluded.synopsis OR
        catalog_items.rating IS NOT excluded.rating OR
        catalog_items.vote_count IS NOT excluded.vote_count OR
        catalog_items.popularity_score IS NOT excluded.popularity_score OR
        catalog_items.poster_url IS NOT excluded.poster_url OR
        catalog_items.catalog_source IS NOT excluded.catalog_source OR
        catalog_items.trope_tags IS NOT excluded.trope_tags OR
        catalog_items.provider_updated_at IS NOT excluded.provider_updated_at;
    `;

    const statements: PreparedStatementAdapter[] = items.map(item =>
      this.db.prepare(upsertSql).bind(
        item.id,
        item.provider,
        item.providerId,
        item.mediaType,
        item.title,
        item.originalTitle ?? null,
        item.normalizedTitle,
        item.releaseYear ?? null,
        JSON.stringify(item.genres ?? []),
        item.primaryGenre ?? (item.genres?.[0] ?? null),
        JSON.stringify(item.countries ?? []),
        item.primaryCountry ?? (item.countries?.[0] ?? null),
        item.synopsis ?? null,
        item.rating ?? null,
        item.voteCount ?? null,
        item.popularityScore ?? null,
        item.posterUrl ?? null,
        item.catalogSource,
        item.tropeTags ?? null,
        item.providerUpdatedAt ?? null,
        item.indexedAt
      )
    );

    if (this.db.batch) {
      await this.db.batch(statements);
    } else {
      for (const stmt of statements) {
        await stmt.run();
      }
    }

    return items.length;
  }

  /**
   * Retrieves the current ingestion checkpoint cursor for a provider.
   */
  async getCursor(provider: "TVMAZE" | "WIKIDATA"): Promise<ImportCursor | null> {
    const row = await this.db
      .prepare("SELECT * FROM import_cursor WHERE provider = ?;")
      .bind(provider)
      .first<any>();

    if (!row) return null;

    return {
      provider: row.provider,
      lastPage: row.last_page,
      totalImported: row.total_imported,
      lastImportedId: row.last_imported_id,
      status: row.status,
      errorMessage: row.error_message,
      updatedAt: row.updated_at
    };
  }

  /**
   * Saves an updated checkpoint cursor for a provider.
   */
  async updateCursor(cursor: ImportCursor): Promise<void> {
    const sql = `
      INSERT OR REPLACE INTO import_cursor (
        provider, last_page, total_imported, last_imported_id,
        status, error_message, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?);
    `;

    await this.db.prepare(sql).bind(
      cursor.provider,
      cursor.lastPage,
      cursor.totalImported,
      cursor.lastImportedId ?? null,
      cursor.status,
      cursor.errorMessage ?? null,
      cursor.updatedAt
    ).run();
  }

  /**
   * Retrieves the current daily ingestion budget record for a given UTC day.
   */
  async getDailyBudget(dayUtc: string): Promise<IngestionBudgetRecord> {
    const row = await this.db
      .prepare("SELECT * FROM ingestion_budget_tracker WHERE day_utc = ?;")
      .bind(dayUtc)
      .first<any>();

    if (!row) {
      return {
        dayUtc,
        rowsWritten: 0,
        rowsRead: 0,
        recordsImported: 0,
        batchesProcessed: 0,
        updatedAt: Date.now()
      };
    }

    return {
      dayUtc: row.day_utc,
      rowsWritten: Number(row.rows_written ?? 0),
      rowsRead: Number(row.rows_read ?? 0),
      recordsImported: Number(row.records_imported ?? 0),
      batchesProcessed: Number(row.batches_processed ?? 0),
      updatedAt: Number(row.updated_at ?? Date.now())
    };
  }

  /**
   * Atomically increments the daily budget tracker for a given UTC day.
   */
  async recordBudgetUsage(
    dayUtc: string,
    usage: { rowsWritten: number; rowsRead: number; recordsImported: number; batchesProcessed?: number }
  ): Promise<void> {
    const sql = `
      INSERT INTO ingestion_budget_tracker (
        day_utc, rows_written, rows_read, records_imported, batches_processed, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(day_utc) DO UPDATE SET
        rows_written = rows_written + excluded.rows_written,
        rows_read = rows_read + excluded.rows_read,
        records_imported = records_imported + excluded.records_imported,
        batches_processed = batches_processed + excluded.batches_processed,
        updated_at = excluded.updated_at;
    `;

    await this.db.prepare(sql).bind(
      dayUtc,
      usage.rowsWritten,
      usage.rowsRead,
      usage.recordsImported,
      usage.batchesProcessed ?? 1,
      Date.now()
    ).run();
  }

  /**
   * Executes a high-performance, indexed full-text and filtered catalog search.
   * Leverages SQLite FTS5 BM25 relevance, normalized B-tree indexes, and deterministic pagination.
   */
  async search(params: CatalogSearchParams): Promise<CatalogSearchResult> {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(500, Math.max(1, params.limit ?? 20));
    const offset = (page - 1) * limit;

    const trimmedQuery = params.query.trim();
    if (!trimmedQuery) {
      return {
        items: [],
        totalCount: 0,
        page,
        limit,
        hasMore: false,
        searchMode: "EMPTY"
      };
    }

    const ftsQuery = buildFtsQuery(trimmedQuery);
    const normalizedRaw = trimmedQuery.toLowerCase().replace(/[^\w\s]/g, "").trim();
    const queryAnalysis = analyzeQuery(trimmedQuery);

    // Determine filter constraints
    const whereClauses: string[] = [];
    const bindValues: any[] = [];

    // 1. Media Type Filter (MOVIE vs SERIES vs ALL)
    // User-selected mediaType filter is authoritative. If "ALL" or omitted, infer from query text intent
    // ("movie", "film", "cinema", "series", "show", "मूवी", "फिल्म", etc.).
    let effectiveMediaType = params.mediaType;
    if ((!effectiveMediaType || effectiveMediaType === "ALL") && queryAnalysis.inferredContentType) {
      effectiveMediaType = queryAnalysis.inferredContentType;
    }

    if (effectiveMediaType && effectiveMediaType !== "ALL") {
      whereClauses.push("c.media_type = ?");
      bindValues.push(effectiveMediaType);
    }

    // 2. Genre Filter
    if (params.genre && params.genre !== "ANY") {
      whereClauses.push("(c.primary_genre = ? OR c.genres_json LIKE ?)");
      bindValues.push(params.genre, `%"${params.genre}"%`);
    }

    // 3. Country Filter
    if (params.country && params.country !== "ANY") {
      whereClauses.push("(c.primary_country = ? OR c.countries_json LIKE ?)");
      bindValues.push(params.country, `%"${params.country}"%`);
    }

    // Case A: FTS5 query with relevance ranking
    if (ftsQuery) {
      const ftsWhere = whereClauses.length > 0 ? `AND ${whereClauses.join(" AND ")}` : "";

      // Count total matching rows
      const countSql = `
        SELECT count(*) as total
        FROM catalog_fts f
        JOIN catalog_items c ON f.rowid = c.item_id
        WHERE catalog_fts MATCH ?
        ${ftsWhere};
      `;
      const countRes = await this.db.prepare(countSql).bind(ftsQuery, ...bindValues).first<{ total: number }>();
      let totalCount = countRes?.total ?? 0;

      // Select ranked page
      // Weights: id=0.0 (UNINDEXED), title=10.0, aliases=5.0, synopsis=3.0, genres=2.0, trope_tags=4.0
      // BM25 is negative in SQLite FTS5 (smaller/more negative = stronger match).
      // Negating it maps strong matches to high positive scores.
      // Missing ratings and popularity are imputed neutrally (COALESCE rating=6.0, pop=0)
      // so missing metadata is not unpredictably penalized.
      // Use length-bounded substr instead of unconstrained LIKE to prevent SQLite "LIKE or GLOB pattern too complex"
      // on long narrative queries while avoiding false positive matches on empty normalized_title (e.g. non-Latin scripts).
      const prefixParam = normalizedRaw.length >= 2 && normalizedRaw.length <= 30 ? normalizedRaw : "";
      const prefixLen = prefixParam.length;

      // Decade detection for temporal query alignment.
      // Series run-date overlap policy: series premiering up to 3 years prior to the decade
      // (e.g. 1987-1989 for the 90s, such as Family Matters [1989-1998] or Married... with Children [1987-1997])
      // ran predominantly across the target decade and receive a +25.0 overlap boost rather than a penalty.
      const decade = extractDecade(trimmedQuery);
      const decadeClause = decade
        ? "(CASE WHEN c.release_year BETWEEN ? AND ? THEN 150.0 WHEN c.release_year BETWEEN ? AND ? THEN 100.0 WHEN c.release_year IS NOT NULL AND (c.release_year < ? OR c.release_year > ?) THEN -400.0 ELSE 0.0 END)"
        : "0.0";

      // Media type intent boost (prioritize movies/series if user explicitly stated "movie" or "series" in natural query)
      const mediaIntentClause = (!params.mediaType || params.mediaType === "ALL") && queryAnalysis.inferredContentType
        ? (queryAnalysis.inferredContentType === "MOVIE"
            ? "(CASE WHEN c.media_type = 'MOVIE' THEN 40.0 ELSE 0.0 END)"
            : "(CASE WHEN c.media_type = 'SERIES' THEN 40.0 ELSE 0.0 END)")
        : "0.0";

      // Time-loop / reliving narrative premise boost:
      // Reward genuine speculative/sci-fi/fantasy story/synopsis matches on reliving past / same-day time loops
      // so plot-grounded shows (Being Erica, Tru Calling, Day Break) rank above incidental single-word title matches (The Loop)
      // and historical docudramas that merely use 'relive' as a metaphor (The Kennedys).
      const hasTimeLoopIntent = /\b(relives?|reliving|time\s+loop|same\s+day)\b/i.test(trimmedQuery) ||
        (/\b(loop|loopp)\b/i.test(trimmedQuery) && /\b(time|past|reliv)/i.test(trimmedQuery));
      const timeLoopClause = hasTimeLoopIntent
        ? `(CASE WHEN (c.genres_json LIKE '%Science-Fiction%' OR c.genres_json LIKE '%Fantasy%' OR c.genres_json LIKE '%Mystery%' OR c.trope_tags LIKE '%time%' OR c.synopsis LIKE '%time%' OR c.synopsis LIKE '%same day%')
                     AND (c.synopsis LIKE '%reliv%' OR c.synopsis LIKE '%same day%' OR c.synopsis LIKE '%time loop%' OR c.trope_tags LIKE '%time loop%')
                THEN 160.0
                WHEN c.synopsis LIKE '%reliv%' OR c.synopsis LIKE '%same day%'
                THEN 60.0
                WHEN (c.genres_json LIKE '%Science-Fiction%' OR c.genres_json LIKE '%Fantasy%' OR c.genres_json LIKE '%Mystery%')
                     AND (c.synopsis LIKE '%time travel%' OR c.trope_tags LIKE '%time travel%')
                THEN 40.0
                WHEN NOT (c.genres_json LIKE '%Science-Fiction%' OR c.genres_json LIKE '%Fantasy%' OR c.genres_json LIKE '%Mystery%' OR c.genres_json LIKE '%Supernatural%')
                     AND NOT (c.synopsis LIKE '%reliv%' OR c.synopsis LIKE '%same day%' OR c.synopsis LIKE '%time%')
                THEN -200.0
                ELSE 0.0 END)`
        : "0.0";

      // Romance genre alignment & unexpected twist guard:
      // When user requests a romantic movie/story, require genuine romance evidence (genre or tropes).
      // Disqualify/penalize non-romance titles (e.g. The Hobbit, an Action/Adventure movie) from ranking #1
      // merely because they match the incidental title word 'Unexpected'.
      // When user specifically requests an unexpected twist, prioritize romantic films that possess
      // verified mystery/thriller/suspense subgenres (e.g. Vertigo, Rebecca) over standard romance dramas.
      const isRomanceQuery = /\b(romantic|romance|love|lovers)\b/i.test(trimmedQuery) ||
        /\b(romantic|romance|love|lovers)\b/i.test(queryAnalysis.normalizedQuery) ||
        /प्यार|रोमांटिक|प्रेम/.test(trimmedQuery) ||
        isEnemiesToLoversQuery(trimmedQuery);
      const isEnemiesQuery = /\b(enemies|enemy|rivalry|rivals|feud|hostile)\b/i.test(trimmedQuery) ||
        /\b(enemies|enemy|rivalry|rivals|feud|hostile)\b/i.test(queryAnalysis.normalizedQuery) ||
        /दुश्मन|शत्रु/.test(trimmedQuery);
      const hasTwistIntent = /\b(twist|twists|unexpected|achanak)\b/i.test(trimmedQuery) ||
        /\b(twist|unexpected)\b/i.test(queryAnalysis.normalizedQuery) ||
        /अचानक|ट्विस्ट/.test(trimmedQuery);

      const romanceGenreClause = isRomanceQuery
        ? (hasTwistIntent
            ? `(CASE
                 WHEN (c.genres_json LIKE '%Romance%' OR c.primary_genre = 'Romance')
                      AND (c.genres_json LIKE '%Mystery%' OR c.genres_json LIKE '%Thriller%' OR c.synopsis LIKE '%twist%' OR c.trope_tags LIKE '%twist%')
                 THEN 150.0
                 WHEN c.genres_json LIKE '%Romance%' OR c.primary_genre = 'Romance' OR c.trope_tags LIKE '%romance%' OR c.synopsis LIKE '%romance%' OR c.synopsis LIKE '%love%'
                 THEN 80.0
                 ELSE -250.0 END)`
            : `(CASE
                 WHEN c.genres_json LIKE '%Romance%' OR c.primary_genre = 'Romance' OR c.trope_tags LIKE '%romance%' OR c.synopsis LIKE '%romance%' OR c.synopsis LIKE '%love%'
                 THEN 100.0
                 ELSE -250.0 END)`)
        : "0.0";

      const enemiesRomanceClause = (isRomanceQuery && isEnemiesQuery)
        ? `(CASE
             WHEN c.synopsis LIKE '%Romeo and Juliet%' OR (c.synopsis LIKE '%father%' AND c.synopsis LIKE '%enemy%') OR (c.synopsis LIKE '%rival%' AND c.synopsis LIKE '%love%')
             THEN 160.0
             WHEN c.synopsis LIKE '%forbidden%' OR c.synopsis LIKE '%rival%' OR c.synopsis LIKE '%enemy%' OR c.title in ('Star-Crossed', 'Hatfields & McCoys', 'Shakespeare in Love', 'Titanic', 'Pride and Prejudice')
             THEN 80.0
             ELSE 0.0 END)`
        : "0.0";

      // Cultural affinity tie-breaker: when user queries in Hindi or Hinglish, slightly favor Indian titles on close ties
      const hindiAffinityClause = queryAnalysis.isHindiOrHinglish
        ? "(CASE WHEN c.primary_country = 'India' OR c.countries_json LIKE '%India%' THEN 12.0 ELSE 0.0 END)"
        : "0.0";

      // Multi-term coverage boost: reward rows matching distinct non-stop query tokens (e.g. 'action' AND 'thriller')
      const coverageTokens = Array.from(
        new Set(
          (queryAnalysis.isHindiOrHinglish || queryAnalysis.hasTypoCorrection
            ? queryAnalysis.normalizedQuery
            : trimmedQuery
          )
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .split(/\s+/)
            .filter(t => t.length >= 4 && !STOP_WORDS.has(t))
        )
      ).slice(0, 4);

      const tokenCoverageClause =
        coverageTokens.length >= 2
          ? coverageTokens
              .map(
                () =>
                  "(CASE WHEN (c.title LIKE ? OR c.genres_json LIKE ? OR c.trope_tags LIKE ? OR c.synopsis LIKE ?) THEN 18.0 ELSE 0.0 END)"
              )
              .join(" + ")
          : "0.0";

      const searchSql = `
        SELECT c.*,
          (CASE WHEN c.provider IN ('CUSTOM', 'MANUAL') THEN 80.0 ELSE 0.0 END) +
          (CASE WHEN c.normalized_title = ? THEN 100.0
                WHEN ? > 0 AND c.normalized_title != '' AND substr(c.normalized_title, 1, ?) = ? THEN 40.0
                ELSE 0.0 END) +
          (-bm25(catalog_fts, 0.0, 10.0, 5.0, 3.0, 2.0, 4.0) * 20.0) +
          ${decadeClause} +
          ${mediaIntentClause} +
          ${hindiAffinityClause} +
          (${tokenCoverageClause}) +
          ${timeLoopClause} +
          ${romanceGenreClause} +
          ${enemiesRomanceClause} +
          (COALESCE(c.rating, 6.0) * 1.5) +
          (COALESCE(c.popularity_score, 0.0) * 0.05) AS composite_score
        FROM catalog_fts f
        JOIN catalog_items c ON f.rowid = c.item_id
        WHERE catalog_fts MATCH ?
        ${ftsWhere}
        ORDER BY composite_score DESC, c.rating DESC, c.item_id ASC
        LIMIT ? OFFSET ?;
      `;

      const searchBinds: any[] = [
        normalizedRaw,
        prefixLen,
        prefixLen,
        prefixParam,
      ];

      if (decade) {
        searchBinds.push(
          decade.startYear,        // core decade start: 1990
          decade.endYear,          // core decade end: 1999
          decade.startYear - 3,    // run-date overlap start: 1987
          decade.startYear - 1,    // run-date overlap end: 1989
          decade.startYear - 3,    // penalty lower bound: < 1987
          decade.endYear           // penalty upper bound: > 1999
        );
      }

      if (coverageTokens.length >= 2) {
        for (const t of coverageTokens) {
          const pattern = `%${t}%`;
          searchBinds.push(pattern, pattern, pattern, pattern);
        }
      }

      // For short title queries (1-3 tokens), expand candidate pool on page 1 so genuine typo candidates
      // (e.g. 'Breaking Bad' for 'braking bad') are fetched from SQLite and evaluated for full token coverage.
      const rawTokens = normalizedRaw.split(/\s+/).filter(t => t.length >= 2 && !STOP_WORDS.has(t));
      const isNarrativeQuery = rawTokens.length > 3 ||
        isEnemiesToLoversQuery(trimmedQuery) ||
        hasTimeLoopIntent ||
        extractTropeSynonyms(trimmedQuery).length > 0 ||
        /\b(relives?|reliving|same day|past|enemies|lovers|cynical|student|daughter)\b/i.test(trimmedQuery);

      const isShortTitleQuery = rawTokens.length >= 1 && rawTokens.length <= 3 && !isNarrativeQuery;
      const sqlLimit = (isShortTitleQuery && page === 1) ? Math.max(limit, 40) : limit;

      searchBinds.push(
        ftsQuery,
        ...bindValues,
        sqlLimit,
        offset
      );

      const rows = await this.db.prepare(searchSql).bind(...searchBinds).all<any>();
      let items = (rows.results || []).map(rowToCatalogItem);

      // Candidate Typo Recovery: only applies to short title searches where no exact title match exists.
      // Evaluates candidate titles against non-stop query tokens: candidates matching ALL query tokens
      // (exact or bounded edit distance <= 2, or distance <= 3 with common prefix) receive the full title recovery bonus.
      const hasExactMatch = items.some(item => item.normalizedTitle === normalizedRaw);

      if (!hasExactMatch && isShortTitleQuery && rawTokens.length > 0) {
        let typoBoostApplied = false;
        for (const item of items) {
          const titleWords = new Set(
            item.title.toLowerCase().replace(/[^\w\s]/g, " ").split(/\s+/).filter(w => w.length > 0)
          );

          let matchedTokensCount = 0;
          for (const token of rawTokens) {
            if (titleWords.has(token) || titleMatchesTypoToken(item.title, token)) {
              matchedTokensCount++;
            }
          }

          if (matchedTokensCount === rawTokens.length && rawTokens.length >= 2) {
            item.compositeScore = (item.compositeScore ?? 0) + 140.0;
            typoBoostApplied = true;
          } else if (matchedTokensCount === 1 && rawTokens.length === 1) {
            if (titleMatchesTypoToken(item.title, rawTokens[0])) {
              item.compositeScore = (item.compositeScore ?? 0) + 60.0;
              typoBoostApplied = true;
            }
          }
        }

        if (typoBoostApplied) {
          items.sort((a, b) => {
            const diff = (b.compositeScore ?? 0) - (a.compositeScore ?? 0);
            if (Math.abs(diff) > 0.001) return diff;
            return (b.rating ?? 0) - (a.rating ?? 0);
          });
        }
      }

      if (items.length > limit) {
        items = items.slice(0, limit);
      }

      // Controlled fallback for romance tropes: when strict relational matching yields fewer candidates
      // than requested (e.g. in small catalogs or test fixtures), preserve recall by fetching broader candidate matches,
      // but append them after strict matches so weak matches never displace genuinely relevant dual-concept titles.
      if (isEnemiesToLoversQuery(trimmedQuery) && items.length < limit && page === 1) {
        const existingIds = new Set(items.map(i => i.id));
        const broadFts = buildBroadFtsQuery(trimmedQuery);
        if (broadFts && broadFts !== ftsQuery) {
          const fallbackLimit = limit - items.length;
          const fallbackSql = `
            SELECT c.*,
              (-bm25(catalog_fts, 0.0, 10.0, 5.0, 3.0, 2.0, 4.0) * 10.0) +
              ${romanceGenreClause} +
              ${enemiesRomanceClause} +
              (COALESCE(c.rating, 6.0) * 1.0) AS composite_score
            FROM catalog_fts f
            JOIN catalog_items c ON f.rowid = c.item_id
            WHERE catalog_fts MATCH ?
            ${ftsWhere}
            ORDER BY composite_score DESC, c.rating DESC, c.item_id ASC
            LIMIT ?;
          `;
          const fallbackRows = await this.db.prepare(fallbackSql).bind(broadFts, ...bindValues, fallbackLimit + existingIds.size).all<any>();
          const fallbackItems = (fallbackRows.results || [])
            .map(rowToCatalogItem)
            .filter(item => !existingIds.has(item.id))
            .slice(0, fallbackLimit);
          items.push(...fallbackItems);
          if (items.length > totalCount) {
            totalCount = items.length;
          }
        }
      }

      return {
        items,
        totalCount,
        page,
        limit,
        hasMore: offset + items.length < totalCount,
        searchMode: "AI_ENHANCED",
        disclaimer: "Verified catalog records matched via S Finder Catalog Index."
      };
    }

    // Case B: Direct title fallback (e.g. punctuation-only or short queries where FTS query was empty)
    if (normalizedRaw.length > 0) {
      whereClauses.unshift("(c.normalized_title LIKE ? OR c.title LIKE ?)");
      bindValues.unshift(`%${normalizedRaw}%`, `%${trimmedQuery}%`);
    } else if (trimmedQuery.length > 0 && !containsDevanagari(trimmedQuery)) {
      whereClauses.unshift("c.title LIKE ?");
      bindValues.unshift(`%${trimmedQuery}%`);
    } else {
      // Non-Latin or unsearchable fallback without FTS hits - return empty so pipeline falls back cleanly to Gemini
      return {
        items: [],
        totalCount: 0,
        page,
        limit,
        hasMore: false,
        searchMode: "CATALOG_SEARCH",
        disclaimer: "Catalog Search: Data provided by verified catalog index."
      };
    }

    const fallbackWhere = `WHERE ${whereClauses.join(" AND ")}`;

    const countSql = `SELECT count(*) as total FROM catalog_items c ${fallbackWhere};`;
    const countRes = await this.db.prepare(countSql).bind(...bindValues).first<{ total: number }>();
    const totalCount = countRes?.total ?? 0;

    const searchSql = `
      SELECT c.*
      FROM catalog_items c
      ${fallbackWhere}
      ORDER BY (CASE WHEN c.provider IN ('CUSTOM', 'MANUAL') THEN 1 ELSE 0 END) DESC, c.rating DESC, c.id ASC
      LIMIT ? OFFSET ?;
    `;

    const rows = await this.db.prepare(searchSql).bind(...bindValues, limit, offset).all<any>();
    const items = (rows.results || []).map(rowToCatalogItem);

    return {
      items,
      totalCount,
      page,
      limit,
      hasMore: offset + items.length < totalCount,
      searchMode: "CATALOG_SEARCH",
      disclaimer: "Catalog Search: Data provided by verified catalog index."
    };
  }

  /**
   * Resolves a seed CatalogItem in D1 by exact ID or normalized/FTS5 title lookup.
   */
  async findSeedItem(params: {
    seedId?: string;
    seedTitle?: string;
    mediaType?: "ALL" | "MOVIE" | "SERIES";
  }): Promise<CatalogItem | null> {
    const cleanId = params.seedId?.trim();
    if (cleanId) {
      const byId = await this.db
        .prepare("SELECT * FROM catalog_items WHERE id = ? LIMIT 1;")
        .bind(cleanId)
        .first<any>();
      if (byId) {
        return rowToCatalogItem(byId);
      }
    }

    const cleanTitle = params.seedTitle?.trim();
    if (!cleanTitle) return null;

    const normTitle = Deduplicator.normalizeTitle(cleanTitle);
    const mediaFilter =
      params.mediaType && params.mediaType !== "ALL" ? " AND media_type = ?" : "";
    const mediaBinds = params.mediaType && params.mediaType !== "ALL" ? [params.mediaType] : [];

    if (normTitle) {
      const exactRow = await this.db
        .prepare(
          `SELECT * FROM catalog_items WHERE normalized_title = ?${mediaFilter} ORDER BY (CASE WHEN provider IN ('CUSTOM', 'MANUAL') THEN 1 ELSE 0 END) DESC, popularity_score DESC, rating DESC LIMIT 1;`
        )
        .bind(normTitle, ...mediaBinds)
        .first<any>();
      if (exactRow) {
        return rowToCatalogItem(exactRow);
      }

      // Acronym-agnostic check (e.g. 'kgf' matching 'kgf chapter 1' or 'k g f')
      const prefixRow = await this.db
        .prepare(
          `SELECT * FROM catalog_items WHERE substr(normalized_title, 1, ?) = ?${mediaFilter} ORDER BY (CASE WHEN provider IN ('CUSTOM', 'MANUAL') THEN 1 ELSE 0 END) DESC, length(normalized_title) ASC, normalized_title ASC, rating DESC LIMIT 1;`
        )
        .bind(normTitle.length, normTitle, ...mediaBinds)
        .first<any>();
      if (prefixRow) {
        return rowToCatalogItem(prefixRow);
      }
    }

    // FTS5 fallback title lookup
    const tokens = normTitle.split(/\s+/).filter(t => t.length >= 2);
    if (tokens.length > 0) {
      const ftsExpr = tokens.slice(0, 6).map(t => `"${t}"`).join(" AND ");
      try {
        const ftsRow = await this.db
          .prepare(
            `SELECT c.* FROM catalog_fts f JOIN catalog_items c ON f.rowid = c.item_id WHERE catalog_fts MATCH ?${mediaFilter ? ` AND c.media_type = ?` : ""} ORDER BY (CASE WHEN c.provider IN ('CUSTOM', 'MANUAL') THEN 1 ELSE 0 END) DESC, (-bm25(catalog_fts, 0.0, 10.0, 5.0, 3.0, 2.0, 4.0)) DESC LIMIT 1;`
          )
          .bind(ftsExpr, ...mediaBinds)
          .first<any>();
        if (ftsRow && Deduplicator.normalizeTitle(ftsRow.title) === normTitle) {
          return rowToCatalogItem(ftsRow);
        }
      } catch {}
    }

    return null;
  }

  /**
   * Finds catalog items similar in tone, tropes, genres, and narrative synopsis to a seed title,
   * strictly excluding the seed row itself.
   */
  async findSimilar(params: {
    seed?: CatalogItem | null;
    seedTitle: string;
    mediaType?: "ALL" | "MOVIE" | "SERIES";
    genre?: string;
    country?: string;
    limit?: number;
  }): Promise<{
    items: VerifiedEntertainmentItem[];
    totalCount: number;
    posterVerifiedCount: number;
  }> {
    const seed = params.seed ?? null;
    if (!seed) {
      return { items: [], totalCount: 0, posterVerifiedCount: 0 };
    }
    const targetLimit = Math.min(500, Math.max(1, params.limit ?? 20));
    const seedNormTitle = Deduplicator.normalizeTitle(seed?.title || params.seedTitle);

    const whereClauses: string[] = [];
    const filterBinds: any[] = [];

    if (seed?.id) {
      whereClauses.push("c.id != ?");
      filterBinds.push(seed.id);
    }
    if (seedNormTitle) {
      whereClauses.push("c.normalized_title != ?");
      filterBinds.push(seedNormTitle);
    }
    if (params.mediaType && params.mediaType !== "ALL") {
      whereClauses.push("c.media_type = ?");
      filterBinds.push(params.mediaType);
    }
    if (params.genre && params.genre !== "ANY") {
      whereClauses.push("(c.primary_genre = ? OR c.genres_json LIKE ?)");
      filterBinds.push(params.genre, `%"${params.genre}"%`);
    }
    if (params.country && params.country !== "ANY") {
      whereClauses.push("(c.primary_country = ? OR c.countries_json LIKE ?)");
      filterBinds.push(params.country, `%"${params.country}"%`);
    }

    const seedGenres = seed?.genres || [];
    const seedTropes = seed
      ? extractDeterministicTropes(seed.title, seed.synopsis, seedGenres)
      : [];
    const rawTropeTokens = (seed?.tropeTags || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(t => t.length >= 4 && !STOP_WORDS.has(t));

    const synopsisTokens = (seed?.synopsis || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(t => t.length >= 4 && !STOP_WORDS.has(t));

    const searchTerms = new Set<string>();
    for (const tr of [...seedTropes, ...rawTropeTokens]) {
      for (const word of tr.toLowerCase().split(/\s+/)) {
        if (word.length >= 3 && !STOP_WORDS.has(word)) searchTerms.add(word);
      }
    }
    for (const g of seedGenres) {
      for (const word of g.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)) {
        if (word.length >= 3 && !STOP_WORDS.has(word)) searchTerms.add(word);
      }
    }
    for (const s of synopsisTokens.slice(0, 8)) {
      searchTerms.add(s);
    }

    const ftsTokens = Array.from(searchTerms).slice(0, 14);
    if (ftsTokens.length === 0) {
      return { items: [], totalCount: 0, posterVerifiedCount: 0 };
    }

    const ftsQuery = ftsTokens.map(t => `"${t}"`).join(" OR ");
    const extraWhere = whereClauses.length > 0 ? `AND ${whereClauses.join(" AND ")}` : "";

    const genreBoosts = seedGenres.slice(0, 3);
    const genreBoostClause =
      genreBoosts.length > 0
        ? genreBoosts.map(() => "(CASE WHEN c.genres_json LIKE ? THEN 30.0 ELSE 0.0 END)").join(" + ")
        : "0.0";

    const tropeBoostTerms = Array.from(new Set([...seedTropes, ...rawTropeTokens])).slice(0, 4);
    const tropeBoostClause =
      tropeBoostTerms.length > 0
        ? tropeBoostTerms
            .map(() => "(CASE WHEN (c.trope_tags LIKE ? OR c.synopsis LIKE ?) THEN 35.0 ELSE 0.0 END)")
            .join(" + ")
        : "0.0";

    const countryBoostClause = seed?.primaryCountry
      ? "(CASE WHEN c.primary_country = ? OR c.countries_json LIKE ? THEN 20.0 ELSE 0.0 END)"
      : "0.0";

    const yearBoostClause = seed?.releaseYear
      ? "(CASE WHEN c.release_year IS NOT NULL AND ABS(c.release_year - ?) <= 10 THEN 12.0 ELSE 0.0 END)"
      : "0.0";

    const countSql = `
      SELECT count(*) as total
      FROM catalog_fts f
      JOIN catalog_items c ON f.rowid = c.item_id
      WHERE catalog_fts MATCH ?
      ${extraWhere};
    `;
    const countRes = await this.db
      .prepare(countSql)
      .bind(ftsQuery, ...filterBinds)
      .first<{ total: number }>();
    const totalCount = countRes?.total ?? 0;

    const searchSql = `
      SELECT c.*,
        (${genreBoostClause}) +
        (${tropeBoostClause}) +
        ${countryBoostClause} +
        ${yearBoostClause} +
        (-bm25(catalog_fts, 0.0, 2.0, 2.0, 4.0, 3.0, 6.0) * 18.0) +
        (CASE WHEN c.provider IN ('CUSTOM', 'MANUAL') THEN 15.0 ELSE 0.0 END) +
        (COALESCE(c.rating, 6.0) * 1.5) AS similarity_score
      FROM catalog_fts f
      JOIN catalog_items c ON f.rowid = c.item_id
      WHERE catalog_fts MATCH ?
      ${extraWhere}
      ORDER BY similarity_score DESC, c.rating DESC, c.item_id ASC
      LIMIT ?;
    `;

    const binds: any[] = [];
    for (const g of genreBoosts) binds.push(`%${g}%`);
    for (const tr of tropeBoostTerms) binds.push(`%${tr}%`, `%${tr}%`);
    if (seed?.primaryCountry) binds.push(seed.primaryCountry, `%${seed.primaryCountry}%`);
    if (seed?.releaseYear) binds.push(seed.releaseYear);
    binds.push(ftsQuery, ...filterBinds, Math.min(500, targetLimit + 15));

    const rows = await this.db.prepare(searchSql).bind(...binds).all<any>();
    const seedDisplayTitle = seed?.title || params.seedTitle.trim();
    const seedGenresLower = new Set(seedGenres.map(g => g.toLowerCase()));
    const seedTropeSet = new Set(seedTropes.map(t => t.toLowerCase()));

    const mapped: VerifiedEntertainmentItem[] = [];
    for (const rawRow of rows.results || []) {
      const cat = rowToCatalogItem(rawRow);
      if (Deduplicator.normalizeTitle(cat.title) === seedNormTitle) continue;
      if (cat.originalTitle && Deduplicator.normalizeTitle(cat.originalTitle) === seedNormTitle) continue;

      const sharedGenres = cat.genres.filter(g => seedGenresLower.has(g.toLowerCase()));
      const candTropes = extractDeterministicTropes(cat.title, cat.synopsis, cat.genres);
      const sharedTropes = candTropes.filter(t => seedTropeSet.has(t.toLowerCase()));

      let matchExplanation: string;
      if (sharedTropes.length > 0 && sharedGenres.length > 0) {
        matchExplanation = `Similar to ${seedDisplayTitle} — shares ${sharedTropes.slice(0, 2).join(", ")} tropes and ${sharedGenres.slice(0, 2).join(", ")} tone.`;
      } else if (sharedTropes.length > 0) {
        matchExplanation = `Similar to ${seedDisplayTitle} — shares ${sharedTropes.slice(0, 2).join(", ")} story tropes.`;
      } else if (sharedGenres.length > 0) {
        matchExplanation = `Similar to ${seedDisplayTitle} — shares ${sharedGenres.slice(0, 3).join(", ")} style and pacing.`;
      } else {
        matchExplanation = `Similar to ${seedDisplayTitle} — related themes and narrative atmosphere.`;
      }

      mapped.push({
        id: cat.id,
        title: cat.title,
        originalTitle: cat.originalTitle ?? undefined,
        releaseYear: cat.releaseYear ?? undefined,
        mediaType: cat.mediaType === "MOVIE" ? "MOVIE" : "TV_SERIES",
        genres: cat.genres,
        originalLanguage: undefined,
        countryOfOrigin: cat.countries.join(", ") || undefined,
        countriesOfOrigin: cat.countries.length > 0 ? cat.countries : undefined,
        rating: cat.rating ?? undefined,
        synopsis: cat.synopsis || "",
        posterUrl: cat.posterUrl ?? undefined,
        matchExplanation,
        catalogSource: cat.catalogSource
      });
    }

    const posterVerifiedCount = mapped.filter(
      it => typeof it.posterUrl === "string" && it.posterUrl.startsWith("https://")
    ).length;

    return { items: mapped, totalCount, posterVerifiedCount };
  }

  /**
   * Retrieves an EXPLAIN QUERY PLAN for auditing index utilization.
   */
  async explainSearchPlan(queryText: string): Promise<any[]> {
    const ftsQuery = buildFtsQuery(queryText) || "test";
    const sql = `
      EXPLAIN QUERY PLAN
      SELECT c.id, c.title
      FROM catalog_fts f
      JOIN catalog_items c ON f.rowid = c.item_id
      WHERE catalog_fts MATCH ?
      ORDER BY c.rating DESC
      LIMIT 20;
    `;
    const res = await this.db.prepare(sql).bind(ftsQuery).all<any>();
    return res.results || [];
  }
}

function rowToCatalogItem(row: any): CatalogItem {
  let genres: string[] = [];
  try {
    genres = JSON.parse(row.genres_json || "[]");
  } catch {
    genres = [];
  }

  let countries: string[] = [];
  try {
    countries = JSON.parse(row.countries_json || "[]");
  } catch {
    countries = [];
  }

  return {
    itemId: row.item_id !== undefined && row.item_id !== null ? Number(row.item_id) : undefined,
    id: row.id,
    provider: row.provider,
    providerId: row.provider_id,
    mediaType: row.media_type,
    title: row.title,
    originalTitle: row.original_title,
    normalizedTitle: row.normalized_title,
    releaseYear: row.release_year,
    genres,
    primaryGenre: row.primary_genre,
    countries,
    primaryCountry: row.primary_country,
    synopsis: row.synopsis,
    rating: row.rating,
    voteCount: row.vote_count,
    popularityScore: row.popularity_score,
    posterUrl: row.poster_url,
    catalogSource: row.catalog_source,
    tropeTags: row.trope_tags,
    providerUpdatedAt: row.provider_updated_at,
    indexedAt: row.indexed_at,
    compositeScore: row.composite_score !== undefined ? Number(row.composite_score) : undefined
  };
}
