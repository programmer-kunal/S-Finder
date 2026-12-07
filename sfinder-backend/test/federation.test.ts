import { describe, it } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { executeDiscoveryPipeline } from "../src/pipeline";
import { Env, ExecutionContext } from "../src/types";
import { createMemoryDatabase, NodeSqliteAdapter } from "./catalog/sqliteAdapter";
import { CatalogRepository } from "../src/catalog/catalogRepository";
import { CatalogItem } from "../src/catalog/types";

describe("Hybrid D1 First + Real-Time Multi-Source Federation Integration Tests", () => {
  function setupTestDb(): { db: NodeSqliteAdapter; repo: CatalogRepository } {
    const db = createMemoryDatabase();
    const schemaSql = fs.readFileSync(
      path.resolve(__dirname, "../migrations/0001_catalog_schema.sql"),
      "utf8"
    );
    db.rawDb.exec(schemaSql);
    const repo = new CatalogRepository(db);
    return { db, repo };
  }

  it("prioritizes custom curated D1 content at the top of results", async () => {
    const { db, repo } = setupTestDb();

    // Insert a custom movie into D1
    const customItem: CatalogItem = {
      id: "custom-999",
      provider: "CUSTOM",
      providerId: "999",
      mediaType: "MOVIE",
      title: "Interstellar Horizons",
      originalTitle: null,
      normalizedTitle: "interstellar horizons",
      releaseYear: 2025,
      genres: ["Science-Fiction", "Adventure"],
      primaryGenre: "Science-Fiction",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "A space voyage searching for a new habitable world beyond human comprehension.",
      rating: 9.2,
      voteCount: 1500,
      popularityScore: 99.0,
      posterUrl: "https://example.com/custom_poster.jpg",
      catalogSource: "S Finder Custom Curated Collection",
      tropeTags: "space exploration time dilation astronaut wormhole",
      providerUpdatedAt: Date.now(),
      indexedAt: Date.now()
    };
    await repo.insertBatch([customItem]);

    const env: Env = {
      DB: db
    };

    const response = await executeDiscoveryPipeline(
      { query: "Interstellar Horizons", contentType: "MOVIE" },
      env
    );

    assert.strictEqual(response.mode, "CATALOG_SEARCH");
    assert.strictEqual(response.resolvedCount >= 1, true);
    assert.strictEqual(response.items[0].id, "custom-999");
    assert.strictEqual(response.items[0].title, "Interstellar Horizons");
    assert.strictEqual(response.items[0].matchExplanation, "Curated title from your personal S Finder collection.");
  });

  it("federates out to Wikipedia when D1 lacks matching movies", async () => {
    const { db } = setupTestDb();

    const mockWikipediaSummary = {
      type: "standard",
      title: "Inception",
      pageid: 25273553,
      description: "2010 science fiction film directed by Christopher Nolan",
      extract: "Inception is a 2010 science fiction action film written and directed by Christopher Nolan.",
      thumbnail: {
        source: "https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%282010%29_theatrical_poster.jpg",
        width: 300,
        height: 450
      }
    };

    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("en.wikipedia.org/w/api.php")) {
        return new Response(JSON.stringify({
          query: {
            search: [{ pageid: 25273553, title: "Inception", snippet: "2010 film" }]
          }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("en.wikipedia.org/api/rest_v1/page/summary/Inception")) {
        return new Response(JSON.stringify(mockWikipediaSummary), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("Not found", { status: 404 });
    };

    const env: Env = {
      DB: db
    };

    // Query for "Inception" movie in an empty D1 database
    const response = await executeDiscoveryPipeline(
      { query: "Inception", contentType: "MOVIE" },
      env,
      mockFetch
    );

    assert.strictEqual(response.mode, "CATALOG_SEARCH");
    assert.ok(response.items.length >= 1);
    const item = response.items[0];
    assert.strictEqual(item.title, "Inception");
    assert.strictEqual(item.releaseYear, 2010);
    assert.strictEqual(item.mediaType, "MOVIE");
    assert.strictEqual(item.posterUrl, "https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%282010%29_theatrical_poster.jpg");
    assert.strictEqual(item.catalogSource, "Data provided by Wikipedia (CC BY-SA 4.0)");
  });

  it("merges D1 and external duplicates with zero duplicate cards", async () => {
    const { db, repo } = setupTestDb();

    // D1 has a TV series record for Dark with missing poster
    const darkD1: CatalogItem = {
      id: "tvmaze-1784",
      provider: "TVMAZE",
      providerId: "1784",
      mediaType: "SERIES",
      title: "Dark",
      originalTitle: null,
      normalizedTitle: "dark",
      releaseYear: 2017,
      genres: ["Science-Fiction", "Mystery"],
      primaryGenre: "Science-Fiction",
      countries: ["Germany"],
      primaryCountry: "Germany",
      synopsis: "A missing child sets four families on a frantic hunt for answers across generations.",
      rating: 8.8,
      voteCount: 950,
      popularityScore: 92.0,
      posterUrl: null, // missing poster in D1
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "time travel cave loop family secret",
      providerUpdatedAt: Date.now(),
      indexedAt: Date.now()
    };
    await repo.insertBatch([darkD1]);

    // External Wikipedia returns duplicate for "Dark (TV series)" with poster
    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("api.tvmaze.com")) {
        return new Response(JSON.stringify([]), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("en.wikipedia.org/w/api.php")) {
        return new Response(JSON.stringify({
          query: {
            search: [{ pageid: 54321, title: "Dark (TV series)", snippet: "German series" }]
          }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("en.wikipedia.org/api/rest_v1/page/summary/Dark")) {
        return new Response(JSON.stringify({
          type: "standard",
          title: "Dark (TV series)",
          pageid: 54321,
          description: "German science fiction mystery television series",
          extract: "Dark is a German science fiction mystery television series co-created by Baran bo Odar.",
          thumbnail: {
            source: "https://upload.wikimedia.org/wikipedia/en/d/da/DarkNetflixPosterEnglish.jpg",
            width: 300,
            height: 450
          }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("Not found", { status: 404 });
    };

    const env: Env = {
      DB: db
    };

    const response = await executeDiscoveryPipeline(
      { query: "Dark", contentType: "SERIES" },
      env,
      mockFetch
    );

    assert.strictEqual(response.mode, "CATALOG_SEARCH");
    // Only 1 card for "Dark" (zero duplicates!)
    const darkCards = response.items.filter(it => it.title.toLowerCase() === "dark");
    assert.strictEqual(darkCards.length, 1);

    // Verified canonical D1 ID was kept, and Wikipedia's poster was enriched!
    const darkCard = darkCards[0];
    assert.strictEqual(darkCard.id, "tvmaze-1784");
    assert.strictEqual(darkCard.posterUrl, "https://upload.wikimedia.org/wikipedia/en/d/da/DarkNetflixPosterEnglish.jpg");
  });

  it("triggers non-blocking background D1 caching via ctx.waitUntil", async () => {
    const { db } = setupTestDb();

    let waitUntilPromise: Promise<any> | null = null;
    const mockCtx: ExecutionContext = {
      waitUntil: (promise: Promise<any>) => {
        waitUntilPromise = promise;
      }
    };

    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("en.wikipedia.org/w/api.php")) {
        return new Response(JSON.stringify({
          query: {
            search: [{ pageid: 998877, title: "Dune (2021 film)", snippet: "Sci-fi epic" }]
          }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("en.wikipedia.org/api/rest_v1/page/summary/Dune")) {
        return new Response(JSON.stringify({
          type: "standard",
          title: "Dune (2021 film)",
          pageid: 998877,
          description: "2021 American epic science fiction film by Denis Villeneuve",
          extract: "Dune is a 2021 American epic science fiction film directed by Denis Villeneuve.",
          thumbnail: { source: "https://upload.wikimedia.org/dune.jpg", width: 300, height: 450 }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("Not found", { status: 404 });
    };

    const env: Env = {
      DB: db
    };

    const response = await executeDiscoveryPipeline(
      { query: "Dune", contentType: "MOVIE" },
      env,
      mockFetch,
      mockCtx
    );

    assert.strictEqual(response.mode, "CATALOG_SEARCH");
    assert.ok(response.items.length >= 1);
    assert.ok(waitUntilPromise !== null, "Expected ctx.waitUntil to be invoked for non-blocking caching!");

    // Await the background promise to verify it completes cleanly
    if (waitUntilPromise) {
      await waitUntilPromise;
    }

    // Verify D1 now holds the newly cached item
    const cachedRow = await db.prepare("SELECT * FROM catalog_items WHERE title = 'Dune'").first<any>();
    assert.ok(cachedRow, "Expected Dune to be cached in D1 catalog_items!");
    assert.strictEqual(cachedRow.media_type, "MOVIE");
    assert.strictEqual(cachedRow.provider, "WIKIPEDIA");
  });

  it("correctly handles multi-page offset pagination without duplicates across pages", async () => {
    const { db, repo } = setupTestDb();

    // Populate D1 with 25 test items matching 'SciFi Adventure'
    const itemsToInsert: CatalogItem[] = [];
    for (let i = 1; i <= 25; i++) {
      itemsToInsert.push({
        id: `d1-item-${i}`,
        provider: "TVMAZE",
        providerId: `${1000 + i}`,
        mediaType: "SERIES",
        title: `SciFi Adventure Volume ${i < 10 ? "0" + i : i}`,
        originalTitle: null,
        normalizedTitle: `scifi adventure volume ${i < 10 ? "0" + i : i}`,
        releaseYear: 2020 + (i % 5),
        genres: ["Science-Fiction", "Adventure"],
        primaryGenre: "Science-Fiction",
        countries: ["United States"],
        primaryCountry: "United States",
        synopsis: `An interstellar crew journeys across space in SciFi Adventure Volume ${i}.`,
        rating: 7.0 + (i * 0.05),
        voteCount: 100 * i,
        popularityScore: 10.0 + i,
        posterUrl: `https://example.com/poster_${i}.jpg`,
        catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
        tropeTags: "space journey sci-fi exploration",
        providerUpdatedAt: Date.now(),
        indexedAt: Date.now()
      });
    }
    await repo.insertBatch(itemsToInsert);

    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("en.wikipedia.org/w/api.php")) {
        return new Response(JSON.stringify({
          query: {
            search: [{ pageid: 8881, title: "SciFi Adventure Galactic", snippet: "Space epic" }]
          }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("en.wikipedia.org/api/rest_v1/page/summary/SciFi")) {
        return new Response(JSON.stringify({
          type: "standard",
          title: "SciFi Adventure Galactic",
          pageid: 8881,
          description: "Television series about space adventure",
          extract: "SciFi Adventure Galactic is a space adventure series.",
          thumbnail: { source: "https://example.com/galactic.jpg", width: 300, height: 450 }
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("Not found", { status: 404 });
    };

    const env: Env = { DB: db };

    // Request Page 1 (limit 10)
    const page1 = await executeDiscoveryPipeline(
      { query: "SciFi Adventure", page: 1, limit: 10 },
      env,
      mockFetch
    );

    assert.strictEqual(page1.page, 1);
    assert.strictEqual(page1.items.length, 10);
    assert.strictEqual(page1.hasMore, true);
    assert.ok((page1.totalCount ?? 0) >= 25);
    const p1Ids = new Set(page1.items.map(it => it.id));
    assert.strictEqual(p1Ids.size, 10, "Page 1 items must be distinct");

    // Request Page 2 (limit 10)
    const page2 = await executeDiscoveryPipeline(
      { query: "SciFi Adventure", page: 2, limit: 10 },
      env,
      mockFetch
    );

    assert.strictEqual(page2.page, 2);
    assert.strictEqual(page2.items.length, 10);
    assert.strictEqual(page2.hasMore, true);
    const p2Ids = new Set(page2.items.map(it => it.id));
    assert.strictEqual(p2Ids.size, 10, "Page 2 items must be distinct");

    // Verify zero overlap between Page 1 and Page 2
    for (const id of p2Ids) {
      assert.ok(!p1Ids.has(id), `Duplicate found! Item ${id} appears on both Page 1 and Page 2!`);
    }

    // Request Page 3 (limit 10)
    const page3 = await executeDiscoveryPipeline(
      { query: "SciFi Adventure", page: 3, limit: 10 },
      env,
      mockFetch
    );

    assert.strictEqual(page3.page, 3);
    assert.ok(page3.items.length >= 5 && page3.items.length <= 10);
    assert.strictEqual(page3.hasMore, false, "Page 3 should exhaust remaining results");
    const p3Ids = new Set(page3.items.map(it => it.id));

    // Verify zero overlap between Page 3 and Page 1 / Page 2
    for (const id of p3Ids) {
      assert.ok(!p1Ids.has(id), `Duplicate found! Item ${id} appears on Page 1 and Page 3!`);
      assert.ok(!p2Ids.has(id), `Duplicate found! Item ${id} appears on Page 2 and Page 3!`);
    }
  });
});
