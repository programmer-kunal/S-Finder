import { before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import worker, { globalRateLimiter } from "../src/index";
import { CatalogRepository } from "../src/catalog/catalogRepository";
import { CatalogItem } from "../src/catalog/types";
import { executeDiscoveryPipeline } from "../src/pipeline";
import { detectSimilarityQuery, executeSimilarityPipeline } from "../src/similar";
import { Env, SimilarResponse } from "../src/types";
import { createMemoryDatabase, NodeSqliteAdapter } from "./catalog/sqliteAdapter";

function buildExtraActionCrimeFixtures(): CatalogItem[] {
  const now = Date.now();
  return [
    {
      id: "wikidata-Q995130",
      provider: "WIKIDATA",
      providerId: "Q995130",
      mediaType: "MOVIE",
      title: "John Wick",
      normalizedTitle: "john wick",
      releaseYear: 2014,
      genres: ["Action", "Thriller", "Crime"],
      primaryGenre: "Action",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis:
        "An ex-hitman comes out of retirement to track down the gangsters who killed his dog and stole everything from him.",
      rating: 7.4,
      popularityScore: 95,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/9/98/John_Wick_TeaserPoster.jpg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "revenge, assassin, underworld, lone wolf",
      indexedAt: now
    },
    {
      id: "wikidata-Q65065620",
      provider: "WIKIDATA",
      providerId: "Q65065620",
      mediaType: "MOVIE",
      title: "Nobody",
      normalizedTitle: "nobody",
      releaseYear: 2021,
      genres: ["Action", "Thriller", "Crime"],
      primaryGenre: "Action",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis:
        "A docile family man reveals his violent past as a retired assassin when armed thieves break into his home.",
      rating: 7.4,
      popularityScore: 89,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/c/c7/Nobody_2021_Film_Poster.jpeg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "revenge, assassin, underworld, lone wolf",
      indexedAt: now
    },
    {
      id: "wikidata-Q15278042",
      provider: "WIKIDATA",
      providerId: "Q15278042",
      mediaType: "MOVIE",
      title: "The Equalizer",
      normalizedTitle: "the equalizer",
      releaseYear: 2014,
      genres: ["Action", "Crime", "Thriller"],
      primaryGenre: "Action",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis:
        "A retired black-ops operative comes out of hiding to rescue a young woman from brutal Russian mobsters.",
      rating: 7.2,
      popularityScore: 87,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/1/12/The_Equalizer_poster.jpg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "revenge, assassin, lone wolf",
      indexedAt: now
    },
    {
      id: "wikidata-Q104120155",
      provider: "WIKIDATA",
      providerId: "Q104120155",
      mediaType: "MOVIE",
      title: "Bullet Train",
      normalizedTitle: "bullet train",
      releaseYear: 2022,
      genres: ["Action", "Thriller", "Comedy"],
      primaryGenre: "Action",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis:
        "Trained assassins aboard a high-speed train realize their missions are intertwined with crime syndicates.",
      rating: 7.3,
      popularityScore: 88,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/1/13/Bullet_Train_poster.jpg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "assassin, underworld",
      indexedAt: now
    },
    {
      id: "wikidata-Q105883329",
      provider: "WIKIDATA",
      providerId: "Q105883329",
      mediaType: "MOVIE",
      title: "Atomic Blonde",
      normalizedTitle: "atomic blonde",
      releaseYear: 2017,
      genres: ["Action", "Thriller"],
      primaryGenre: "Action",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis:
        "An undercover MI6 agent is sent to Berlin during the Cold War to recover a stolen list from double agents and assassins.",
      rating: 6.7,
      popularityScore: 82,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/b/b5/Atomic_Blonde_poster.jpg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "assassin, lone wolf, conspiracy",
      indexedAt: now
    },
    {
      id: "wikidata-Q20001129",
      provider: "WIKIDATA",
      providerId: "Q20001129",
      mediaType: "MOVIE",
      title: "Extraction",
      normalizedTitle: "extraction",
      releaseYear: 2020,
      genres: ["Action", "Thriller"],
      primaryGenre: "Action",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis:
        "A fearless black-market mercenary embarks on a deadly extraction mission to rescue a crime lord's kidnapped son.",
      rating: 6.8,
      popularityScore: 84,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/8/89/Extraction_2020_poster.jpeg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "assassin, lone wolf, underworld",
      indexedAt: now
    }
  ];
}

describe("S Like Similarity Discovery Engine (v1.2)", () => {
  let db: NodeSqliteAdapter;
  let env: Env;

  before(async () => {
    db = await createMemoryDatabase();
    const m0001 = fs.readFileSync(path.resolve(__dirname, "../migrations/0001_catalog_schema.sql"), "utf8");
    const m0002 = fs.readFileSync(path.resolve(__dirname, "../migrations/0002_fts_rowid_sync.sql"), "utf8");
    const m0003 = fs.readFileSync(path.resolve(__dirname, "../migrations/0003_explicit_integer_primary_key.sql"), "utf8");
    const seedSql = fs.readFileSync(path.resolve(__dirname, "../scripts/seed_custom_catalog.sql"), "utf8");

    db.rawDb.exec(m0001);
    db.rawDb.exec(m0002);
    db.rawDb.exec(m0003);
    db.rawDb.exec(seedSql);

    const repo = new CatalogRepository(db);
    await repo.insertBatch(buildExtraActionCrimeFixtures());
    env = { DB: db };
  });

  beforeEach(() => {
    globalRateLimiter.reset();
  });

  it("1. Resolves similarity via seedTitle & seedId, returns seed header, and strictly excludes the seed itself", async () => {
    const byTitle = await executeSimilarityPipeline(
      { seedTitle: "John Wick", contentType: "MOVIE", limit: 10 },
      env
    );

    assert.strictEqual(byTitle.mode, "CATALOG_SEARCH");
    assert.ok(byTitle.seed, "Expected seed summary to be returned");
    assert.strictEqual(byTitle.seed?.title, "John Wick");
    assert.strictEqual(byTitle.seed?.id, "wikidata-Q995130");
    assert.ok(byTitle.items.length >= 4, `Expected >= 4 D1 similar items, got ${byTitle.items.length}`);
    assert.ok(
      byTitle.items.every(
        item => item.id !== "wikidata-Q995130" && item.title.toLowerCase() !== "john wick"
      ),
      "Seed item John Wick must never appear in results"
    );
    assert.ok(
      byTitle.items.some(item => item.title === "Nobody" || item.title === "The Equalizer"),
      "Expected action/assassin D1 matches like Nobody or The Equalizer"
    );

    const byId = await executeSimilarityPipeline(
      { seedId: "custom-kgf-chapter-1", contentType: "ALL", limit: 10 },
      env
    );

    assert.strictEqual(byId.mode, "CATALOG_SEARCH");
    assert.ok(byId.seed, "Expected KGF seed header via seedId");
    assert.strictEqual(byId.seed?.id, "custom-kgf-chapter-1");
    assert.ok(byId.items.length >= 1, "Expected similar Indian action/crime titles for KGF");
    assert.ok(
      byId.items.every(
        item => item.id !== "custom-kgf-chapter-1" && !item.title.toLowerCase().includes("kgf: chapter 1")
      ),
      "Seed KGF: Chapter 1 must be strictly excluded"
    );
  });

  it("2. Falls back cleanly to D1 CATALOG_SEARCH when Gemini fails or times out", async () => {
    const envWithFailingGemini: Env = {
      DB: db,
      GEMINI_API_KEY: "test-key",
      RETRY_DELAY_MS: "0"
    };

    const failingFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ error: { code: 500, message: "Upstream failure" } }), {
        status: 500
      });

    const res = await executeSimilarityPipeline(
      { seedTitle: "John Wick", contentType: "MOVIE", limit: 10 },
      envWithFailingGemini,
      failingFetch
    );

    assert.strictEqual(res.mode, "CATALOG_SEARCH");
    assert.strictEqual(res.fallbackUsed, true);
    assert.ok(res.items.length >= 4, "Should serve poster-verified D1 similar cushion on Gemini failure");
    assert.ok(res.items.every(item => item.title.toLowerCase() !== "john wick"));
  });

  it("3. Executes adaptive AI_ENHANCED similarity pipeline, strips seed echo from Gemini, and resolves live matches", async () => {
    let observedTimeoutAborted = false;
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
                        {
                          canonicalTitle: "John Wick",
                          expectedMediaType: "MOVIE",
                          matchReason: "Should be stripped by seed self-exclusion."
                        },
                        {
                          canonicalTitle: "John Wick: Chapter 2",
                          expectedMediaType: "MOVIE",
                          matchReason: "Continues the stylized assassin underworld story DNA."
                        }
                      ])
                    }
                  ]
                },
                finishReason: "STOP"
              }
            ]
          }),
          { status: 200 }
        );
      }

      if (url.includes("wikipedia.org")) {
        return new Response(JSON.stringify({ query: { search: [] } }), { status: 200 });
      }

      if (url.includes("action=wbsearchentities")) {
        if (url.includes("Chapter")) {
          return new Response(
            JSON.stringify({
              search: [{ id: "Q19672813", label: "John Wick: Chapter 2", description: "2017 action film" }]
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ search: [] }), { status: 200 });
      }

      if (url.includes("action=wbgetentities")) {
        return new Response(
          JSON.stringify({
            entities: {
              Q19672813: {
                id: "Q19672813",
                labels: { en: { value: "John Wick: Chapter 2" } },
                descriptions: { en: { value: "2017 American neo-noir action thriller film" } },
                claims: {
                  P31: [{ mainsnak: { datavalue: { value: { id: "Q11424" } } } }],
                  P577: [{ mainsnak: { datavalue: { value: { time: "+2017-02-10T00:00:00Z" } } } }],
                  P18: [{ mainsnak: { datavalue: { value: "John_Wick_Chapter_2.jpg" } } }]
                }
              }
            }
          }),
          { status: 200 }
        );
      }

      observedTimeoutAborted = true;
      return new Response(JSON.stringify({ query: { search: [] } }), { status: 200 });
    };

    const envWithGemini: Env = {
      DB: db,
      GEMINI_API_KEY: "fake-gemini-key",
      RETRY_DELAY_MS: "0"
    };

    const res = await executeSimilarityPipeline(
      { seedTitle: "John Wick", contentType: "MOVIE", limit: 10 },
      envWithGemini,
      mockFetch
    );

    assert.strictEqual(observedTimeoutAborted, false);
    assert.strictEqual(res.mode, "AI_ENHANCED");
    assert.strictEqual(res.fallbackUsed, false);
    assert.ok(res.items.some(it => it.title === "John Wick: Chapter 2"));
    assert.ok(
      res.items.every(it => it.title.toLowerCase() !== "john wick"),
      "Seed title returned by Gemini must be strictly excluded"
    );
  });

  it("4. detectSimilarityQuery handles English, Hinglish & Hindi patterns while blocking narrative false triggers", () => {
    const positiveCases = [
      { q: "movie like john wick", seed: "john wick", media: "MOVIE" },
      { q: "movies like The Dark Knight", seed: "The Dark Knight", media: "MOVIE" },
      { q: "shows similar to dark", seed: "dark", media: "SERIES" },
      { q: "anime like death note", seed: "death note", media: "SERIES" },
      { q: "something like Inception?", seed: "Inception", media: undefined },
      { q: "KGF jaisi movie", seed: "KGF", media: "MOVIE" },
      { q: "Mirzapur jaisi series", seed: "Mirzapur", media: "SERIES" },
      { q: "Dark ke jaise show chahiye", seed: "Dark", media: "SERIES" },
      { q: "John Wick ki tarah movie", seed: "John Wick", media: "MOVIE" },
      { q: "KGF जैसी मूवी", seed: "KGF", media: "MOVIE" },
      { q: "Mirzapur जैसी सीरीज बताओ", seed: "Mirzapur", media: "SERIES" }
    ];

    for (const tc of positiveCases) {
      const detected = detectSimilarityQuery(tc.q);
      assert.ok(detected, `Expected positive similarity match for "${tc.q}"`);
      assert.strictEqual(detected.seedTitle, tc.seed);
      assert.strictEqual(detected.inferredMediaType, tc.media);
    }

    const negativeCases = [
      "a movie where a man likes a girl",
      "like father like son",
      "I like horror movies",
      "Dark",
      "thriller",
      "movies like thriller",
      "a movie where a thief enters dreams to plant an idea"
    ];

    for (const nq of negativeCases) {
      const detected = detectSimilarityQuery(nq);
      assert.strictEqual(detected, null, `Expected null (non-similarity) for "${nq}"`);
    }
  });

  it("5. Routes similarity phrases automatically inside POST /api/v1/discover", async () => {
    const discoverRes = await executeDiscoveryPipeline(
      { query: "movies like John Wick", contentType: "ALL", limit: 10 },
      env
    );

    assert.strictEqual(discoverRes.query, "movies like John Wick");
    assert.strictEqual((discoverRes as SimilarResponse).seed?.title, "John Wick");
    assert.ok(discoverRes.items.length >= 4);
    assert.ok(discoverRes.items.every(it => it.title.toLowerCase() !== "john wick"));

    const hinglishRes = await executeDiscoveryPipeline(
      { query: "KGF jaisi movie", contentType: "ALL", limit: 10 },
      env
    );
    assert.strictEqual(hinglishRes.query, "KGF jaisi movie");
    assert.ok(hinglishRes.items.length >= 1);
    assert.ok(
      hinglishRes.items.every(
        it => it.title.toLowerCase() !== "kgf" && !it.title.toLowerCase().includes("kgf: chapter 1")
      )
    );
  });

  it("6. Returns HTTP 400 validation error when POST /api/v1/similar misses seedId and seedTitle", async () => {
    const res = await worker.fetch(
      new Request("https://api.sfinder.internal/api/v1/similar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: "MOVIE", limit: 5 })
      }),
      env
    );

    assert.strictEqual(res.status, 400);
    const json = (await res.json()) as SimilarResponse;
    assert.strictEqual(json.mode, "ERROR");
    assert.ok(json.error?.includes("seedId or seedTitle"));
  });

  it("7. Uses distinct v5cc:similar: cache namespace on POST /api/v1/similar without colliding with /discover", async () => {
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

    const similarHttpRes = await worker.fetch(
      new Request("https://api.sfinder.internal/api/v1/similar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seedTitle: "John Wick", contentType: "MOVIE", page: 1, limit: 5 })
      }),
      env
    );

    const discoverHttpRes = await worker.fetch(
      new Request("https://api.sfinder.internal/api/v1/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "John Wick", contentType: "MOVIE", page: 1, limit: 5 })
      }),
      env
    );

    delete (globalThis as any).caches;

    assert.strictEqual(similarHttpRes.status, 200);
    assert.strictEqual(discoverHttpRes.status, 200);
    assert.strictEqual(cachedUrls.length, 2);
    assert.ok(
      decodeURIComponent(cachedUrls[0]).startsWith("https://cache.sfinder.internal/similar?k=v5cc:similar:"),
      `Unexpected /similar cache URL: ${cachedUrls[0]}`
    );
    assert.ok(
      decodeURIComponent(cachedUrls[1]).startsWith("https://cache.sfinder.internal/discover?k=v5cc:"),
      `Unexpected /discover cache URL: ${cachedUrls[1]}`
    );
  });

  it("8. Does not return false character-word FTS matches when unindexed seed is absent everywhere", async () => {
    const emptyFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ query: { search: [] } }), { status: 200 });

    const res = await executeSimilarityPipeline(
      { seedTitle: "Unindexed Revenge Thriller", contentType: "MOVIE", limit: 5 },
      env,
      emptyFetch
    );
    assert.strictEqual(res.seed, undefined);
    assert.strictEqual(res.items.length, 0);
    assert.strictEqual(res.mode, "EMPTY");
  });

  it("9. Resolves synthetic seed tropes from Wikipedia when unindexed seed hits Gemini 503", async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response(
          JSON.stringify({ error: { code: 503, status: "UNAVAILABLE", message: "Busy" } }),
          { status: 503 }
        );
      }
      if (url.includes("action=query") && url.includes("list=search")) {
        return new Response(
          JSON.stringify({
            query: {
              search: [{ pageid: 1, title: "Taken (film)" }]
            }
          }),
          { status: 200 }
        );
      }
      if (url.includes("rest_v1/page/summary")) {
        return new Response(
          JSON.stringify({
            type: "standard",
            title: "Taken (film)",
            description: "2008 action thriller film",
            extract:
              "A retired CIA operative sets out across Paris to track down human traffickers and an assassin underworld in an action thriller.",
            thumbnail: { source: "https://upload.wikimedia.org/wikipedia/en/e/ed/Taken_film_poster.jpg" }
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ query: { search: [] } }), { status: 200 });
    };

    const res = await executeSimilarityPipeline(
      { seedTitle: "Taken", contentType: "MOVIE", limit: 5 },
      { DB: db, GEMINI_API_KEY: "test-key", RETRY_DELAY_MS: "0" },
      mockFetch
    );

    assert.strictEqual(res.mode, "CATALOG_SEARCH");
    assert.strictEqual(res.fallbackUsed, true);
    assert.ok(res.seed, "Expected Wikipedia synthetic seed header");
    assert.ok(res.items.length >= 3, "Expected Action/Assassin D1 similar movies via Wikipedia fallback");
    assert.ok(res.items.every(it => it.title.toLowerCase() !== "taken"));
  });
});
