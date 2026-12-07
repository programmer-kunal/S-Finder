import type { ContentType, DiscoverResponse } from "../src/types";

interface LiveBenchmarkCase {
  id: string;
  query: string;
  contentType: ContentType;
  expectedAnyTitles: string[];
}

const ENDPOINT = "https://sfinder-backend.kunalbhai137.workers.dev/api/v1/discover";
const DELAY_MS = 4500;

const LIVE_QUERIES: LiveBenchmarkCase[] = [
  {
    id: "L01",
    query: "Breaking Bad",
    contentType: "ALL",
    expectedAnyTitles: ["Breaking Bad"]
  },
  {
    id: "L02",
    query: "KGF",
    contentType: "ALL",
    expectedAnyTitles: ["KGF: Chapter 1", "KGF: Chapter 2", "K.G.F"]
  },
  {
    id: "L03",
    query: "muje ek dhamekdar movie chahiye",
    contentType: "MOVIES",
    expectedAnyTitles: ["RRR", "KGF: Chapter 1", "KGF: Chapter 2", "Pathaan", "Jawan", "War", "Pushpa: The Rise", "Dangal"]
  },
  {
    id: "L04",
    query: "90s romantic bollywood",
    contentType: "MOVIES",
    expectedAnyTitles: ["Dilwale Dulhania Le Jayenge", "Kuch Kuch Hota Hai", "Dil To Pagal Hai", "Hum Aapke Hain Koun..!"]
  },
  {
    id: "L05",
    query: "malayalam thriller drama",
    contentType: "MOVIES",
    expectedAnyTitles: ["Drishyam", "Kumbalangi Nights"]
  },
  {
    id: "L06",
    query: "korean romance drama",
    contentType: "ALL",
    expectedAnyTitles: ["Crash Landing on You", "Guardian: The Lonely and Great God", "Goblin", "Queen of Tears"]
  },
  {
    id: "L07",
    query: "anime adventure",
    contentType: "ALL",
    expectedAnyTitles: ["Fullmetal Alchemist: Brotherhood", "Suzume", "Spirited Away", "Demon Slayer: Kimetsu no Yaiba", "Attack on Titan", "One Piece"]
  },
  {
    id: "L08",
    query: "mind bending sci-fi thriller",
    contentType: "ALL",
    expectedAnyTitles: ["Inception", "Dark", "Interstellar", "Severance", "Black Mirror"]
  },
  {
    id: "L09",
    query: "enemies to lovers",
    contentType: "ALL",
    expectedAnyTitles: ["The Hating Game", "Pride and Prejudice", "Bridgerton", "Star-Crossed", "Romeo + Juliet"]
  },
  {
    id: "L10",
    query: "time loop thriller movie with unexpected plot twists",
    contentType: "MOVIES",
    expectedAnyTitles: ["Edge of Tomorrow", "Looper", "Predestination", "Triangle", "Source Code", "12 Monkeys", "Maanaadu"]
  }
];

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function findExpectedRank(items: DiscoverResponse["items"], expectedTitles: string[]): number | null {
  const normalizedExpected = expectedTitles.map(normalizeTitle);
  for (let i = 0; i < items.length; i++) {
    const normalizedItem = normalizeTitle(items[i].title);
    const matched = normalizedExpected.some(
      exp => normalizedItem === exp || normalizedItem.includes(exp) || exp.includes(normalizedItem)
    );
    if (matched) {
      return i + 1;
    }
  }
  return null;
}

async function runLiveBenchmark(): Promise<void> {
  console.log(`Running S Finder Live Benchmark against ${ENDPOINT}`);
  console.log(`Queries: ${LIVE_QUERIES.length} | Throttle: ${DELAY_MS}ms between requests (~13.3 req/min)\n`);

  const rows: Array<{
    id: string;
    query: string;
    mode: string;
    latencyMs: number;
    hitRank: number | null;
    posterPct: number;
    top3: string;
  }> = [];

  for (let i = 0; i < LIVE_QUERIES.length; i++) {
    const tc = LIVE_QUERIES[i];
    if (i > 0) {
      await sleep(DELAY_MS);
    }

    const startedAt = Date.now();
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: tc.query,
        contentType: tc.contentType,
        page: 1,
        limit: 10
      })
    });
    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      rows.push({
        id: tc.id,
        query: tc.query,
        mode: `HTTP_${response.status}`,
        latencyMs,
        hitRank: null,
        posterPct: 0,
        top3: errorBody.slice(0, 80).replace(/\|/g, "/") || "Error"
      });
      continue;
    }

    const payload = (await response.json()) as DiscoverResponse;
    const items = Array.isArray(payload.items) ? payload.items : [];
    const hitRank = findExpectedRank(items, tc.expectedAnyTitles);
    const withPoster = items.filter(item => typeof item.posterUrl === "string" && item.posterUrl.startsWith("https://")).length;
    const posterPct = items.length > 0 ? (withPoster / items.length) * 100 : 0;
    const top3 = items
      .slice(0, 3)
      .map(item => item.title.replace(/\|/g, "/"))
      .join(", ");

    rows.push({
      id: tc.id,
      query: tc.query,
      mode: payload.mode ?? "UNKNOWN",
      latencyMs,
      hitRank,
      posterPct,
      top3: top3 || "(none)"
    });
  }

  console.log("| ID | Query | Mode | Latency (ms) | Hit Rank | Poster % | Top-3 Titles |");
  console.log("| --- | --- | --- | ---: | ---: | ---: | --- |");
  for (const row of rows) {
    const rankLabel = row.hitRank === null ? "-" : `#${row.hitRank}`;
    console.log(
      `| ${row.id} | ${row.query} | ${row.mode} | ${row.latencyMs} | ${rankLabel} | ${row.posterPct.toFixed(0)}% | ${row.top3} |`
    );
  }

  const mrr5 =
    rows.reduce((sum, row) => sum + (row.hitRank !== null && row.hitRank <= 5 ? 1 / row.hitRank : 0), 0) /
    rows.length;
  const top5Hits = rows.filter(row => row.hitRank !== null && row.hitRank <= 5).length;
  const avgLatency = rows.reduce((sum, row) => sum + row.latencyMs, 0) / rows.length;
  const avgPosterPct = rows.reduce((sum, row) => sum + row.posterPct, 0) / rows.length;

  console.log(
    `\nSummary: Queries=${rows.length} | MRR@5=${mrr5.toFixed(3)} | Top-5 Hit Rate=${top5Hits}/${rows.length} | Avg Latency=${Math.round(avgLatency)}ms | Avg Poster %=${avgPosterPct.toFixed(1)}%`
  );
}

runLiveBenchmark().catch(err => {
  console.error("Live benchmark failed:", err);
  process.exitCode = 1;
});
