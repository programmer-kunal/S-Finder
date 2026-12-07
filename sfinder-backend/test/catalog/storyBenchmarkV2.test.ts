import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createMemoryDatabase, NodeSqliteAdapter } from "./sqliteAdapter";
import { CatalogRepository } from "../../src/catalog/catalogRepository";
import { CatalogItem } from "../../src/catalog/types";
import { executeDiscoveryPipeline } from "../../src/pipeline";
import { ContentType, Env } from "../../src/types";

interface BenchmarkCase {
  id: string;
  bucket:
    | "EXACT_TYPO"
    | "HINGLISH_HINDI"
    | "INDIAN_REGIONAL"
    | "GLOBAL_KDRAMA_ANIME"
    | "NARRATIVE_TROPES";
  query: string;
  contentType: ContentType;
  expectedAnyTitles: string[];
}

function buildRepresentativeCatalogFixtures(): CatalogItem[] {
  const now = Date.now();
  return [
    {
      id: "tvmaze-1",
      provider: "TVMAZE",
      providerId: "1",
      mediaType: "SERIES",
      title: "Under the Dome",
      normalizedTitle: "under the dome",
      releaseYear: 2013,
      genres: ["Drama", "Science-Fiction", "Thriller"],
      primaryGenre: "Drama",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "A small town is suddenly sealed off from the rest of the world by an enormous transparent dome.",
      rating: 6.6,
      popularityScore: 85,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/81/202627.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "survival, forced proximity",
      indexedAt: now
    },
    {
      id: "tvmaze-17861-b",
      provider: "TVMAZE",
      providerId: "224",
      mediaType: "SERIES",
      title: "Lost",
      normalizedTitle: "lost",
      releaseYear: 2004,
      genres: ["Drama", "Adventure", "Mystery", "Science-Fiction"],
      primaryGenre: "Drama",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "Plane crash survivors stranded on a mysterious tropical island fight for survival amid supernatural secrets.",
      rating: 8.7,
      popularityScore: 98,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/0/1376.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "survival, forced proximity",
      indexedAt: now
    },
    {
      id: "tvmaze-210",
      provider: "TVMAZE",
      providerId: "210",
      mediaType: "SERIES",
      title: "Doctor Who",
      normalizedTitle: "doctor who",
      releaseYear: 2005,
      genres: ["Adventure", "Science-Fiction", "Drama"],
      primaryGenre: "Adventure",
      countries: ["United Kingdom"],
      primaryCountry: "United Kingdom",
      synopsis: "Adventures across time and space with a time-travelling alien and his companions.",
      rating: 8.3,
      popularityScore: 95,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/488/1220400.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "time travel",
      indexedAt: now
    },
    {
      id: "tvmaze-1012",
      provider: "TVMAZE",
      providerId: "1012",
      mediaType: "SERIES",
      title: "Being Erica",
      normalizedTitle: "being erica",
      releaseYear: 2009,
      genres: ["Drama", "Comedy", "Fantasy"],
      primaryGenre: "Drama",
      countries: ["Canada"],
      primaryCountry: "Canada",
      synopsis: "A thirty-something woman gets therapy that lets her travel through time loop sessions reliving the past.",
      rating: 7.9,
      popularityScore: 80,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/6/16500.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "time travel, second chance",
      indexedAt: now
    },
    {
      id: "tvmaze-614",
      provider: "TVMAZE",
      providerId: "614",
      mediaType: "SERIES",
      title: "12 Monkeys",
      normalizedTitle: "12 monkeys",
      releaseYear: 2015,
      genres: ["Science-Fiction", "Thriller", "Mystery"],
      primaryGenre: "Science-Fiction",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "A time traveler journeys from a post-apocalyptic future into a time loop mission to stop a deadly plague.",
      rating: 7.9,
      popularityScore: 90,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/155/389213.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "time travel, survival",
      indexedAt: now
    },
    {
      id: "tvmaze-489",
      provider: "TVMAZE",
      providerId: "489",
      mediaType: "SERIES",
      title: "Star-Crossed",
      normalizedTitle: "star crossed",
      releaseYear: 2014,
      genres: ["Drama", "Romance", "Science-Fiction"],
      primaryGenre: "Drama",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "A human girl and an alien boy from warring rival factions experience forbidden love in high school, like Romeo and Juliet.",
      rating: 7.2,
      popularityScore: 76,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/4/10255.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "enemies to lovers, forbidden love",
      indexedAt: now
    },
    {
      id: "tvmaze-1748",
      provider: "TVMAZE",
      providerId: "1748",
      mediaType: "SERIES",
      title: "Daria",
      normalizedTitle: "daria",
      releaseYear: 1997,
      genres: ["Comedy", "Animation"],
      primaryGenre: "Comedy",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "A cynical, sarcastic, and alienated high school student navigates suburban life and satire with deadpan wit.",
      rating: 8.5,
      popularityScore: 88,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/9/24614.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "cynical",
      indexedAt: now
    },
    {
      id: "tvmaze-427",
      provider: "TVMAZE",
      providerId: "427",
      mediaType: "SERIES",
      title: "Buffy the Vampire Slayer",
      normalizedTitle: "buffy the vampire slayer",
      releaseYear: 1997,
      genres: ["Action", "Drama", "Fantasy", "Horror"],
      primaryGenre: "Action",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "Chosen teenager Buffy Summers battles vampires, demons, and forces of darkness as the Vampire Slayer.",
      rating: 8.6,
      popularityScore: 95,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/3/7752.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "vampire slayer",
      indexedAt: now
    },
    {
      id: "tvmaze-431",
      provider: "TVMAZE",
      providerId: "431",
      mediaType: "SERIES",
      title: "Friends",
      normalizedTitle: "friends",
      releaseYear: 1994,
      genres: ["Comedy", "Romance"],
      primaryGenre: "Comedy",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "Six young adults share apartments and hilarious family comedy sitcom moments together in Manhattan.",
      rating: 8.9,
      popularityScore: 99,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/41/104550.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "family comedy, forced proximity",
      indexedAt: now
    },
    {
      id: "tvmaze-631",
      provider: "TVMAZE",
      providerId: "631",
      mediaType: "SERIES",
      title: "Roseanne",
      normalizedTitle: "roseanne",
      releaseYear: 1988,
      genres: ["Comedy", "Family"],
      primaryGenre: "Comedy",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "A classic 90s blue-collar family comedy sitcom centered on the Conner household.",
      rating: 7.5,
      popularityScore: 84,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/5/12892.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "family comedy",
      indexedAt: now
    },
    {
      id: "tvmaze-27436",
      provider: "TVMAZE",
      providerId: "27436",
      mediaType: "SERIES",
      title: "Money Heist",
      normalizedTitle: "money heist",
      releaseYear: 2017,
      genres: ["Crime", "Thriller", "Action"],
      primaryGenre: "Crime",
      countries: ["Spain"],
      primaryCountry: "Spain",
      synopsis: "An enigmatic mastermind recruits eight thieves to pull off an audacious bank robbery heist at the Royal Mint of Spain.",
      rating: 8.3,
      popularityScore: 96,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/249/624903.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "heist",
      indexedAt: now
    },
    {
      id: "tvmaze-73",
      provider: "TVMAZE",
      providerId: "73",
      mediaType: "SERIES",
      title: "The Walking Dead",
      normalizedTitle: "the walking dead",
      releaseYear: 2010,
      genres: ["Drama", "Horror", "Thriller"],
      primaryGenre: "Drama",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "Survivors struggle for survival in a post-apocalyptic world overrun by zombies.",
      rating: 8.0,
      popularityScore: 95,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/424/1061900.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: "survival",
      indexedAt: now
    },
    {
      id: "wikidata-Q463313",
      provider: "WIKIDATA",
      providerId: "Q463313",
      mediaType: "MOVIE",
      title: "Romeo + Juliet",
      normalizedTitle: "romeo juliet",
      releaseYear: 1996,
      genres: ["Romance", "Crime", "Drama"],
      primaryGenre: "Romance",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "Two teenagers from feuding enemy families fall in forbidden love in a modern adaptation of Shakespeare's tragedy.",
      rating: null,
      popularityScore: 86,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/b/b4/William_shakespeares_romeo_and_juliet_movie_poster.jpg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "enemies to lovers, forbidden love",
      indexedAt: now
    },
    {
      id: "wikidata-Q100889636",
      provider: "WIKIDATA",
      providerId: "Q100889636",
      mediaType: "MOVIE",
      title: "Decision to Leave",
      originalTitle: "헤어질 결심",
      normalizedTitle: "decision to leave",
      releaseYear: 2022,
      genres: ["Mystery", "Romance", "Thriller"],
      primaryGenre: "Mystery",
      countries: ["South Korea"],
      primaryCountry: "South Korea",
      synopsis: "A married detective investigating a murder mystery becomes drawn to the victim's enigmatic widow.",
      rating: null,
      popularityScore: 85,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/8/82/Decision_to_Leave_film_poster.jpg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "whodunit, forbidden love",
      indexedAt: now
    },
    {
      id: "wikidata-Q103955657",
      provider: "WIKIDATA",
      providerId: "Q103955657",
      mediaType: "MOVIE",
      title: "The Hating Game",
      normalizedTitle: "the hating game",
      releaseYear: 2021,
      genres: ["Romance", "Comedy"],
      primaryGenre: "Romance",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "Work rivals Lucy and Josh go from enemies to lovers while competing for the same promotion in forced proximity.",
      rating: null,
      popularityScore: 80,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/d/d9/The_Hating_Game_film_poster.png",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "enemies to lovers, forced proximity",
      indexedAt: now
    },
    {
      id: "wikidata-Q103569",
      provider: "WIKIDATA",
      providerId: "Q103569",
      mediaType: "MOVIE",
      title: "Alien",
      normalizedTitle: "alien",
      releaseYear: 1979,
      genres: ["Science-Fiction", "Horror", "Thriller"],
      primaryGenre: "Science-Fiction",
      countries: ["United Kingdom", "United States"],
      primaryCountry: "United Kingdom",
      synopsis: "A commercial starship crew investigates a derelict space vessel and is hunted by a deadly extraterrestrial creature.",
      rating: null,
      popularityScore: 92,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/c/c3/Alien_movie_poster.jpg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: "survival, forced proximity",
      indexedAt: now
    },
    // Negative / Off-topic distractors to confirm ranking precision
    {
      id: "tvmaze-distractor-loop",
      provider: "TVMAZE",
      providerId: "99001",
      mediaType: "SERIES",
      title: "The Loop",
      normalizedTitle: "the loop",
      releaseYear: 2006,
      genres: ["Comedy"],
      primaryGenre: "Comedy",
      countries: ["United States"],
      primaryCountry: "United States",
      synopsis: "A young airline executive balances his career and wild roommates in Chicago.",
      rating: 6.1,
      popularityScore: 40,
      posterUrl: "https://static.tvmaze.com/uploads/images/medium_portrait/1/2001.jpg",
      catalogSource: "Data provided by TVmaze (CC BY-SA 4.0)",
      tropeTags: null,
      indexedAt: now
    },
    {
      id: "wikidata-distractor-hobbit",
      provider: "WIKIDATA",
      providerId: "Q80379",
      mediaType: "MOVIE",
      title: "The Hobbit: An Unexpected Journey",
      normalizedTitle: "the hobbit an unexpected journey",
      releaseYear: 2012,
      genres: ["Adventure", "Fantasy"],
      primaryGenre: "Adventure",
      countries: ["United States", "New Zealand"],
      primaryCountry: "United States",
      synopsis: "Bilbo Baggins is swept into a quest to reclaim the lost Dwarf Kingdom of Erebor from the dragon Smaug.",
      rating: null,
      popularityScore: 70,
      posterUrl: "https://upload.wikimedia.org/wikipedia/en/b/b3/The_Hobbit-_An_Unexpected_Journey.jpeg",
      catalogSource: "Data provided by Wikidata (CC0) & Wikipedia (CC BY-SA 4.0)",
      tropeTags: null,
      indexedAt: now
    }
  ];
}

