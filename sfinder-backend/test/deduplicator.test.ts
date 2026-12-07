import { describe, it } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { Deduplicator } from "../src/deduplicator";
import { executeDiscoveryPipeline } from "../src/pipeline";
import { VerifiedEntertainmentItem } from "../src/types";
import { createMemoryDatabase } from "./catalog/sqliteAdapter";
import { CatalogRepository } from "../src/catalog/catalogRepository";

describe("Canonical Deduplicator Unit Tests", () => {
  it("normalizes titles and strips disambiguation suffixes consistently", () => {
    assert.strictEqual(Deduplicator.normalizeTitle("Inception (film)"), "inception");
    assert.strictEqual(Deduplicator.normalizeTitle("Dune: Part Two (2024 film)"), "dune part two");
    assert.strictEqual(Deduplicator.normalizeTitle("Dark (TV series)"), "dark");
    assert.strictEqual(Deduplicator.normalizeTitle("Yeh Rishta Kya Kehlata Hai (Indian TV series)"), "yeh rishta kya kehlata hai");
    assert.strictEqual(Deduplicator.normalizeTitle("Amélie"), "amelie");
    assert.strictEqual(Deduplicator.normalizeTitle("Spider-Man: No Way Home"), "spider man no way home");
  });

  it("handles release year matching with +/- 1 year tolerance", () => {
    assert.strictEqual(Deduplicator.isYearMatchWithTolerance(2023, 2023), true);
    assert.strictEqual(Deduplicator.isYearMatchWithTolerance(2023, 2024), true);
    assert.strictEqual(Deduplicator.isYearMatchWithTolerance(2024, 2023), true);
    assert.strictEqual(Deduplicator.isYearMatchWithTolerance(2020, 2023), false);
    assert.strictEqual(Deduplicator.isYearMatchWithTolerance(null, 2023), true);
    assert.strictEqual(Deduplicator.isYearMatchWithTolerance(2023, null), true);
  });

  it("deduplicates identical titles and merges missing fields into the canonical D1 record", () => {
    // Primary D1 record: has synopsis and title, but lacks posterUrl and rating
    const d1Item: VerifiedEntertainmentItem = {
      id: "custom-101",
      title: "Oppenheimer",
      releaseYear: 2023,
      mediaType: "MOVIE",
      genres: ["Biography", "Drama"],
      synopsis: "The story of J. Robert Oppenheimer's role in the development of the atomic bomb.",
      posterUrl: null,
      rating: null,
      countryOfOrigin: null,
      matchExplanation: "Context match: Oppenheimer (2023) - Biography, Drama.",
      catalogSource: "S Finder Custom Catalog"
    };

    // Duplicate item from Wikipedia: has posterUrl, country, and specific match explanation
    const wikiItem: VerifiedEntertainmentItem = {
      id: "wikipedia-98765",
      title: "Oppenheimer (film)",
      releaseYear: 2023,
      mediaType: "MOVIE",
      genres: ["History", "Drama"],
      synopsis: "Oppenheimer is a 2023 epic biographical drama film directed by Christopher Nolan.",
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/m/m1/Oppenheimer_poster.jpg",
      rating: 8.9,
      countryOfOrigin: "United States",
      matchExplanation: "Features high-stakes scientific tension and dramatic historical twists.",
      catalogSource: "Data provided by Wikipedia (CC BY-SA 4.0)"
    };

    // Another completely distinct movie
    const distinctItem: VerifiedEntertainmentItem = {
      id: "tvmaze-500",
      title: "Succession",
      releaseYear: 2018,
      mediaType: "TV_SERIES",
      genres: ["Drama"],
      synopsis: "A powerful media family fights for control of their empire.",
      posterUrl: "https://static.tvmaze.com/succession.jpg",
      rating: 8.8,
      matchExplanation: "Corporate family rivalry.",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)"
    };

    const combined = Deduplicator.mergeAndDeduplicate([d1Item, wikiItem, distinctItem]);

    assert.strictEqual(combined.length, 2);

    // Verify first item is D1 primary record, but enriched with Wikipedia's poster, rating, country, and matchExplanation
    const merged = combined[0];
    assert.strictEqual(merged.id, "custom-101");
    assert.strictEqual(merged.title, "Oppenheimer");
    assert.strictEqual(merged.posterUrl, "https://upload.wikimedia.org/wikipedia/en/m/m1/Oppenheimer_poster.jpg");
    assert.strictEqual(merged.rating, 8.9);
    assert.strictEqual(merged.countryOfOrigin, "United States");
    assert.strictEqual(merged.matchExplanation, "Features high-stakes scientific tension and dramatic historical twists.");
    assert.strictEqual(merged.catalogSource, "S Finder Custom Catalog");

    // Genres combined
    assert.ok(merged.genres.includes("Biography"));
    assert.ok(merged.genres.includes("Drama"));
    assert.ok(merged.genres.includes("History"));

    // Second item preserved
    assert.strictEqual(combined[1].id, "tvmaze-500");
    assert.strictEqual(combined[1].title, "Succession");
  });

  it("handles duplicate titles across international release year boundaries (+/- 1 year)", () => {
    const usRelease: VerifiedEntertainmentItem = {
      id: "item-us",
      title: "Parasite",
      releaseYear: 2019,
      mediaType: "MOVIE",
      genres: ["Thriller"],
      synopsis: "A poor family schemes to become employed by a wealthy family.",
      posterUrl: "https://example.com/poster1.jpg",
      matchExplanation: "Direct title match.",
      catalogSource: "Source A"
    };

    const ukRelease: VerifiedEntertainmentItem = {
      id: "item-uk",
      title: "Parasite (film)",
      releaseYear: 2020, // 2020 UK theatrical release
      mediaType: "MOVIE",
      genres: ["Comedy", "Thriller"],
      synopsis: "Bong Joon-ho's Oscar-winning thriller.",
      posterUrl: null,
      matchExplanation: "Direct title match.",
      catalogSource: "Source B"
    };

    const result = Deduplicator.mergeAndDeduplicate([usRelease, ukRelease]);
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].id, "item-us");
    assert.strictEqual(result[0].releaseYear, 2019);
    assert.ok(result[0].genres.includes("Comedy"));
    assert.ok(result[0].genres.includes("Thriller"));
  });

  it("collapses dotted acronyms while keeping distinct words like Dr. No / Mr. Robot separate", () => {
    assert.strictEqual(Deduplicator.normalizeTitle("K.G.F: Chapter 2"), "kgf chapter 2");
    assert.strictEqual(Deduplicator.normalizeTitle("KGF: Chapter 2"), "kgf chapter 2");
    assert.strictEqual(Deduplicator.normalizeTitle("Munna Bhai M.B.B.S."), "munna bhai mbbs");
    assert.strictEqual(Deduplicator.normalizeTitle("Agents of S.H.I.E.L.D."), "agents of shield");
    assert.strictEqual(Deduplicator.normalizeTitle("Dr. No"), "dr no");
    assert.strictEqual(Deduplicator.normalizeTitle("Mr. Robot"), "mr robot");

    const kgfCustom: VerifiedEntertainmentItem = {
      id: "custom-kgf-2",
      title: "KGF: Chapter 2",
      releaseYear: 2022,
      mediaType: "MOVIE",
      genres: ["Action", "Crime"],
      synopsis: "Rocky defends his empire in the Kolar Gold Fields.",
      posterUrl: "https://example.com/kgf2.jpg",
      matchExplanation: "Curated title from your personal S Finder collection.",
      catalogSource: "S Finder Curated Collection"
    };
    const kgfWikidata: VerifiedEntertainmentItem = {
      id: "wikidata-Q63241965",
      title: "K.G.F: Chapter 2",
      releaseYear: 2022,
      mediaType: "MOVIE",
      genres: ["Thriller"],
      synopsis: "2022 Indian Kannada-language period action film.",
      posterUrl: "https://example.com/kgf2-wiki.jpg",
      rating: 8.3,
      matchExplanation: "Direct title match.",
      catalogSource: "Data provided by Wikidata (CC0)"
    };
    const kgfOne: VerifiedEntertainmentItem = {
      id: "custom-kgf-1",
      title: "KGF: Chapter 1",
      releaseYear: 2018,
      mediaType: "MOVIE",
      genres: ["Action"],
      synopsis: "Rocky rises from poverty in Mumbai.",
      posterUrl: "https://example.com/kgf1.jpg",
      matchExplanation: "Curated title from your personal S Finder collection.",
      catalogSource: "S Finder Curated Collection"
    };

    const dedupedKgf = Deduplicator.mergeAndDeduplicate([kgfCustom, kgfOne, kgfWikidata]);
    assert.strictEqual(dedupedKgf.length, 2, "KGF: Chapter 2 and K.G.F: Chapter 2 must merge; Chapter 1 must remain separate");
    assert.strictEqual(dedupedKgf[0].id, "custom-kgf-2");
    assert.strictEqual(dedupedKgf[0].rating, 8.3);
    assert.ok(dedupedKgf[0].genres.includes("Thriller"));
    assert.strictEqual(dedupedKgf[1].id, "custom-kgf-1");

    const munnaDotted: VerifiedEntertainmentItem = {
      id: "custom-mbbs",
      title: "Munna Bhai M.B.B.S.",
      releaseYear: 2003,
      mediaType: "MOVIE",
      genres: ["Comedy", "Drama"],
      synopsis: "A goon goes to medical school.",
      posterUrl: "https://example.com/mbbs.jpg",
      matchExplanation: "Curated title.",
      catalogSource: "S Finder Curated Collection"
    };
    const munnaPlain: VerifiedEntertainmentItem = {
      id: "wikidata-mbbs",
      title: "Munna Bhai MBBS",
      releaseYear: 2003,
      mediaType: "MOVIE",
      genres: ["Musical"],
      synopsis: "Hindi comedy drama film.",
      posterUrl: null,
      matchExplanation: "Direct match.",
      catalogSource: "Wikidata"
    };
    const dedupedMunna = Deduplicator.mergeAndDeduplicate([munnaDotted, munnaPlain]);
    assert.strictEqual(dedupedMunna.length, 1);
    assert.strictEqual(dedupedMunna[0].id, "custom-mbbs");
    assert.ok(dedupedMunna[0].genres.includes("Musical"));
  });

  it("deduplicates duplicate D1 records (CUSTOM + TVMAZE/WIKIDATA) on D1 fast-path", async () => {
    const db = createMemoryDatabase();
    for (const f of [
      "0001_catalog_schema.sql",
      "0002_fts_rowid_sync.sql",
      "0003_explicit_integer_primary_key.sql"
    ]) {
      db.rawDb.exec(fs.readFileSync(path.resolve(__dirname, "../migrations", f), "utf8"));
    }

    const repo = new CatalogRepository(db);
    await repo.insertBatch([
      {
        id: "custom-bb",
        provider: "CUSTOM",
        providerId: "bb",
        mediaType: "SERIES",
        title: "Breaking Bad",
        originalTitle: null,
        normalizedTitle: "breaking bad",
        releaseYear: 2008,
        genres: ["Crime", "Drama"],
        primaryGenre: "Crime",
        countries: ["United States"],
        primaryCountry: "United States",
        synopsis: "Walter White turns to cooking meth after cancer diagnosis.",
        rating: null,
        voteCount: null,
        popularityScore: 99,
        posterUrl: "https://example.com/bb-custom.jpg",
        catalogSource: "S Finder Curated Collection",
        tropeTags: "crime thriller",
        providerUpdatedAt: null,
        indexedAt: Date.now()
      },
      {
        id: "tvmaze-169",
        provider: "TVMAZE",
        providerId: "169",
        mediaType: "SERIES",
        title: "Breaking Bad",
        originalTitle: null,
        normalizedTitle: "breaking bad",
        releaseYear: 2008,
        genres: ["Thriller"],
        primaryGenre: "Thriller",
        countries: ["United States"],
        primaryCountry: "United States",
        synopsis: "High school chemistry teacher Walter White partners with Jesse Pinkman.",
        rating: 9.3,
        voteCount: 5000,
        popularityScore: 95,
        posterUrl: "https://static.tvmaze.com/bb.jpg",
        catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
        tropeTags: "crime drama",
        providerUpdatedAt: null,
        indexedAt: Date.now()
      },
      {
        id: "custom-kgf2",
        provider: "CUSTOM",
        providerId: "kgf2",
        mediaType: "MOVIE",
        title: "KGF: Chapter 2",
        originalTitle: null,
        normalizedTitle: "kgf chapter 2",
        releaseYear: 2022,
        genres: ["Action"],
        primaryGenre: "Action",
        countries: ["India"],
        primaryCountry: "India",
        synopsis: "Rocky defends Kolar Gold Fields.",
        rating: 8.3,
        voteCount: null,
        popularityScore: 99,
        posterUrl: "https://example.com/kgf2.jpg",
        catalogSource: "S Finder Curated Collection",
        tropeTags: "dhamakedar blockbuster",
        providerUpdatedAt: null,
        indexedAt: Date.now()
      },
      {
        id: "wikidata-kgf2",
        provider: "WIKIDATA",
        providerId: "Q63241965",
        mediaType: "MOVIE",
        title: "K.G.F: Chapter 2",
        originalTitle: null,
        normalizedTitle: "k g f chapter 2",
        releaseYear: 2022,
        genres: ["Thriller"],
        primaryGenre: "Thriller",
        countries: ["India"],
        primaryCountry: "India",
        synopsis: "2022 Indian Kannada-language period action film and sequel to KGF.",
        rating: null,
        voteCount: null,
        popularityScore: 75,
        posterUrl: "https://example.com/kgf2-wiki.jpg",
        catalogSource: "Data provided by Wikidata (CC0)",
        tropeTags: "action",
        providerUpdatedAt: null,
        indexedAt: Date.now()
      }
    ]);

    const bbRes = await executeDiscoveryPipeline(
      { query: "Breaking Bad", contentType: "ALL", page: 1, limit: 10 },
      { DB: db }
    );
    assert.strictEqual(bbRes.items.length, 1, "Expected 1 merged Breaking Bad card on D1 fast-path");
    assert.strictEqual(bbRes.items[0].id, "custom-bb");
    assert.strictEqual(bbRes.items[0].rating, 9.3, "Expected TVmaze rating merged into CUSTOM Breaking Bad");
    assert.ok(bbRes.items[0].genres.includes("Thriller"));

    const kgfRes = await executeDiscoveryPipeline(
      { query: "KGF", contentType: "ALL", page: 1, limit: 10 },
      { DB: db }
    );
    assert.strictEqual(kgfRes.items.length, 1, "Expected 1 merged KGF: Chapter 2 card");
    assert.strictEqual(kgfRes.items[0].id, "custom-kgf2");
    assert.ok(kgfRes.items[0].genres.includes("Thriller"));
  });
});
