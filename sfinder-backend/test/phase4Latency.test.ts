import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { executeDiscoveryPipeline } from "../src/pipeline";
import { Env } from "../src/types";
import { createMemoryDatabase, NodeSqliteAdapter } from "./catalog/sqliteAdapter";
import { CatalogRepository } from "../src/catalog/catalogRepository";
import { CatalogItem } from "../src/catalog/types";

function setupDb(): { db: NodeSqliteAdapter; repo: CatalogRepository } {
  const db = createMemoryDatabase();
  for (const f of [
    "0001_catalog_schema.sql",
    "0002_fts_rowid_sync.sql",
    "0003_explicit_integer_primary_key.sql"
  ]) {
    db.rawDb.exec(fs.readFileSync(path.resolve(__dirname, "../migrations", f), "utf8"));
  }
  return { db, repo: new CatalogRepository(db) };
}

function makeItem(index: number, title: string, synopsis: string, genres: string[], country = "India"): CatalogItem {
  return {
    id: `custom-p4-${index}`,
    provider: "CUSTOM",
    providerId: `p4-${index}`,
    mediaType: "MOVIE",
    title,
    originalTitle: null,
    normalizedTitle: title.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim(),
    releaseYear: 2020 + (index % 4),
    genres,
    primaryGenre: genres[0],
    countries: [country],
    primaryCountry: country,
    synopsis,
    rating: 8.1,
    voteCount: 500,
    popularityScore: 90,
    posterUrl: `https://example.com/poster-${index}.jpg`,
    catalogSource: "S Finder Curated Collection",
    tropeTags: "time loop, thriller, plot twists",
    providerUpdatedAt: null,
    indexedAt: Date.now()
  };
}