const STORY_BENCHMARK_CASES: BenchmarkCase[] = [
  // --- Bucket 1: Exact & Typo-Tolerant Titles (10 queries) ---
  { id: "V2_Q01", bucket: "EXACT_TYPO", query: "Breaking Bad", contentType: "ALL", expectedAnyTitles: ["Breaking Bad"] },
  { id: "V2_Q02", bucket: "EXACT_TYPO", query: "Braking Bad", contentType: "ALL", expectedAnyTitles: ["Breaking Bad"] },
  { id: "V2_Q03", bucket: "EXACT_TYPO", query: "KGF", contentType: "ALL", expectedAnyTitles: ["KGF: Chapter 1", "KGF: Chapter 2"] },
  { id: "V2_Q04", bucket: "EXACT_TYPO", query: "3 Idiots", contentType: "ALL", expectedAnyTitles: ["3 Idiots"] },
  { id: "V2_Q05", bucket: "EXACT_TYPO", query: "Inception", contentType: "ALL", expectedAnyTitles: ["Inception"] },
  { id: "V2_Q06", bucket: "EXACT_TYPO", query: "Under the Dome", contentType: "ALL", expectedAnyTitles: ["Under the Dome"] },
  { id: "V2_Q07", bucket: "EXACT_TYPO", query: "Sholay", contentType: "ALL", expectedAnyTitles: ["Sholay"] },
  { id: "V2_Q08", bucket: "EXACT_TYPO", query: "Tumbad", contentType: "ALL", expectedAnyTitles: ["Tumbbad"] },
  { id: "V2_Q09", bucket: "EXACT_TYPO", query: "Interstelar", contentType: "ALL", expectedAnyTitles: ["Interstellar"] },
  { id: "V2_Q10", bucket: "EXACT_TYPO", query: "Parasite", contentType: "ALL", expectedAnyTitles: ["Parasite"] },

  // --- Bucket 2: Hindi, Hinglish & Devanagari Story/Mood Queries (10 queries) ---
  { id: "V2_Q11", bucket: "HINGLISH_HINDI", query: "muje ek dhamekdar movie chahiye", contentType: "MOVIES", expectedAnyTitles: ["KGF: Chapter 1", "KGF: Chapter 2", "Vikram", "RRR", "Pushpa: The Rise"] },
  { id: "V2_Q12", bucket: "HINGLISH_HINDI", query: "mujhe ek action thriller film chahiye", contentType: "MOVIES", expectedAnyTitles: ["Vikram", "KGF: Chapter 1", "Andhadhun", "Drishyam", "Gangs of Wasseypur"] },
  { id: "V2_Q13", bucket: "HINGLISH_HINDI", query: "dushman se pyar", contentType: "ALL", expectedAnyTitles: ["Star-Crossed", "Romeo + Juliet", "Crash Landing on You"] },
  { id: "V2_Q14", bucket: "HINGLISH_HINDI", query: "ek ladka apne dushman ki beti se pyar karne lagta hai", contentType: "ALL", expectedAnyTitles: ["Star-Crossed", "Romeo + Juliet"] },
  { id: "V2_Q15", bucket: "HINGLISH_HINDI", query: "baar baar same day", contentType: "ALL", expectedAnyTitles: ["Dark", "Being Erica", "12 Monkeys"] },
  { id: "V2_Q16", bucket: "HINGLISH_HINDI", query: "कोई मजेदार फैमिली कॉमेडी सीरीज बताओ", contentType: "ALL", expectedAnyTitles: ["Friends", "Roseanne"] },
  { id: "V2_Q17", bucket: "HINGLISH_HINDI", query: "मुझे एक धमाकेदार एक्शन मूवी चाहिए", contentType: "ALL", expectedAnyTitles: ["KGF: Chapter 1", "KGF: Chapter 2", "Vikram", "RRR", "Pushpa: The Rise"] },
  { id: "V2_Q18", bucket: "HINGLISH_HINDI", query: "मुझे एक रोमांटिक फिल्म चाहिए", contentType: "ALL", expectedAnyTitles: ["Dilwale Dulhania Le Jayenge", "Kuch Kuch Hota Hai", "Jab We Met", "Kal Ho Naa Ho"] },
  { id: "V2_Q19", bucket: "HINGLISH_HINDI", query: "dosti college comedy movie", contentType: "MOVIES", expectedAnyTitles: ["3 Idiots", "Zindagi Na Milegi Dobara"] },
  { id: "V2_Q20", bucket: "HINGLISH_HINDI", query: "folk horror mythology mystery movie", contentType: "MOVIES", expectedAnyTitles: ["Tumbbad", "Manichitrathazhu"] },

  // --- Bucket 3: 90s/2000s Bollywood & Regional Indian Cinema (10 queries) ---
  { id: "V2_Q21", bucket: "INDIAN_REGIONAL", query: "90s romantic bollywood", contentType: "ALL", expectedAnyTitles: ["Kuch Kuch Hota Hai", "Dilwale Dulhania Le Jayenge", "Dil To Pagal Hai"] },
  { id: "V2_Q22", bucket: "INDIAN_REGIONAL", query: "malayalam thriller drama", contentType: "ALL", expectedAnyTitles: ["Drishyam (Malayalam)", "Kumbalangi Nights", "Manichitrathazhu"] },
  { id: "V2_Q23", bucket: "INDIAN_REGIONAL", query: "tamil emotional romance", contentType: "ALL", expectedAnyTitles: ["96"] },
  { id: "V2_Q24", bucket: "INDIAN_REGIONAL", query: "telugu action drama", contentType: "ALL", expectedAnyTitles: ["Rangasthalam", "RRR", "Baahubali: The Beginning"] },
  { id: "V2_Q25", bucket: "INDIAN_REGIONAL", query: "2000s bollywood sports drama", contentType: "MOVIES", expectedAnyTitles: ["Lagaan", "Chak De! India"] },
  { id: "V2_Q26", bucket: "INDIAN_REGIONAL", query: "bollywood gangster comedy", contentType: "MOVIES", expectedAnyTitles: ["Munna Bhai M.B.B.S.", "Hera Pheri", "Gangs of Wasseypur"] },
  { id: "V2_Q27", bucket: "INDIAN_REGIONAL", query: "bollywood musical reincarnation thriller", contentType: "MOVIES", expectedAnyTitles: ["Om Shanti Om"] },
  { id: "V2_Q28", bucket: "INDIAN_REGIONAL", query: "2000s bollywood emotional romance", contentType: "MOVIES", expectedAnyTitles: ["Kal Ho Naa Ho", "Kabhi Khushi Kabhie Gham...", "Jab We Met"] },
  { id: "V2_Q29", bucket: "INDIAN_REGIONAL", query: "tamil revenge action drama", contentType: "MOVIES", expectedAnyTitles: ["Asuran"] },
  { id: "V2_Q30", bucket: "INDIAN_REGIONAL", query: "gold mines gangster action", contentType: "MOVIES", expectedAnyTitles: ["KGF: Chapter 1", "KGF: Chapter 2"] },

  // --- Bucket 4: K-Dramas, Anime & Global Classics (10 queries) ---
  { id: "V2_Q31", bucket: "GLOBAL_KDRAMA_ANIME", query: "korean romance drama", contentType: "ALL", expectedAnyTitles: ["Crash Landing on You", "Guardian: The Lonely and Great God"] },
  { id: "V2_Q32", bucket: "GLOBAL_KDRAMA_ANIME", query: "anime adventure", contentType: "ALL", expectedAnyTitles: ["Fullmetal Alchemist: Brotherhood", "Suzume", "Spirited Away", "Demon Slayer: Kimetsu no Yaiba"] },
  { id: "V2_Q33", bucket: "GLOBAL_KDRAMA_ANIME", query: "mind bending sci-fi thriller", contentType: "ALL", expectedAnyTitles: ["Inception", "Dark", "Interstellar", "Fight Club"] },
  { id: "V2_Q34", bucket: "GLOBAL_KDRAMA_ANIME", query: "crime drama series", contentType: "SERIES", expectedAnyTitles: ["Breaking Bad", "Vincenzo", "Sherlock"] },
  { id: "V2_Q35", bucket: "GLOBAL_KDRAMA_ANIME", query: "korean mafia revenge series", contentType: "SERIES", expectedAnyTitles: ["Vincenzo"] },
  { id: "V2_Q36", bucket: "GLOBAL_KDRAMA_ANIME", query: "anime detective supernatural notebook", contentType: "SERIES", expectedAnyTitles: ["Death Note"] },
  { id: "V2_Q37", bucket: "GLOBAL_KDRAMA_ANIME", query: "korean class divide dark thriller", contentType: "MOVIES", expectedAnyTitles: ["Parasite"] },
  { id: "V2_Q38", bucket: "GLOBAL_KDRAMA_ANIME", query: "prison escape hope drama", contentType: "MOVIES", expectedAnyTitles: ["The Shawshank Redemption"] },
  { id: "V2_Q39", bucket: "GLOBAL_KDRAMA_ANIME", query: "80s nostalgia alternate dimension", contentType: "SERIES", expectedAnyTitles: ["Stranger Things"] },
  { id: "V2_Q40", bucket: "GLOBAL_KDRAMA_ANIME", query: "ghibli spirit bathhouse", contentType: "MOVIES", expectedAnyTitles: ["Spirited Away"] },

  // --- Bucket 5: Narrative Tropes & Plot Premises (10 queries) ---
  { id: "V2_Q41", bucket: "NARRATIVE_TROPES", query: "enemies to lovers", contentType: "ALL", expectedAnyTitles: ["Star-Crossed", "Romeo + Juliet", "The Hating Game"] },
  { id: "V2_Q42", bucket: "NARRATIVE_TROPES", query: "time loop", contentType: "ALL", expectedAnyTitles: ["Dark", "Being Erica", "12 Monkeys"] },
  { id: "V2_Q43", bucket: "NARRATIVE_TROPES", query: "whodunit murder mystery", contentType: "ALL", expectedAnyTitles: ["Knives Out", "Decision to Leave", "Andhadhun", "Sherlock"] },
  { id: "V2_Q44", bucket: "NARRATIVE_TROPES", query: "heist", contentType: "ALL", expectedAnyTitles: ["Inception", "Money Heist"] },
  { id: "V2_Q45", bucket: "NARRATIVE_TROPES", query: "survival", contentType: "ALL", expectedAnyTitles: ["Lost", "Attack on Titan", "The Walking Dead", "Alien"] },
  { id: "V2_Q46", bucket: "NARRATIVE_TROPES", query: "forbidden love", contentType: "ALL", expectedAnyTitles: ["Crash Landing on You", "Romeo + Juliet", "Star-Crossed"] },
  { id: "V2_Q47", bucket: "NARRATIVE_TROPES", query: "second chance romance", contentType: "ALL", expectedAnyTitles: ["96", "Kuch Kuch Hota Hai", "Being Erica"] },
  { id: "V2_Q48", bucket: "NARRATIVE_TROPES", query: "cynical high school comedy", contentType: "SERIES", expectedAnyTitles: ["Daria"] },
  { id: "V2_Q49", bucket: "NARRATIVE_TROPES", query: "vampire slayer", contentType: "SERIES", expectedAnyTitles: ["Buffy the Vampire Slayer"] },
  { id: "V2_Q50", bucket: "NARRATIVE_TROPES", query: "forced proximity", contentType: "ALL", expectedAnyTitles: ["Crash Landing on You", "The Hating Game", "Friends"] }
];

