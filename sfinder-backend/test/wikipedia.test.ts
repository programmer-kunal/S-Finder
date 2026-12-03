import { describe, it } from "node:test";
import assert from "node:assert";
import {
  stripWikipediaTitleSuffix,
  WikipediaBudgetExceededError,
  WikipediaError,
  WikipediaPageSummary,
  WikipediaResolver
} from "../src/wikipedia";
import { Candidate } from "../src/types";

describe("Wikipedia Resolver Unit Tests", () => {
  it("strips Wikipedia and entertainment disambiguation suffixes correctly", () => {
    assert.strictEqual(stripWikipediaTitleSuffix("Inception (film)"), "Inception");
    assert.strictEqual(stripWikipediaTitleSuffix("Avatar (2009 film)"), "Avatar");
    assert.strictEqual(stripWikipediaTitleSuffix("Dark (TV series)"), "Dark");
    assert.strictEqual(stripWikipediaTitleSuffix("Yeh Rishta Kya Kehlata Hai (Indian TV series)"), "Yeh Rishta Kya Kehlata Hai");
    assert.strictEqual(stripWikipediaTitleSuffix("Breaking Bad"), "Breaking Bad");
    assert.strictEqual(stripWikipediaTitleSuffix(""), "");
  });

  it("resolves entertainment page summary and extracts verified metadata", async () => {
    const mockSummary: WikipediaPageSummary = {
      type: "standard",
      title: "Inception",
      displaytitle: "<i>Inception</i>",
      pageid: 25273553,
      description: "2010 science fiction action film by Christopher Nolan",
      extract: "Inception is a 2010 science fiction action film written and directed by Christopher Nolan. The film stars Leonardo DiCaprio as a professional thief who steals information by infiltrating the subconscious of his targets.",
      thumbnail: {
        source: "https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%282010%29_theatrical_poster.jpg",
        width: 300,
        height: 450
      },
      originalimage: {
        source: "https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%282010%29_theatrical_poster.jpg",
        width: 1000,
        height: 1500
      }
    };

    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("/api/rest_v1/page/summary/Inception")) {
        return new Response(JSON.stringify(mockSummary), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("Not found", { status: 404 });
    };

    const resolver = new WikipediaResolver("https://en.wikipedia.org", 2500, 6, "Data provided by Wikipedia (CC BY-SA 4.0)", mockFetch);

    const summary = await resolver.fetchPageSummary("Inception");
    assert.ok(summary);
    assert.strictEqual(resolver.isEntertainmentPage(summary), true);
    assert.strictEqual(resolver.inferMediaType(summary), "MOVIE");
    assert.strictEqual(resolver.extractReleaseYear(summary), 2010);

    const genres = resolver.extractGenres(summary);
    assert.ok(genres.includes("Science Fiction"));
    assert.ok(genres.includes("Action"));

    const verified = resolver.mapSummaryToVerifiedItem(summary, "Context match: Sci-Fi heist dream concept.");
    assert.strictEqual(verified.title, "Inception");
    assert.strictEqual(verified.releaseYear, 2010);
    assert.strictEqual(verified.mediaType, "MOVIE");
    assert.strictEqual(verified.posterUrl, "https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%282010%29_theatrical_poster.jpg");
    assert.strictEqual(verified.catalogSource, "Data provided by Wikipedia (CC BY-SA 4.0)");
  });

  it("correctly identifies TV series and extracts series media type", async () => {
    const mockTvSummary: WikipediaPageSummary = {
      type: "standard",
      title: "Stranger Things (TV series)",
      displaytitle: "<i>Stranger Things</i>",
      pageid: 48434851,
      description: "American science fiction horror drama television series",
      extract: "Stranger Things is an American science fiction horror drama television series created by the Duffer Brothers for Netflix.",
      thumbnail: {
        source: "https://upload.wikimedia.org/wikipedia/en/7/78/Stranger_Things_season_4.jpg",
        width: 300,
        height: 450
      }
    };

    const resolver = new WikipediaResolver();
    assert.strictEqual(resolver.isEntertainmentPage(mockTvSummary), true);
    assert.strictEqual(resolver.inferMediaType(mockTvSummary), "TV_SERIES");
    assert.strictEqual(stripWikipediaTitleSuffix(mockTvSummary.title), "Stranger Things");

    const genres = resolver.extractGenres(mockTvSummary);
    assert.ok(genres.includes("Science Fiction"));
    assert.ok(genres.includes("Horror"));
    assert.ok(genres.includes("Drama"));
  });

  it("strictly rejects non-entertainment and disambiguation pages", async () => {
    const disambiguationSummary: WikipediaPageSummary = {
      type: "disambiguation",
      title: "Inception (disambiguation)",
      description: "Wikipedia disambiguation page"
    };

    const actorSummary: WikipediaPageSummary = {
      type: "standard",
      title: "Christopher Nolan",
      description: "British-American film director, screenwriter, and producer",
      extract: "Christopher Edward Nolan is a British-American filmmaker known for his Hollywood blockbusters."
    };

    const albumSummary: WikipediaPageSummary = {
      type: "standard",
      title: "Random Access Memories",
      description: "2013 studio album by Daft Punk",
      extract: "Random Access Memories is the fourth studio album by the French electronic music duo Daft Punk."
    };

    const resolver = new WikipediaResolver();
    assert.strictEqual(resolver.isEntertainmentPage(disambiguationSummary), false);
    assert.strictEqual(resolver.isEntertainmentPage(actorSummary), false);
    assert.strictEqual(resolver.isEntertainmentPage(albumSummary), false);
  });

  it("strictly enforces maximum call budget and throws WikipediaBudgetExceededError", async () => {
    const mockFetch: typeof fetch = async () => new Response(JSON.stringify({ query: { search: [] } }));
    const resolver = new WikipediaResolver("https://en.wikipedia.org", 2500, 2, undefined, mockFetch);

    // Call 1
    await resolver.search("Dune", 2);
    // Call 2
    await resolver.search("Interstellar", 2);

    // Call 3 exceeds budget of 2
    await assert.rejects(
      async () => resolver.search("Tenet", 2),
      WikipediaBudgetExceededError
    );
  });

  it("resolves candidate title end-to-end using resolveCandidate()", async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = input.toString();
      if (url.includes("/api/rest_v1/page/summary/Inception")) {
        return new Response(JSON.stringify({
          type: "standard",
          title: "Inception",
          description: "2010 science fiction film by Christopher Nolan",
          extract: "Inception is a 2010 science fiction film written and directed by Christopher Nolan."
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("Not found", { status: 404 });
    };

    const resolver = new WikipediaResolver("https://en.wikipedia.org", 2500, 5, undefined, mockFetch);
    const candidate: Candidate = {
      canonicalTitle: "Inception",
      expectedMediaType: "MOVIE",
      matchReason: "Features a dream-sharing heist premise."
    };

    const item = await resolver.resolveCandidate(candidate, candidate.matchReason);
    assert.ok(item);
    assert.strictEqual(item.title, "Inception");
    assert.strictEqual(item.mediaType, "MOVIE");
    assert.strictEqual(item.releaseYear, 2010);
    assert.strictEqual(item.matchExplanation, "Features a dream-sharing heist premise.");
  });
});
