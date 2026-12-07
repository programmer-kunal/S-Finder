import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import worker, { globalRateLimiter } from "../src/index";
import { CANDIDATE_RESPONSE_SCHEMA } from "../src/gemini";
import { executeDiscoveryPipeline } from "../src/pipeline";
import { WikidataResolver } from "../src/wikidata";
import { Env } from "../src/types";
import { createMemoryDatabase } from "./catalog/sqliteAdapter";
import { CatalogRepository } from "../src/catalog/catalogRepository";
import { CatalogItem } from "../src/catalog/types";

describe("Phase 3: Worker Optimization, Parallel Resolution, Pagination Cap & Telemetry", () => {
  beforeEach(() => {
    globalRateLimiter.reset();
  });

  it("1. Parallelizes Wikidata searchMovieEntities and batches getEntities into a single call with error isolation", async () => {
    let activeSearches = 0;
    let maxConcurrentSearches = 0;
    let searchCalls = 0;
    let getEntitiesCalls = 0;

    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("action=wbsearchentities")) {
        searchCalls++;
        activeSearches++;
        maxConcurrentSearches = Math.max(maxConcurrentSearches, activeSearches);
        await new Promise(r => setTimeout(r, 25));
        activeSearches--;

        if (url.includes("BrokenMovie")) {
          throw new Error("Simulated transient Wikidata failure");
        }
        if (url.includes("Alpha")) {
          return new Response(
            JSON.stringify({
              search: [{ id: "Q101", label: "Alpha Film", description: "2020 action film" }]
            }),
            { status: 200 }
          );
        }
        if (url.includes("Gamma")) {
          return new Response(
            JSON.stringify({
              search: [{ id: "Q103", label: "Gamma Film", description: "2021 thriller film" }]
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ search: [] }), { status: 200 });
      }

      if (url.includes("action=wbgetentities")) {
        getEntitiesCalls++;
        assert.ok(url.includes("Q101") && url.includes("Q103"), "Must batch both Q101 and Q103 in one request");
        return new Response(
          JSON.stringify({
            entities: {
              Q101: {
                id: "Q101",
                labels: { en: { value: "Alpha Film" } },
                descriptions: { en: { value: "2020 action film" } },
                claims: {
                  P31: [{ mainsnak: { datavalue: { value: { id: "Q11424" } } } }],
                  P577: [{ mainsnak: { datavalue: { value: { time: "+2020-05-01T00:00:00Z" } } } }],
                  P136: [{ mainsnak: { datavalue: { value: { id: "Q188473" } } } }]
                }
              },
              Q103: {
                id: "Q103",
                labels: { en: { value: "Gamma Film" } },
                descriptions: { en: { value: "2021 thriller film" } },
                claims: {
                  P31: [{ mainsnak: { datavalue: { value: { id: "Q11424" } } } }],
                  P577: [{ mainsnak: { datavalue: { value: { time: "+2021-08-01T00:00:00Z" } } } }],
                  P136: [{ mainsnak: { datavalue: { value: { id: "Q2484376" } } } }]
                }
              }
            }
          }),
          { status: 200 }
        );
      }

      return new Response("Not found", { status: 404 });
    };

    const resolver = new WikidataResolver("https://www.wikidata.org/w/api.php", 3000, 4, "Wikidata", mockFetch);
    const rejections: any[] = [];
    const results = await resolver.resolveCandidates(
      [
        { canonicalTitle: "Alpha Film", expectedMediaType: "MOVIE", matchReason: "Action film", approximateYear: 2020 },
        { canonicalTitle: "BrokenMovie", expectedMediaType: "MOVIE", matchReason: "Fails search", approximateYear: 2020 },
        { canonicalTitle: "Gamma Film", expectedMediaType: "MOVIE", matchReason: "Thriller film", approximateYear: 2021 }
      ],
      r => rejections.push(r)
    );

    assert.strictEqual(searchCalls, 3);
    assert.strictEqual(maxConcurrentSearches, 3, "Expected all 3 candidate searches to run concurrently");
    assert.strictEqual(getEntitiesCalls, 1, "Expected a single batched wbgetentities call");
    assert.strictEqual(results.length, 2);
    assert.strictEqual(results[0].title, "Alpha Film");
    assert.strictEqual(results[1].title, "Gamma Film");
    assert.ok(rejections.some(r => r.candidateTitle === "BrokenMovie" && r.reason === "LOOKUP_ERROR"));
  });

  it("2. Parallelizes top 3 Wikipedia resolution calls concurrently in pipeline", async () => {
    let activeWikiCalls = 0;
    let maxConcurrentWikiCalls = 0;

    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify([
                        { canonicalTitle: "WikiOne", expectedMediaType: "MOVIE", matchReason: "Action heist mystery" },
                        { canonicalTitle: "WikiTwo", expectedMediaType: "MOVIE", matchReason: "Action heist mystery" },
                        { canonicalTitle: "WikiThree", expectedMediaType: "MOVIE", matchReason: "Action heist mystery" }
                      ])
                    }
                  ]
                }
              }
            ]
          }),
          { status: 200 }
        );
      }

      if (url.includes("en.wikipedia.org/api/rest_v1/page/summary/")) {
        activeWikiCalls++;
        maxConcurrentWikiCalls = Math.max(maxConcurrentWikiCalls, activeWikiCalls);
        await new Promise(r => setTimeout(r, 25));
        activeWikiCalls--;

        if (url.includes("WikiTwo")) {
          return new Response("Server Error", { status: 500 });
        }
        const title = url.includes("WikiOne") ? "WikiOne" : "WikiThree";
        return new Response(
          JSON.stringify({
            type: "standard",
            title,
            pageid: title === "WikiOne" ? 111 : 333,
            description: "2022 action thriller film",
            extract: `${title} is a 2022 action heist mystery film.`,
            thumbnail: { source: `https://example.com/${title}.jpg`, width: 300, height: 450 }
          }),
          { status: 200 }
        );
      }

      if (url.includes("wikidata.org")) {
        return new Response(JSON.stringify({ search: [] }), { status: 200 });
      }
      if (url.includes("en.wikipedia.org/w/api.php")) {
        return new Response(JSON.stringify({ query: { search: [] } }), { status: 200 });
      }
      return new Response("Not found", { status: 404 });
    };

    const res = await executeDiscoveryPipeline(
      { query: "Action heist mystery", contentType: "MOVIE" },
      { GEMINI_API_KEY: "mock-key", PRIMARY_MODEL: "gemini-3.1-flash-lite" },
      mockFetch
    );

    assert.strictEqual(res.mode, "AI_ENHANCED");
    assert.ok(maxConcurrentWikiCalls >= 2, `Expected concurrent Wikipedia calls, got ${maxConcurrentWikiCalls}`);
    assert.ok(res.items.some(i => i.title === "WikiOne"));
    assert.ok(res.items.some(i => i.title === "WikiThree"));
  });

  it("3. Returns direct title hits from D1 fast-path with zero external API calls and enforces 500-item pagination cap", async () => {
    const db = createMemoryDatabase();
    for (const f of [
      "0001_catalog_schema.sql",
      "0002_fts_rowid_sync.sql",
      "0003_explicit_integer_primary_key.sql"
    ]) {
      db.rawDb.exec(fs.readFileSync(path.resolve(__dirname, "../migrations", f), "utf8"));
    }

    const repo = new CatalogRepository(db);
    const items: CatalogItem[] = [
      {
        id: "custom-kgf-1",
        provider: "CUSTOM",
        providerId: "kgf-1",
        mediaType: "MOVIE",
        title: "KGF: Chapter 1",
        originalTitle: null,
        normalizedTitle: "kgf chapter 1",
        releaseYear: 2018,
        genres: ["Action", "Crime", "Drama"],
        primaryGenre: "Action",
        countries: ["India"],
        primaryCountry: "India",
        synopsis: "Rocky rises from poverty to rule the Kolar Gold Fields gangster empire.",
        rating: 8.2,
        voteCount: 1000,
        popularityScore: 95,
        posterUrl: "https://example.com/kgf1.jpg",
        catalogSource: "S Finder Curated Collection",
        tropeTags: "gangster action revenge",
        providerUpdatedAt: null,
        indexedAt: Date.now()
      }
    ];

    // Insert 520 series items matching "DeepSpace" to test page 25 & page 26 boundaries
    for (let i = 1; i <= 520; i++) {
      items.push({
        id: `tvmaze-ds-${i}`,
        provider: "TVMAZE",
        providerId: `ds-${i}`,
        mediaType: "SERIES",
        title: `DeepSpace Chronicle ${i}`,
        originalTitle: null,
        normalizedTitle: `deepspace chronicle ${i}`,
        releaseYear: 2020,
        genres: ["Science-Fiction"],
        primaryGenre: "Science-Fiction",
        countries: ["United States"],
        primaryCountry: "United States",
        synopsis: `Sci-fi DeepSpace mission episode set #${i}.`,
        rating: 7.5,
        voteCount: 50,
        popularityScore: 50,
        posterUrl: `https://example.com/ds-${i}.jpg`,
        catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
        tropeTags: "space exploration",
        providerUpdatedAt: null,
        indexedAt: Date.now()
      });
    }
    await repo.insertBatch(items);

    let externalCalls = 0;
    const spyFetch: typeof fetch = async () => {
      externalCalls++;
      throw new Error("Should not hit external network on D1 fast-path or >500 pagination cap");
    };

    const env: Env = { DB: db, GEMINI_API_KEY: "should-not-be-called" };

    // Direct title query ("KGF") must return via D1 fast-path without external calls
    const kgfRes = await executeDiscoveryPipeline(
      { query: "KGF", contentType: "ALL", page: 1, limit: 10 },
      env,
      spyFetch
    );
    assert.strictEqual(externalCalls, 0);
    assert.strictEqual(kgfRes.items[0].title, "KGF: Chapter 1");
    assert.strictEqual(kgfRes.hasMore, false);

    // Page 25 at limit 20 -> indices 480..499 (20 items), hasMore must be false because cap is 500
    const p25 = await executeDiscoveryPipeline(
      { query: "DeepSpace", contentType: "SERIES", page: 25, limit: 20 },
      env,
      spyFetch
    );
    assert.strictEqual(p25.items.length, 20);
    assert.strictEqual(p25.hasMore, false, "Page 25 reaches index 500 cap so hasMore must be false");

    // Page 26 at limit 20 -> index 500+, must return empty items and hasMore: false with 0 external calls
    const p26 = await executeDiscoveryPipeline(
      { query: "DeepSpace", contentType: "SERIES", page: 26, limit: 20 },
      env,
      spyFetch
    );
    assert.strictEqual(externalCalls, 0);
    assert.strictEqual(p26.resolvedCount, 0);
    assert.strictEqual(p26.items.length, 0);
    assert.strictEqual(p26.hasMore, false, "Page > 25 (index > 500) must return hasMore: false");
  });

  it("4. Includes searchKeywords in CANDIDATE_RESPONSE_SCHEMA", () => {
    const props = (CANDIDATE_RESPONSE_SCHEMA as any).items.properties;
    assert.ok(props.searchKeywords, "searchKeywords property must exist in CANDIDATE_RESPONSE_SCHEMA");
    assert.strictEqual(props.searchKeywords.type, "ARRAY");
    assert.strictEqual(props.searchKeywords.items.type, "STRING");
  });

  it("5. Reports accurate telemetry on /health and /privacy while preserving Android JSON contract and v5by cache", async () => {
    const env: Env = {};

    const healthRes = await worker.fetch(new Request("https://api.sfinder.internal/health"), env);
    assert.strictEqual(healthRes.status, 200);
    const health = await healthRes.json() as any;
    assert.strictEqual(health.status, "healthy");
    assert.strictEqual(health.configuredModel, "gemini-3.1-flash-lite");
    assert.strictEqual(health.catalog, "D1-FTS5-TVmaze-Wikidata-Wikipedia");

    const privacyRes = await worker.fetch(new Request("https://api.sfinder.internal/api/v1/privacy"), env);
    assert.strictEqual(privacyRes.status, 200);
    const privacy = await privacyRes.json() as any;
    assert.strictEqual(privacy.service, "S Finder Discovery Service");
    assert.strictEqual(privacy.aiProvider, "Google Gemini API");
    assert.ok(typeof privacy.dataProcessingNotice === "string" && privacy.dataProcessingNotice.includes("Google Gemini"));
    assert.strictEqual(privacy.catalogSource, "D1-FTS5-TVmaze-Wikidata-Wikipedia");
    assert.ok(typeof privacy.catalogAttribution === "string" && privacy.catalogAttribution.includes("TVmaze") && privacy.catalogAttribution.includes("Wikidata") && privacy.catalogAttribution.includes("Wikipedia"));

    const cachedUrls: string[] = [];
    (globalThis as any).caches = {
      default: {
        match: async (req: Request) => {
          cachedUrls.push(req.url);
          return null;
        },
        put: async () => {}
      }
    };
    await worker.fetch(
      new Request("https://api.sfinder.internal/api/v1/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "Inception", page: 1, limit: 10 })
      }),
      env
    );
    delete (globalThis as any).caches;

    assert.strictEqual(cachedUrls.length, 1);
    assert.ok(decodeURIComponent(cachedUrls[0]).startsWith("https://cache.sfinder.internal/discover?k=v5cc:"));
  });
});