describe("Phase 2: Story Search Benchmark v2 (Deterministic Offline Catalog Suite)", () => {
  let db: NodeSqliteAdapter;
  let env: Env;
  const offlineMockFetch: typeof fetch = async (input) => {
    const url = input.toString();
    if (url.includes("wikipedia.org")) {
      return new Response(JSON.stringify({ query: { search: [] } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    if (url.includes("wikidata.org")) {
      return new Response(JSON.stringify({ search: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  };

  before(async () => {
    db = createMemoryDatabase();
    const migrationsDir = path.resolve(__dirname, "../../migrations");
    for (const migrationFile of [
      "0001_catalog_schema.sql",
      "0002_fts_rowid_sync.sql",
      "0003_explicit_integer_primary_key.sql"
    ]) {
      const sql = fs.readFileSync(path.join(migrationsDir, migrationFile), "utf8");
      db.rawDb.exec(sql);
    }

    // Seed all 64 real CUSTOM hero items
    const customSeedPath = path.resolve(__dirname, "../../scripts/seed_custom_catalog.sql");
    const customSeedSql = fs.readFileSync(customSeedPath, "utf8");
    db.rawDb.exec(customSeedSql);

    // Seed representative TVmaze + Wikidata fixtures
    const repo = new CatalogRepository(db);
    await repo.insertBatch(buildRepresentativeCatalogFixtures());

    env = { DB: db };
  });

  it("scores 50 labeled retrieval queries across 5 story buckets with MRR@5 >= 0.80", async () => {
    let sumRr = 0;
    let top1Hits = 0;
    let top5Hits = 0;
    let totalTop5Items = 0;
    let top5WithPoster = 0;
    let mediaLeakageCount = 0;

    const bucketStats: Record<string, { count: number; rrSum: number; top1: number; top5: number }> = {};

    for (const tc of STORY_BENCHMARK_CASES) {
      if (!bucketStats[tc.bucket]) {
        bucketStats[tc.bucket] = { count: 0, rrSum: 0, top1: 0, top5: 0 };
      }
      bucketStats[tc.bucket].count++;

      const res = await executeDiscoveryPipeline(
        { query: tc.query, contentType: tc.contentType, page: 1, limit: 10 },
        env,
        offlineMockFetch
      );

      const top5 = res.items.slice(0, 5);
      for (const item of top5) {
        totalTop5Items++;
        if (typeof item.posterUrl === "string" && item.posterUrl.startsWith("https://")) {
          top5WithPoster++;
        }
        if (tc.contentType === "MOVIES" && item.mediaType !== "MOVIE") {
          mediaLeakageCount++;
        }
        if (tc.contentType === "SERIES" && item.mediaType === "MOVIE") {
          mediaLeakageCount++;
        }
      }

      const expectedLower = new Set(tc.expectedAnyTitles.map(t => t.toLowerCase()));
      let firstRank = -1;
      for (let i = 0; i < top5.length; i++) {
        if (expectedLower.has(top5[i].title.toLowerCase())) {
          firstRank = i + 1;
          break;
        }
      }

      if (firstRank !== -1) {
        const rr = 1 / firstRank;
        sumRr += rr;
        top5Hits++;
        bucketStats[tc.bucket].rrSum += rr;
        bucketStats[tc.bucket].top5++;
        if (firstRank === 1) {
          top1Hits++;
          bucketStats[tc.bucket].top1++;
        }
      }
    }

    const totalQueries = STORY_BENCHMARK_CASES.length;
    const mrrAt5 = sumRr / totalQueries;
    const top1Precision = top1Hits / totalQueries;
    const top5Recall = top5Hits / totalQueries;
    const posterPct = totalTop5Items > 0 ? (top5WithPoster / totalTop5Items) * 100 : 0;

    console.log("\n=== Story Search Benchmark v2 Scorecard (Offline Deterministic) ===");
    console.log(`Queries: ${totalQueries} | MRR@5: ${mrrAt5.toFixed(3)} | Top-1 Precision: ${(top1Precision * 100).toFixed(1)}% | Top-5 Recall: ${(top5Recall * 100).toFixed(1)}% | Poster %: ${posterPct.toFixed(1)}% | Media Leaks: ${mediaLeakageCount}`);
    for (const [bucket, s] of Object.entries(bucketStats)) {
      console.log(`  - ${bucket}: MRR@5=${(s.rrSum / s.count).toFixed(3)}, Top1=${s.top1}/${s.count}, Top5=${s.top5}/${s.count}`);
    }
    console.log("===================================================================\n");

    assert.strictEqual(totalQueries, 50);
    assert.ok(mrrAt5 >= 0.80, `Expected MRR@5 >= 0.80, got ${mrrAt5.toFixed(3)}`);
    assert.ok(top5Recall >= 0.85, `Expected Top-5 Recall >= 0.85, got ${top5Recall.toFixed(3)}`);
    assert.strictEqual(mediaLeakageCount, 0, `Expected 0 media-type leaks across retrieval queries, got ${mediaLeakageCount}`);
  });

  it("Bucket 6A: strictly enforces media-type isolation (MOVIES never returns SERIES and vice versa)", async () => {
    const movieCheck = await executeDiscoveryPipeline(
      { query: "drama thriller romance", contentType: "MOVIES", page: 1, limit: 20 },
      env,
      offlineMockFetch
    );
    assert.ok(movieCheck.items.length > 0);
    for (const item of movieCheck.items) {
      assert.strictEqual(item.mediaType, "MOVIE", `Media-type leakage in MOVIES filter: ${item.title} (${item.mediaType})`);
    }

    const seriesCheck = await executeDiscoveryPipeline(
      { query: "drama mystery thriller", contentType: "SERIES", page: 1, limit: 20 },
      env,
      offlineMockFetch
    );
    assert.ok(seriesCheck.items.length > 0);
    for (const item of seriesCheck.items) {
      assert.notStrictEqual(item.mediaType, "MOVIE", `Media-type leakage in SERIES filter: ${item.title} (${item.mediaType})`);
    }
  });

  it("Bucket 6B: enforces genre and country constraints accurately", async () => {
    const horrorRes = await executeDiscoveryPipeline(
      { query: "mystery", contentType: "ALL", genre: "Horror", page: 1, limit: 15 },
      env,
      offlineMockFetch
    );
    assert.ok(horrorRes.items.length > 0);
    for (const item of horrorRes.items) {
      assert.ok(
        item.genres.some(g => g.toLowerCase().includes("horror")),
        `Genre filter mismatch: ${item.title} has genres ${JSON.stringify(item.genres)}`
      );
    }

    const indiaRes = await executeDiscoveryPipeline(
      { query: "drama", contentType: "ALL", country: "India", page: 1, limit: 20 },
      env,
      offlineMockFetch
    );
    assert.ok(indiaRes.items.length > 0);
    for (const item of indiaRes.items) {
      assert.ok(
        (item.countryOfOrigin || "").toLowerCase().includes("india"),
        `Country filter mismatch: ${item.title} has country ${item.countryOfOrigin}`
      );
    }
  });

  it("Bucket 6C: guarantees 0 cross-page duplicates across Page 1 -> Page 2 pagination", async () => {
    const p1 = await executeDiscoveryPipeline(
      { query: "drama", contentType: "ALL", page: 1, limit: 15 },
      env,
      offlineMockFetch
    );
    const p2 = await executeDiscoveryPipeline(
      { query: "drama", contentType: "ALL", page: 2, limit: 15 },
      env,
      offlineMockFetch
    );

    assert.strictEqual(p1.items.length, 15);
    assert.strictEqual(p1.hasMore, true);
    assert.ok(p2.items.length > 0);

    const p1Ids = new Set(p1.items.map(i => i.id));
    let dupCount = 0;
    for (const item of p2.items) {
      if (p1Ids.has(item.id)) dupCount++;
    }
    assert.strictEqual(dupCount, 0, `Expected 0 cross-page duplicates, found ${dupCount}`);
  });

  it("Bucket 6D: rejects nonexistent nonsense queries and hallucinated Gemini candidates", async () => {
    const nonsense = await executeDiscoveryPipeline(
      { query: "zzxxyyqq9988 plughxyzzy frobozz99", contentType: "ALL", page: 1, limit: 10 },
      env,
      offlineMockFetch
    );
    assert.strictEqual(nonsense.resolvedCount, 0);
    assert.strictEqual(nonsense.items.length, 0);

    // Anti-hallucination trap: mocked Gemini suggests a nonexistent title, unverified anywhere
    const hallucinationFetch: typeof fetch = async (input) => {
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
                          canonicalTitle: "Made Up Phantom Blockbuster Xyzzy 2027",
                          approximateYear: 2027,
                          expectedMediaType: "MOVIE",
                          confidenceScore: 0.99,
                          matchReason: "Invented phantom movie."
                        }
                      ])
                    }
                  ]
                }
              }
            ]
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return offlineMockFetch(input);
    };

    const antiHallucination = await executeDiscoveryPipeline(
      { query: "zzxxyyqq9988 frobozz plughxyzzy", contentType: "MOVIES", page: 1, limit: 10 },
      { DB: db, GEMINI_API_KEY: "mock-key-for-trap" },
      hallucinationFetch
    );
    assert.notStrictEqual(antiHallucination.mode, "AI_ENHANCED");
    assert.strictEqual(antiHallucination.items.length, 0);
  });
});
