import { describe, it } from "node:test";
import assert from "node:assert";
import { Deduplicator } from "../src/deduplicator";
import { VerifiedEntertainmentItem } from "../src/types";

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
});
