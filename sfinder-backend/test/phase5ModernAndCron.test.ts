import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import worker from "../src/index";
import { executeDiscoveryPipeline, mapVerifiedItemToCatalogItem } from "../src/pipeline";
import { Env, ExecutionContext, VerifiedEntertainmentItem } from "../src/types";
import { createMemoryDatabase, NodeSqliteAdapter } from "./catalog/sqliteAdapter";
import { CatalogRepository } from "../src/catalog/catalogRepository";

function setupMemoryDb(): NodeSqliteAdapter {
  const db = createMemoryDatabase();
  for (const f of [
    "0001_catalog_schema.sql",
    "0002_fts_rowid_sync.sql",
    "0003_explicit_integer_primary_key.sql"
  ]) {
    db.rawDb.exec(fs.readFileSync(path.resolve(__dirname, "../migrations", f), "utf8"));
  }
  return db;
}

describe("Phase 5: Weekly Cron Automation & Auto-Trope Background Caching", () => {
  it("1. scheduled() advances import_cursor on TVmaze page ingestion", async () => {
    const db = setupMemoryDb();
    let fetchedUrl = "";
    const mockFetch: typeof fetch = async (input) => {
      fetchedUrl = input.toString();
      return new Response(
        JSON.stringify([
          {
            id: 70001,
            name: "Chronos Loop",
            type: "Scripted",
            language: "English",
            genres: ["Science-Fiction", "Thriller"],
            status: "Running",
            premiered: "2024-04-12",
            rating: { average: 8.1 },
            weight: 90,
            network: { country: { name: "United States", code: "US" } },
            image: { medium: "https://static.tvmaze.com/uploads/images/medium_portrait/1/1.jpg" },
            summary: "<p>A physicist gets trapped in a time loop reliving the same day across timelines.</p>",
            updated: 1710000000
          }
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const result = await worker.scheduled(
      { cron: "0 3 * * SUN", scheduledTime: Date.now() },
      { DB: db },
      undefined,
      mockFetch
    );

    assert.ok(result, "Expected BoundedRunnerResult from scheduled handler");
    assert.ok(fetchedUrl.includes("api.tvmaze.com/shows?page=0"));
    assert.strictEqual(result.pagesProcessed, 1);
    assert.strictEqual(result.recordsImported, 1);
    assert.strictEqual(result.lastPage, 1);

    const repo = new CatalogRepository(db);
    const cursor = await repo.getCursor("TVMAZE");
    assert.ok(cursor);
    assert.strictEqual(cursor.lastPage, 1);
    assert.strictEqual(cursor.totalImported, 1);
  });

  it("2. scheduled() strictly enforces daily write budget guard without hitting TVmaze", async () => {
    const db = setupMemoryDb();
    const repo = new CatalogRepository(db);
    const todayUtc = new Date().toISOString().substring(0, 10);

    await repo.recordBudgetUsage(todayUtc, {
      rowsWritten: 15_000,
      rowsRead: 0,
      recordsImported: 1500
    });

    let networkCalls = 0;
    const spyFetch: typeof fetch = async () => {
      networkCalls++;
      return new Response("[]", { status: 200 });
    };

    const result = await worker.scheduled(
      { cron: "0 3 * * SUN", scheduledTime: Date.now() },
      { DB: db },
      undefined,
      spyFetch
    );

    assert.ok(result);
    assert.strictEqual(result.stopReason, "DAILY_BUDGET_EXHAUSTED");
    assert.strictEqual(networkCalls, 0);
  });

  it("3. scheduled() handles upstream network failures gracefully with zero unhandled rejections", async () => {
    const db = setupMemoryDb();
    const failingFetch: typeof fetch = async () => {
      throw new Error("Simulated TVmaze outage");
    };

    const result = await worker.scheduled(
      { cron: "0 3 * * SUN", scheduledTime: Date.now() },
      { DB: db },
      undefined,
      failingFetch
    );

    assert.ok(result);
    assert.strictEqual(result.stopReason, "ERROR");
    assert.ok(result.errorMessage?.includes("Simulated TVmaze outage"));
  });

  it("4. Auto-trope enrichment populates tropeTags in D1 during mapVerifiedItemToCatalogItem and triggerBackgroundCaching()", async () => {
    const item: VerifiedEntertainmentItem = {
      id: "wikipedia-987654",
      title: "Edge Loop Chronicles",
      mediaType: "MOVIE",
      releaseYear: 2024,
      genres: ["Science-Fiction", "Thriller"],
      countryOfOrigin: "United States",
      synopsis: "A soldier reliving the same day in a deadly time loop recruits a heist crew.",
      posterUrl: "https://upload.wikimedia.org/example.jpg",
      matchExplanation: "Time loop thriller",
      catalogSource: "Data provided by Wikipedia (CC BY-SA 4.0)"
    };

    const mapped = mapVerifiedItemToCatalogItem(item);
    assert.ok(mapped.tropeTags, "Expected non-null tropeTags on mapped item");
    assert.ok(mapped.tropeTags.includes("time travel"), `Expected time travel trope tag, got '${mapped.tropeTags}'`);

    const db = setupMemoryDb();
    let backgroundPromise: Promise<any> | null = null;
    const mockCtx: ExecutionContext = {
      waitUntil: (p: Promise<any>) => {
        backgroundPromise = p;
      }
    };

    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("en.wikipedia.org/api/rest_v1/page/summary/Chrono")) {
        return new Response(
          JSON.stringify({
            type: "standard",
            title: "Chrono Heist (film)",
            pageid: 554433,
            description: "2024 science fiction heist film",
            extract: "Chrono Heist is a 2024 science fiction film about a crew planning a vault bank robbery heist during a time loop.",
            thumbnail: { source: "https://upload.wikimedia.org/chrono_heist.jpg", width: 300, height: 450 }
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("en.wikipedia.org/w/api.php")) {
        return new Response(
          JSON.stringify({ query: { search: [{ pageid: 554433, title: "Chrono Heist (film)" }] } }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ search: [] }), { status: 200 });
    };

    const env: Env = { DB: db };
    const response = await executeDiscoveryPipeline(
      { query: "Chrono Heist", contentType: "MOVIE" },
      env,
      mockFetch,
      mockCtx
    );

    assert.strictEqual(response.mode, "CATALOG_SEARCH");
    assert.ok(backgroundPromise, "Expected ctx.waitUntil background caching promise");
    await backgroundPromise;

    const cached = await db
      .prepare("SELECT title, trope_tags FROM catalog_items WHERE title = 'Chrono Heist'")
      .first<{ title: string; trope_tags: string | null }>();

    assert.ok(cached, "Expected Chrono Heist to be cached in D1");
    assert.ok(cached.trope_tags && cached.trope_tags.includes("heist"), `Expected 'heist' in trope_tags, got '${cached.trope_tags}'`);
  });
});