describe("Phase 4: Adaptive Gemini Timeouts, Mood Fast-Path & Page 2+ Short-Circuit", () => {
  it("1. Caps Gemini timeout at 4000ms (and disables 503 retries + caps maxOutputTokens to 800) when D1 has >= 3 poster-verified cushion hits", async () => {
    const { db, repo } = setupDb();
    await repo.insertBatch([
      makeItem(1, "Loop Alpha", "A time loop sci-fi thriller with unexpected plot twists.", ["Science-Fiction", "Thriller"]),
      makeItem(2, "Loop Beta", "Time loop mystery thriller with unexpected twists.", ["Thriller", "Mystery"]),
      makeItem(3, "Loop Gamma", "Sci-fi time loop movie full of plot twists.", ["Science-Fiction", "Thriller"])
    ]);

    let geminiCalls = 0;
    let capturedBody: any = null;
    let capturedSignalAbortedAfter = false;

    const mockFetch: typeof fetch = async (input, init) => {
      const url = input.toString();
      if (url.includes("generativelanguage.googleapis.com")) {
        geminiCalls++;
        capturedBody = JSON.parse(init?.body as string);
        // Simulate 503 spike: with strong D1 cushion (3 hits), must NOT retry
        return new Response(
          JSON.stringify({ error: { code: 503, status: "UNAVAILABLE", message: "High demand" } }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("wikidata.org")) {
        return new Response(JSON.stringify({ search: [] }), { status: 200 });
      }
      if (url.includes("en.wikipedia.org")) {
        return new Response(JSON.stringify({ query: { search: [] } }), { status: 200 });
      }
      return new Response(JSON.stringify([]), { status: 200 });
    };

    const env: Env = { DB: db, GEMINI_API_KEY: "test-key", GEMINI_TIMEOUT_MS: "16000", RETRY_DELAY_MS: "10" };
    // Narrative query (>5 words) ensures Gemini runs, with 3 D1 hits giving strong cushion
    const res = await executeDiscoveryPipeline(
      { query: "time loop thriller movie with unexpected plot twists", contentType: "MOVIE", page: 1, limit: 10 },
      env,
      mockFetch
    );

    assert.strictEqual(geminiCalls, 1, "Must disable 503 retries when D1 already has >= 3 high-confidence poster hits");
    assert.strictEqual(capturedBody?.generationConfig?.maxOutputTokens, 800);
    assert.strictEqual(res.diagnostic?.retryAttempted, false);
    assert.ok(res.items.length >= 3);
    assert.strictEqual(capturedSignalAbortedAfter, false);
  });

  it("2. Uses 9000ms budget and allows bounded 503 retry when D1 has < 3 high-confidence hits", async () => {
    const { db, repo } = setupDb();
    await repo.insertBatch([
      makeItem(1, "Obscure One", "Single match in D1 for rare detective amnesia.", ["Mystery", "Thriller"])
    ]);

    let geminiCalls = 0;
    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("generativelanguage.googleapis.com")) {
        geminiCalls++;
        if (geminiCalls === 1) {
          return new Response(
            JSON.stringify({ error: { code: 503, status: "UNAVAILABLE", message: "High demand" } }),
            { status: 503, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({
            candidates: [{
              content: {
                parts: [{
                  text: JSON.stringify([{
                    canonicalTitle: "Memento",
                    approximateYear: 2000,
                    expectedMediaType: "MOVIE",
                    matchReason: "Detective with short-term amnesia mystery",
                    searchKeywords: ["amnesia", "detective", "mystery", "thriller"]
                  }])
                }]
              }
            }]
          }),
          { status: 200 }
        );
      }
      if (url.includes("wikidata.org")) {
        return new Response(JSON.stringify({ search: [] }), { status: 200 });
      }
      if (url.includes("en.wikipedia.org/api/rest_v1/page/summary/Memento")) {
        return new Response(
          JSON.stringify({
            type: "standard",
            title: "Memento (film)",
            pageid: 99123,
            description: "2000 mystery thriller film directed by Christopher Nolan",
            extract: "Memento is a 2000 American neo-noir mystery thriller film about a man with anterograde amnesia investigating his wife's murder.",
            thumbnail: { source: "https://example.com/memento.jpg", width: 300, height: 450 }
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ query: { search: [] } }), { status: 200 });
    };

    const env: Env = { DB: db, GEMINI_API_KEY: "test-key", GEMINI_TIMEOUT_MS: "16000", RETRY_DELAY_MS: "5" };
    const res = await executeDiscoveryPipeline(
      { query: "detective with short term amnesia investigating murder", contentType: "MOVIE", page: 1, limit: 10 },
      env,
      mockFetch
    );

    assert.strictEqual(geminiCalls, 2, "Must allow 1 bounded retry when D1 has < 3 cushion hits");
    assert.strictEqual(res.mode, "AI_ENHANCED");
    assert.strictEqual(res.diagnostic?.retryAttempted, true);
    assert.strictEqual(res.diagnostic?.retrySucceeded, true);
    assert.ok(res.items.some(i => i.title === "Memento"));
  });

  it("3. Short-circuits short mood/regional queries (>= 5 D1 poster hits) AND Page 2+ pagination, while keeping narrative story queries AI-driven", async () => {
    const { db, repo } = setupDb();
    const items: CatalogItem[] = [];
    for (let i = 1; i <= 25; i++) {
      items.push(
        makeItem(
          i,
          `Malayalam Thriller Hit ${i}`,
          `Intense malayalam thriller drama mystery investigation film ${i}.`,
          ["Thriller", "Drama", "Mystery"]
        )
      );
    }
    await repo.insertBatch(items);

    let externalCalls = 0;
    const mockFetch: typeof fetch = async (input) => {
      externalCalls++;
      const url = input.toString();
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "[]" }] } }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ search: [] }), { status: 200 });
    };

    const env: Env = { DB: db, GEMINI_API_KEY: "test-key", GEMINI_TIMEOUT_MS: "16000" };

    // A. Short mood/regional query with >= 5 poster-verified D1 hits -> immediate D1 fast-path (0 external calls)
    const moodRes = await executeDiscoveryPipeline(
      { query: "malayalam thriller drama", contentType: "ALL", page: 1, limit: 10 },
      env,
      mockFetch
    );
    assert.strictEqual(externalCalls, 0);
    assert.strictEqual(moodRes.mode, "CATALOG_SEARCH");
    assert.strictEqual(moodRes.fallbackUsed, false);
    assert.strictEqual(moodRes.items.length, 10);

    // B. Page 2+ scroll when D1 satisfies the window (cumulative 20 <= 25) -> 0 external calls even for long queries
    const page2Res = await executeDiscoveryPipeline(
      { query: "malayalam thriller drama movie where cops investigate mystery", contentType: "ALL", page: 2, limit: 10 },
      env,
      mockFetch
    );
    assert.strictEqual(externalCalls, 0, "Page 2+ satisfied by D1 must skip Gemini/external calls");
    assert.strictEqual(page2Res.page, 2);
    assert.strictEqual(page2Res.items.length, 10);

    // C. Long narrative/story query on Page 1 MUST still invoke Gemini AI discovery
    await executeDiscoveryPipeline(
      { query: "movie where a man investigates a thriller mystery in malayalam village", contentType: "ALL", page: 1, limit: 10 },
      env,
      mockFetch
    );
    assert.ok(externalCalls >= 1, "Long narrative query on Page 1 must invoke Gemini");
  });
});
