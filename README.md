# S Finder — Discover What To Watch

[![Platform](https://img.shields.io/badge/Platform-Android%208.0%2B%20(API%2026%E2%80%9336)-3DDC84.svg?style=flat&logo=android&logoColor=white)](https://www.android.com/)
[![Language](https://img.shields.io/badge/Language-Kotlin%202.2.10%20%7C%20TypeScript%205.x-blue.svg?style=flat&logo=kotlin&logoColor=white)](https://kotlinlang.org/)
[![UI Toolkit](https://img.shields.io/badge/UI-Jetpack%20Compose%20%28Material%203%29-4285F4.svg?style=flat&logo=jetpackcompose&logoColor=white)](https://developer.android.com/jetpack/compose)
[![Backend](https://img.shields.io/badge/Backend-Cloudflare%20Workers%20%2B%20D1%20SQLite%20FTS5-F38020.svg?style=flat&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![AI Engine](https://img.shields.io/badge/AI-Google%20Gemini%203.1%20Flash--Lite-8E75C2.svg?style=flat&logo=google&logoColor=white)](https://ai.google.dev/)
[![Catalog](https://img.shields.io/badge/Catalog-D1%20(6%2C089%2B)%20%2B%20Live%20Web%20Federation-0052CC.svg?style=flat)](https://www.tvmaze.com/)
[![Status](https://img.shields.io/badge/Status-Production%20v1.1%20(VersionCode%202)-success.svg?style=flat)]()
[![Privacy](https://img.shields.io/badge/Privacy-Zero%20Account%20%7C%20No%20Tracking-2ea44f.svg?style=flat)](https://programmer-kunal.github.io/S-Finder/privacy/)

**S Finder** is a native Android entertainment-discovery application engineered by **KAVTORS** to solve the universal dilemma of modern streaming: *"I remember the story, but I cannot remember the title."*

Traditional entertainment apps require users to know the exact title, director, or actor. S Finder empowers users to search using **natural-language story descriptions, remembered plot points, emotional moods, character relationships, cinematic tropes, colloquial Hindi/Hinglish expressions, or imperfectly typed queries**. Powered by a hybrid search architecture uniting **Cloudflare D1 SQLite FTS5 full-text indexing (BM25 scoring)** and **Google Gemini AI semantic query analysis**, S Finder delivers instant, grounded movie and TV recommendations with tailored match explanations.

---

## Table of Contents

1. [App Screenshots](#app-screenshots)
2. [Executive Overview & Value Proposition (USP)](#executive-overview--value-proposition-usp)
3. [Current Production State & Verified Artifacts](#current-production-state--verified-artifacts)
4. [Technology Stack](#technology-stack)
5. [System Architecture & Data Flow](#system-architecture--data-flow)
6. [Discovery Intelligence & Query Engine](#discovery-intelligence--query-engine)
7. [Database Schema & Search Indexing (Cloudflare D1)](#database-schema--search-indexing-cloudflare-d1)
8. [Backend API Contracts & Specifications](#backend-api-contracts--specifications)
9. [Android Client Architecture & Midnight Cinema Design System](#android-client-architecture--midnight-cinema-design-system)
10. [Test Suites & Hardware Verification](#test-suites--hardware-verification)
11. [Project Directory Structure](#project-directory-structure)
12. [Getting Started & Local Development](#getting-started--local-development)
13. [Security, Credentials & Release Guardrails](#security-credentials--release-guardrails)
14. [Future Roadmap & Planned Milestones](#future-roadmap--planned-milestones)
15. [AI Prompt Engineering Guide (Using this README with Gemini)](#ai-prompt-engineering-guide-using-this-readme-with-gemini)
16. [Attribution & License](#attribution--license)

---

## App Screenshots

| Branded Splash Screen | Home & Discovery Screen | Natural Language & Hinglish |
| :---: | :---: | :---: |
| <img src="screenshots/Splash%20Screen.jpeg" width="250" alt="S Finder Splash Screen" /> | <img src="screenshots/Home%20Screen.jpeg" width="250" alt="Home Screen" /> | <img src="screenshots/DiscoverInOwnLanguage.jpeg" width="250" alt="Multilingual Discovery" /> |
| *Midnight Cinema launch screen with official uncropped emblem, tagline & brand credit* | *Exploration interface with category chips, suggestions & responsive search bar* | *Natural language plot recall, emotional cues & colloquial Hinglish query handling* |

| AI-Powered Search Results | Interactive Filter Dialog | Filtered Results & Pagination |
| :---: | :---: | :---: |
| <img src="screenshots/DiscoverResult.jpeg" width="250" alt="Search Results" /> | <img src="screenshots/Filters.jpeg" width="250" alt="Filters Dialog" /> | <img src="screenshots/FiltersResult.jpeg" width="250" alt="Filtered Results" /> |
| *Semantic match explanations, genre badges, community ratings & release years* | *Granular multi-criteria filtering by Media Type (Movies/Series), Genre & Country* | *State-preserving "Load More Results" pagination with infinite scroll* |

---

## Executive Overview & Value Proposition (USP)

### 1. The Core Problem
Modern viewers consume entertainment across dozens of streaming platforms (Netflix, Prime Video, Disney+, Apple TV+, regional OTTs). Viewers frequently recall distinct narrative fragments:
* *"That series about plane crash survivors stranded on a mysterious island with supernatural smoke monsters."*
* *"A movie where the detective has short-term memory loss and tattoos clues on his body."*
* *"Mujhe ek dhamakedar romantic movie chahiye jisme unexpected twist ho."*
* *"Enemies to lovers fantasy high school drama."*

Standard search engines and OTT native searches fail because they rely on exact substring matching against titles or primary actor names. They cannot parse narrative intent, story premises, or bilingual conversational input.

### 2. The S Finder Solution
S Finder acts as a personal **Cinematic Concierge**:
* **Semantic Plot Retrieval**: Converts conversational descriptions into high-dimensional semantic search vectors and structured SQLite FTS5 queries.
* **Grounded Catalog Verification**: AI suggestions are strictly validated against verified catalog records. Hallucinated or non-existent titles are discarded before results reach the client.
* **Bilingual & Hinglish Support**: Normalizes colloquial Hindi and Hinglish phrases (e.g., *dhamakedar*, *pyar*, *dushman*, *chahiye*, *baar baar reliving past*), mapping them to grounded cinematic concepts without requiring the user to switch keyboards.
* **Typo Tolerance**: Seamlessly recovers from character transpositions, phonetic approximations, and spelling slips across both titles and plot terms (e.g., *acton movi*, *romentic*, *time loopp*).
* **Intent-Aware Media Enforcement**: When a user specifies *"movie"* or *"film"*, the engine prioritizes films and prevents TV series from occupying top ranks merely due to incidental keyword overlap.
* **Zero Account Friction**: No login, no password, no tracking, and no personal data harvesting.

---

## Current Production State & Verified Artifacts

This repository represents the **v1.1 (VersionCode 2)** production release submitted to **Google Play Production** and verified across live Cloudflare edge federation and connected Android 16 hardware.

| Component / Artifact | Active Production State | Verification Details |
| :--- | :--- | :--- |
| **Android Production AAB** | **`S-Finder-v2.aab` (v1.1)** | **SHA-256:** `1A92FE39235CECB27C05BCE65D2338B52032EFEAADD9A6FBB815B9DF2F57EA33`<br>**Size:** 9,023,157 bytes (8.60 MB)<br>**VersionCode:** `2`, **VersionName:** `"1.1"`, **Package:** `com.kunal.sfinder`<br>**Status:** Signed with production upload key (`sfinder-upload.jks`) & submitted to Google Play Production. |
| **Android Baseline AAB** | **`S-Finder-v1.aab` (v1.0)** | **SHA-256:** `ED018045A6AAA6DBEF6CADB93A8D29D645557EC69D317763A4970CF1442B51C5`<br>**Size:** 9,022,857 bytes (8.60 MB)<br>**VersionCode:** `1`, **VersionName:** `"1.0"` — Locked archival release baseline. |
| **Cloudflare Worker** | **Active Version `6609738a`** | **Deployment ID:** `6609738a-4ef4-4b77-8c5e-d8b62fb2bce1`<br>**Cache Namespace:** `v5ca`<br>**Cron Schedule:** `0 3 * * SUN` (weekly bounded freshness)<br>**Base URL:** `https://sfinder-backend.kunalbhai137.workers.dev` |
| **Cloudflare D1 Database** | **`sfinder-catalog`** | **Database ID:** `8d61fbac-08ab-404c-a005-27eda4e574ed`<br>**Baseline Items:** 6,089 verified records (including 401 2020–2026 titles: 170 movies, 231 series) + automatic auto-trope `ctx.waitUntil` web caching<br>**Data Integrity:** `count_invalid_json = 0` (100% syntactically valid JSON arrays)<br>**Index:** Full FTS5 BM25 rowid-synchronized index. |
| **Target Physical Devices** | **Xiaomi POCO F6 & Samsung Tab A9** | **Models:** `24069PC21I` (POCO F6) & `SM-X115` (Galaxy Tab A9), **OS:** Android 16 (API 36)<br>**Testing:** Passed on-device instrumentation, full-card UI, pagination, and multilingual live smoke tests. |
| **Public Privacy Policy** | **GitHub Pages** | **URL:** [`https://programmer-kunal.github.io/S-Finder/privacy/`](https://programmer-kunal.github.io/S-Finder/privacy/)<br>**Source:** `main` branch, `/docs` directory. Mobile-responsive HTML5. |
| **GitHub Repository** | **`S-Finder`** | **URL:** [`https://github.com/programmer-kunal/S-Finder`](https://github.com/programmer-kunal/S-Finder)<br>**Branch:** `main`, **Clean State:** Zero secrets, zero binaries committed. |

---

## Technology Stack

### 1. Android Client (Native Mobile)
* **Programming Language**: Kotlin `2.2.10`
* **UI Toolkit**: Jetpack Compose (Compose BOM `2026.02.01`, Material 3 `1.3.x`)
* **Architecture Pattern**: MVVM (Model-View-ViewModel) with unidirectional data flow (UDF)
* **Asynchronous Concurrency**: Kotlin Coroutines & `StateFlow`
* **Lifecycle Management**: AndroidX Lifecycle Runtime KTX `2.10.0`, Activity Compose `1.13.0`
* **System Integration**: Edge-to-Edge (`enableEdgeToEdge`), Inset padding (`statusBarsPadding`, `navigationBarsPadding`)
* **Target SDK**: Compile SDK `36` (Android 16), Target SDK `36`, Minimum SDK `26` (Android 8.0 Oreo)
* **Testing Frameworks**: JUnit `4.13.2`, AndroidX Test Runner `1.3.0`, AndroidX Espresso Core `3.7.0`, Compose UI Test JUnit4

### 2. Backend & Cloud Infrastructure
* **Serverless Compute**: Cloudflare Workers (TypeScript, Node.js compatibility layer enabled)
* **Edge Database**: Cloudflare D1 (Serverless distributed SQLite with native FTS5 extension)
* **AI & Machine Learning**: Google Gemini API (`gemini-3.1-flash-lite`) via Google AI Studio API
* **Catalog Ingestion & Ground Truth**:
  * **Cloudflare D1 Custom Catalog**: Local FTS5-indexed catalog prioritizing custom additions (`CUSTOM`/`MANUAL`) and high-confidence hits (< 50ms).
  * **Wikipedia MediaWiki & REST Summary API (`src/wikipedia.ts`)**: Real-time plot synopses, release years, and verified poster artwork for global movies and regional/Bollywood films.
  * **TVmaze REST API**: Live television metadata, episode scheduling, and high-resolution posters (CC BY-SA 4.0)
  * **Wikidata Knowledge Graph**: Structured feature-film metadata, release dates, and entities (CC0)
* **HTTP & Edge Protection**: In-memory sliding-window rate limiter (15 requests/minute per client IP), standard CORS headers, secure header sanitization
* **Backend Testing**: Node.js test runner with TypeScript execution (**260 passing tests across 46 suites**)

### 3. Build & Tooling Systems
* **Build System**: Gradle `9.3.1` with Kotlin DSL (`build.gradle.kts`) and Gradle Version Catalogs (`libs.versions.toml`)
* **Android Gradle Plugin (AGP)**: `9.1.1`
* **Cloudflare Tooling**: Wrangler CLI `3.x`
* **Bundle Optimization**: Proguard / R8 release optimization rules configured

---

## System Architecture & Data Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           ANDROID CLIENT (Jetpack Compose)                      │
│                                                                                 │
│   ┌─────────────────────┐   ┌──────────────────────┐   ┌────────────────────┐   │
│   │   SearchInputBar    │   │     CategoryTabs     │   │    FilterDialog    │   │
│   │ (Debounced queries) │   │ (Movies/Series/All)  │   │  (Genre & Country) │   │
│   └──────────┬──────────┘   └──────────┬───────────┘   └─────────┬──────────┘   │
│              │                         │                         │              │
│              ▼                         ▼                         ▼              │
│   ┌─────────────────────────────────────────────────────────────────────────┐   │
│   │                    AiDiscoveryApiClient (HTTP / TLS 1.3)                │   │
│   └────────────────────────────────────┬────────────────────────────────────┘   │
└────────────────────────────────────────┼────────────────────────────────────────┘
                                         │ POST /api/v1/discover
                                         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    CLOUDFLARE WORKER BACKEND (sfinder-backend)                  │
│                                                                                 │
│   1. Security & Edge Gate: CORS Validation + In-Memory Rate Limiter (15 req/min)│
│   2. Query Analysis Layer (analyzeQuery):                                       │
│      ├── Language Detection: Devanagari Unicode / Hinglish Latin regex          │
│      ├── Conversational Cleaning: Strips filler words (mujhe, chahiye, etc.)    │
│      ├── Typo Normalization: Levenshtein distance recovery (loopp -> loop)      │
│      └── Media-Type Intent Classifier: Explicit movie vs. series enforcement    │
│                                                                                 │
│   3. Hybrid D1-First + Multi-Source Web Federation (`src/pipeline.ts`):          │
│      ├── Stage 1 (D1 First): FTS5 BM25 search + `isHighConfidenceD1Match()`     │
│      ├── Stage 2 (Parallel Federation): `Promise.allSettled` across             │
│      │   Google Gemini 3.1 + Wikipedia (`src/wikipedia.ts`) + TVmaze + Wikidata │
│      ├── Cross-Lingual Relevance (`src/relevance.ts`): Hinglish & semantic      │
│      │   keyword grounding (`THEME_TO_GENRE_MAP` + `candidate.searchKeywords`)    │
│      ├── Smart Deduplication (`src/deduplicator.ts`): Title normalization &     │
│      │   ±1-year matching preserving D1 priority & merging missing artwork      │
│      ├── Unified Cumulative Pagination: Non-overlapping offset slicing across   │
│      │   D1 + live federated results (`totalCount`, `hasMore`)                  │
│      └── Non-Blocking Caching: `ctx.waitUntil` auto-caches new web items to D1  │
└───────────────────┬─────────────────────────────────────────┬───────────────────┘
                    │                                         │
                    ▼                                         ▼
   ┌────────────────────────────────┐        ┌────────────────────────────────┐
   │     Cloudflare D1 Database     │        │ Wikipedia, TVmaze & Wikidata   │
   │  - catalog_items (6,089+ rows) │        │  - Real-time plot & posters    │
   │  - catalog_fts (FTS5 index)    │        │  - Global & Bollywood movies   │
   │  - Background auto-caching     │        │  - Grounded fallback search    │
   └────────────────────────────────┘        └────────────────────────────────┘
```

---

## Discovery Intelligence & Query Engine

S Finder's core intelligence resides in `sfinder-backend/src/catalog/language.ts`, `tropes.ts`, and `discoveryEngine.ts`. The engine processes queries through a deterministic 9-stage pipeline:

### 1. Direct Catalog Query Evaluation (`isDirectCatalogQuery`)
Queries under 60 characters without conversational prefixes (*"i'm in the mood"*, *"show about"*) or multi-sentence punctuation bypass heavy semantic decomposition and execute fast-path BM25 exact title lookups.

### 2. Devanagari & Hinglish Language Detection
* Scans text for Devanagari Unicode code points (`U+0900` to `U+097F`).
* Identifies Latin-transliterated Hinglish patterns.

### 3. Conversational Stop-Word Pruning
Removes colloquial conversational filler words that dilute keyword density:
* **Hinglish**: `mujhe`, `ek`, `chahiye`, `batao`, `dikhao`, `koi`, `wali`, `jisme`, `apni`, `hona`, `lagta`, etc.
* **Devanagari**: `मुझे`, `एक`, `चाहिए`, `बताओ`, `दिखाओ`, `कोई`, `वाली`, `जिसमें`, `कहानी`, आदि।

### 4. Typo Tolerance & Transposition Recovery (`TYPO_MAP` & `levenshtein.ts`)
* Automated dictionary mapping: `acton` $\rightarrow$ `action`, `movi` $\rightarrow$ `movie`, `romentic` $\rightarrow$ `romantic`, `loopp` $\rightarrow$ `loop`, `krne` $\rightarrow$ `karne`, `filam` $\rightarrow$ `film`, `suspens` $\rightarrow$ `suspense`, `comdy` $\rightarrow$ `comedy`.
* Single-token Levenshtein edit distance recovery with length-dependent thresholds:
  * Words $\le 4$ chars: exact match only.
  * Words $5\text{--}7$ chars: edit distance $\le 1$.
  * Words $\ge 8$ chars: edit distance $\le 2$.

### 5. Concept & Trope Grounding (`CONCEPT_MAP`)
Translates colloquial expressions into grounded catalog concepts:
* `dhamakedar` / `धमाकेदार` $\rightarrow$ `["action", "explosive", "thriller"]`
* `pyar` / `प्यार` $\rightarrow$ `["love", "romance", "lovers"]`
* `dushman` / `दुश्मन` $\rightarrow$ `["enemies", "enemy", "rivals", "rivalry"]`
* `achanak` / `अचानक` $\rightarrow$ `["unexpected", "sudden", "twist"]`
* `majedar` / `मजेदार` $\rightarrow$ `["funny", "comedy", "sitcom"]`
* `baar baar` / `बार-बार` $\rightarrow$ `["time loop", "reliving", "repeat"]`

### 6. Media-Type Intent Enforcement
When a user asks: *"I want a movie where enemies fall in love"* or *"mujhe action movie chahiye"*:
* The classifier extracts `inferredContentType = "MOVIE"`.
* The search engine applies a $+40.0$ SQL ranking boost to matching movies and penalizes TV series, ensuring films occupy the top results.

### 7. Temporal & Decade Alignment (`extractDecade`)
Detects decade references (e.g., *"90s sitcom"*, *"80s sci-fi"*):
* Exact decade match: $+150.0$ boost.
* 3-year boundary overlap (e.g., series starting in 1988–1989 that ran through the 90s): $+100.0$ boost.
* Conflicting decade: $-400.0$ penalty.

### 8. Specialized Premise Heuristics
* **Time Loop / Reliving Past**: Rewards genuine speculative/sci-fi premises (*Being Erica*, *Tru Calling*, *Day Break*) with $+160.0$ and penalizes unrelated docudramas that use "relive" as a metaphor.
* **Romance Guard**: Requires positive Romance genre evidence for romantic twist queries, preventing non-romance films (*The Hobbit*) from ranking #1 merely due to an incidental title keyword like *"Unexpected"*.

### 9. Google Gemini AI + Hybrid Multi-Source Federation (`pipeline.ts`, `wikipedia.ts`, `deduplicator.ts`, `relevance.ts`)
S Finder pairs local D1 speed with live internet breadth through a two-tier federated pipeline (`src/pipeline.ts`):
* **High-Confidence D1 Classification (`discoveryEngine.ts`)**: `isHighConfidenceD1Match()` distinguishes curated custom items (`CUSTOM`/`MANUAL`), exact/prefix titles, and multi-token trope matches from weak single-keyword synopsis hits—ensuring descriptive queries never short-circuit on generic D1 matches.
* **Parallel Real-Time Web Federation (`src/wikipedia.ts`, `tvmaze.ts`, `wikidata.ts`)**: When D1 needs supplementation, `executeDiscoveryPipeline` fans out concurrently across Google Gemini (`gemini-3.1-flash-lite`), Wikipedia MediaWiki search & REST Summary APIs (with strict `isEntertainmentPage` actor/discography filtering and 2,500ms `AbortController` timeouts), TVmaze, and Wikidata.
* **Cross-Lingual Hinglish Grounding (`src/relevance.ts`)**: `THEME_TO_GENRE_MAP` maps colloquial Hindi/Hinglish intent (*dhamekdar*, *dhamakedar*, *masala*, *zabardast*, *romanchak*, *pyar*, *prem*, *ishq*, *bhoot*, *daravani*, *dosti*) to canonical genres, while `evaluateSemanticRelevance()` cross-checks Gemini's English `candidate.searchKeywords` against catalog genres so non-English queries pass grounding cleanly.
* **Zero-Duplicate Merging (`src/deduplicator.ts`)**: `Deduplicator.mergeAndDeduplicate()` strips Wikipedia disambiguation suffixes (`(film)`, `(2021 film)`, `(TV series)`), normalizes titles, matches release years within a $\pm 1$-year tolerance, preserves D1 precedence, and enriches records with missing `posterUrl`, `rating`, and dynamic query-grounded `matchExplanation` text.
* **Unified Cumulative Pagination & Background Auto-Caching**: D1 fetches cumulatively (`page * limit`) before deduplication and offset slicing (`startIndex = (page - 1) * limit`), preventing repeated items or double-offset gaps across pages while `ctx.waitUntil` asynchronously caches newly discovered external items into D1.
* **Resilience**: If Gemini times out (16s limit) or reaches quota, the engine seamlessly merges D1 results with live Wikipedia, TVmaze, and Wikidata fallback searches.

---

## Database Schema & Search Indexing (Cloudflare D1)

S Finder's catalog is hosted on Cloudflare D1 (Database ID: `8d61fbac-08ab-404c-a005-27eda4e574ed`), driven by migration `0003_explicit_integer_primary_key.sql`.

### 1. Primary Catalog Table: `catalog_items`
```sql
CREATE TABLE catalog_items (
    item_id INTEGER PRIMARY KEY AUTOINCREMENT, -- Permanent internal row identity
    id TEXT NOT NULL UNIQUE,                   -- Provider-prefixed ID (e.g., 'tvmaze-1', 'wikidata-Q150804')
    provider TEXT NOT NULL,                    -- Source provider ('tvmaze', 'wikidata')
    provider_id TEXT NOT NULL,                 -- Remote ID in source provider
    media_type TEXT NOT NULL,                  -- 'MOVIE' or 'SERIES'
    title TEXT NOT NULL,                       -- Official display title
    original_title TEXT,                       -- Foreign / native language title
    normalized_title TEXT NOT NULL,            -- Lowercase alphanumeric title for B-tree prefix searches
    release_year INTEGER,                      -- Premier / release year
    genres_json TEXT NOT NULL DEFAULT '[]',    -- JSON array of verified genres (e.g., ["Drama","Sci-Fi"])
    primary_genre TEXT,                        -- Primary genre for indexed B-tree filtering
    countries_json TEXT NOT NULL DEFAULT '[]', -- JSON array of country names
    primary_country TEXT,                      -- Primary country of origin
    synopsis TEXT,                             -- Clean plot synopsis
    rating REAL,                               -- 0.0 to 10.0 community rating
    vote_count INTEGER,                        -- Total review votes
    popularity_score REAL,                     -- Weighted popularity metric
    poster_url TEXT,                           -- HTTPS image URL
    catalog_source TEXT NOT NULL,              -- Attribution text
    trope_tags TEXT,                           -- Comma-separated narrative tropes
    provider_updated_at INTEGER,               -- Upstream timestamp
    indexed_at INTEGER NOT NULL                -- Local indexing timestamp
);
```

### 2. Secondary B-Tree Indexes
```sql
CREATE UNIQUE INDEX idx_catalog_provider_id ON catalog_items(provider, provider_id);
CREATE INDEX idx_catalog_media_type ON catalog_items(media_type);
CREATE INDEX idx_catalog_normalized_title ON catalog_items(normalized_title);
CREATE INDEX idx_catalog_year ON catalog_items(release_year);
CREATE INDEX idx_catalog_rating ON catalog_items(rating DESC);
CREATE INDEX idx_catalog_primary_genre ON catalog_items(primary_genre);
CREATE INDEX idx_catalog_primary_country ON catalog_items(primary_country);
```

### 3. Full-Text Search Virtual Table: `catalog_fts` (FTS5)
```sql
CREATE VIRTUAL TABLE catalog_fts USING fts5(
    id UNINDEXED,   -- Catalog unique text ID
    title,          -- Weight: 10.0
    aliases,        -- Weight: 5.0 (original_title)
    synopsis,       -- Weight: 3.0
    genres,         -- Weight: 2.0
    trope_tags,     -- Weight: 4.0
    tokenize = 'porter unicode61'
);
```

### 4. Rowid-Synchronized FTS Triggers
To guarantee that the full-text search index never drifts from the primary table, SQLite triggers synchronize inserts, updates, and deletes automatically using `item_id`:
```sql
-- Insert Trigger
CREATE TRIGGER trg_catalog_ai AFTER INSERT ON catalog_items BEGIN
    INSERT INTO catalog_fts(rowid, id, title, aliases, synopsis, genres, trope_tags)
    VALUES (new.item_id, new.id, new.title, COALESCE(new.original_title, ''),
            COALESCE(new.synopsis, ''), COALESCE(new.genres_json, ''), COALESCE(new.trope_tags, ''));
END;

-- Delete Trigger
CREATE TRIGGER trg_catalog_ad AFTER DELETE ON catalog_items BEGIN
    DELETE FROM catalog_fts WHERE rowid = old.item_id;
END;

-- Update Trigger
CREATE TRIGGER trg_catalog_au AFTER UPDATE ON catalog_items BEGIN
    DELETE FROM catalog_fts WHERE rowid = old.item_id;
    INSERT INTO catalog_fts(rowid, id, title, aliases, synopsis, genres, trope_tags)
    VALUES (new.item_id, new.id, new.title, COALESCE(new.original_title, ''),
            COALESCE(new.synopsis, ''), COALESCE(new.genres_json, ''), COALESCE(new.trope_tags, ''));
END;
```

---

## Backend API Contracts & Specifications

The production backend is hosted at `https://sfinder-backend.kunalbhai137.workers.dev`.

### 1. `POST /api/v1/discover` (Primary Discovery Route)

#### Request Headers
```http
Content-Type: application/json
Accept: application/json
X-SFinder-Client: Android-1.0
User-Agent: SFinder-Android/1.0
```

#### Request JSON Body
```json
{
  "query": "plane crash survivors stranded on a mysterious island",
  "category": "ALL",
  "contentType": "ALL",
  "genre": "ANY",
  "country": "ANY",
  "page": 1,
  "limit": 20,
  "clientVersion": "1.0.0"
}
```

| Field | Type | Description |
| :--- | :--- | :--- |
| `query` | `string` | **Required**. Natural language description, title, or plot prompt (1–1000 characters). |
| `category` | `string` | Target category: `"ALL"`, `"MOVIES"`, `"TV_SERIES"`. |
| `contentType`| `string` | Content type filter: `"ALL"`, `"MOVIES"`, `"SERIES"`. Takes priority over query text. |
| `genre` | `string` | Optional genre constraint (e.g., `"Sci-Fi"`, `"Drama"`). Pass `"ANY"` to disable. |
| `country` | `string` | Optional country of origin (e.g., `"United States"`, `"India"`). Pass `"ANY"` to disable. |
| `page` | `number` | Page number for pagination (starts at `1`). |
| `limit` | `number` | Items per page (default: `20`, maximum: `100`). |
| `clientVersion` | `string` | Client build identifier for telemetry. |

#### Response JSON Body (Success - 200 OK)
```json
{
  "mode": "AI_ENHANCED",
  "query": "plane crash survivors stranded on a mysterious island",
  "resolvedCount": 1,
  "totalCount": 14,
  "page": 1,
  "limit": 20,
  "hasMore": false,
  "fallbackUsed": false,
  "disclaimer": "AI semantic ranking enabled.",
  "items": [
    {
      "id": "tvmaze-224",
      "title": "Lost",
      "originalTitle": null,
      "releaseYear": 2004,
      "mediaType": "TV_SERIES",
      "genres": ["Drama", "Mystery", "Science-Fiction"],
      "originalLanguage": "English",
      "countryOfOrigin": "United States",
      "countriesOfOrigin": ["United States"],
      "rating": 8.7,
      "voteCount": 3840,
      "synopsis": "The survivors of Oceanic Flight 815 find themselves stranded on an enigmatic island...",
      "posterUrl": "https://static.tvmaze.com/uploads/images/original_untouched/0/1376.jpg",
      "backdropUrl": null,
      "matchExplanation": "Matches the prompt about plane crash survivors facing mysteries on an isolated island.",
      "catalogSource": "Data provided by TVmaze (CC BY-SA 4.0)"
    }
  ]
}
```

### 2. `GET /health` (System Health Route)
Returns backend uptime, active worker model, and database status.
```json
{
  "status": "healthy",
  "service": "sfinder-backend",
  "timestamp": "2026-11-14T14:00:00.000Z",
  "configuredModel": "gemini-3.1-flash-lite",
  "catalog": "D1-FTS5-TVmaze-Wikidata"
}
```

### 3. `GET /privacy` (Machine-Readable AI Notice)
Returns data-processing practices and third-party AI provider disclosures.

---

## Android Client Architecture & Midnight Cinema Design System

### 1. UI Architecture
The Android client is architected as a single-activity Compose application (`MainActivity.kt`) adhering strictly to the **Midnight Cinema** design system.

* **Edge-to-Edge Execution**: Employs `enableEdgeToEdge()` with custom status bar and navigation bar insets to provide an immersive cinematic feel on modern edge-to-edge displays (including Android 15 and 16).
* **Crossfade Screen Transition**:
  * On cold boot, `rememberSaveable { mutableStateOf(savedInstanceState == null) }` launches the branded `SplashScreen`.
  * After a 1200ms non-blocking showcase, the UI smoothly transitions via a 350ms Compose `Crossfade` into `HomeScreen`.
  * Because the state is saved across configuration changes, the splash screen **never** reappears on device rotation, fold/unfold, or window resizing.
* **Non-Blocking Reliability**: The splash timer runs on a detached coroutine. Startup never blocks on network connectivity or API responses.

### 2. Midnight Cinema Design Palette (`Color.kt` & `Theme.kt`)

| Color Token | Hex Value | Semantic Role in UI |
| :--- | :--- | :--- |
| `CinemaBackground` | `#0B0B0D` | Deep obsidian cinema black background |
| `CinemaSurface` | `#19191C` | Rich charcoal for cards, dialogs, and navigation |
| `CinemaSurfaceElevated` | `#252529` | Elevated surface for input bars and active chips |
| `CinemaBorder` | `#35353A` | Subtle dividers and card outlines |
| `ChampagneGold` | `#D4AF65` | Primary brand accent, selection highlights, active buttons |
| `ChampagneGoldLight` | `#E8CB8D` | Accent highlights, match badge text, tagline |
| `ChampagneGoldMuted` | `0x26D4AF65` | 15% opacity gold tint for badge containers |
| `BurgundyAccent` | `#78303C` | Velvet burgundy supporting accent for subtle glows and tags |
| `BurgundySurface` | `#541B27` | Deep burgundy container background |
| `TextPrimary` | `#F5F0E8` | Warm cinematic ivory for titles and primary headers |
| `TextSecondary` | `#AAA49B` | Muted silver for synopses and metadata |
| `TextTertiary` | `#736F68` | Dimmed silver for brand credits and secondary attributions |

### 3. Core Android Components
* **`SplashScreen`**: Features the uncropped square logo (`ContentScale.Fit`), app name (`S Finder`), tagline (`Discover What To Watch`), and brand credit (`From KAVTORS`).
* **`HomeScreen` Unified Result List & Stable Pagination (`HomeScreen.kt`)**:
  * **Unified Full-Size Cards**: Removed the former compact-row split (`take(6)` / `drop(6)`), rendering full-size `EntertainmentCard` components for **all** results (items 1 through 20+ and across all loaded pages).
  * **Hoisted `LazyListState` & Stable Keys**: `resultsListState = rememberLazyListState()` is hoisted to `HomeScreen`, paired with explicit `LazyColumn` keys (`"results_header"`, `it.id`, `"load_more_footer"`, `"bottom_spacer"`). New Page 1 searches cleanly reset scroll to item `0`, while `"Load More Results"` appends pages in-place without jumping back to the top.
* **`SearchInputBar`**: Clearable text field with instant submit, keyboard action handling, and filter badge counter.
* **`CategoryTabs`**: Fluid horizontal pill selector switching between *All*, *Movies*, and *TV Series*.
* **`FilterDialog`**: Modal bottom sheet allowing granular selection of primary genres and countries of origin.
* **`EntertainmentCard`**: Cinematic card rendering movie/series posters, release year, media type badge, ratings, synopsis, and the tailored **AI Match Explanation**.
* **`SuggestionChipsSection`**: Curated discovery inspiration chips (*"Enemies to lovers"*, *"Time loop reliving past"*, *"Mind-bending sci-fi"*).

---

## Test Suites & Hardware Verification

The S Finder codebase maintains comprehensive automated test coverage across both Android client and backend modules.

### 1. Android JVM Unit Tests (35/35 Passing)
```bash
./gradlew testDebugUnitTest
```
* `AiDiscoveryApiClientTest` (6 tests) — Request serialization, header validation, error parsing, timeout handling.
* `AiCatalogRepositoryTest` (2 tests) — Repository mapping and domain flow emission.
* `ContentTypeAndFilterTest` (20 tests) — Media-type parsing, display name mapping, filter boundaries.
* `PaginationAndCompactListTest` (2 tests) — Multi-page state calculation and full `EntertainmentCard` data retention for items 7+ across pages.
* `QueryPreservationUnitTest` (4 tests) — Preservation of raw query text through submission.
* `ExampleUnitTest` (1 test) — Base unit sanity.

### 2. Android On-Device Instrumentation Tests (3/3 Passing)
Verified on physical hardware (**Xiaomi POCO F6** & **Samsung Galaxy Tab A9**, Android 16):
```bash
./gradlew connectedDebugAndroidTest
```
* `SplashScreenInstrumentationTest` $\rightarrow$ **PASS** (1.748s) — Validates visual hierarchy, uncropped logo, app title, tagline, and brand credit.
* `QueryPreservationInstrumentationTest` $\rightarrow$ **PASS** (2.642s) — Verifies un-truncated query submission without comma splitting.
* `PaginationLoadMoreInstrumentationTest` $\rightarrow$ **PASS** — Verifies "Load More Results" appends new pages in-place while retaining earlier results, renders full `EntertainmentCard` details beyond item #6, and terminates when `hasMore = false`.

### 3. Backend Test Suites (260/260 Passing across 46 Suites)
```bash
cd sfinder-backend && npm test
```
* Benchmark determinism and parity tests.
* Levenshtein typo tolerance and phonetic token matching.
* Hindi/Hinglish query normalization, Devanagari character handling, and cross-lingual `candidate.searchKeywords` grounding (`relevance.test.ts`).
* Media-type intent enforcement and false-positive suppression.
* Time-loop and romance trope precision benchmarks.
* Wikipedia resolver & disambiguation filtering (`wikipedia.test.ts`), cross-source deduplication (`deduplicator.test.ts`), and multi-page federation pagination (`federation.test.ts`).
* TVmaze and Wikidata live resolver latency and retry-with-backoff tests.
* D1 FTS5 rowid synchronization and trigger integrity checks.

---

## Project Directory Structure

```
S-Finder/
├── app/                                            # Native Android Application Module
│   ├── build.gradle.kts                            # Android build configuration & signing
│   ├── proguard-rules.pro                          # Code shrinking & obfuscation rules
│   ├── src/
│   │   ├── main/
│   │   │   ├── AndroidManifest.xml                 # App manifest & permissions
│   │   │   ├── java/com/kunal/sfinder/
│   │   │   │   ├── MainActivity.kt                 # Single Activity entry point & edge-to-edge
│   │   │   │   ├── data/
│   │   │   │   │   ├── preview/                    # Jetpack Compose preview mock data
│   │   │   │   │   ├── remote/ai/                  # Cloudflare Worker REST API client
│   │   │   │   │   │   ├── AiDiscoveryApiClient.kt
│   │   │   │   │   │   ├── AiDiscoveryExceptions.kt
│   │   │   │   │   │   └── AiDiscoveryResponse.kt
│   │   │   │   │   ├── remote/tvmaze/              # Supplemental TVmaze API client
│   │   │   │   │   └── repository/                 # Repository implementations
│   │   │   │   │       ├── AiCatalogRepository.kt
│   │   │   │   │       └── TvMazeCatalogRepository.kt
│   │   │   │   ├── domain/
│   │   │   │   │   ├── model/                      # Domain entities (SearchQuery, Item, etc.)
│   │   │   │   │   └── repository/                 # Repository interfaces
│   │   │   │   └── ui/
│   │   │   │       ├── components/                 # Reusable Compose UI elements
│   │   │   │       │   ├── CategoryTabs.kt
│   │   │   │       │   ├── EntertainmentCard.kt
│   │   │   │       │   ├── FilterDialog.kt
│   │   │   │       │   ├── SearchInputBar.kt
│   │   │   │       │   ├── StateViews.kt
│   │   │   │       │   └── SuggestionChipsSection.kt
│   │   │   │       ├── home/                       # HomeScreen Composable
│   │   │   │       ├── splash/                     # Branded SplashScreen Composable
│   │   │   │       └── theme/                      # Midnight Cinema Color, Theme & Typography
│   │   │   └── res/                                # Android resources (drawables, mipmaps, XML)
│   │   │       └── drawable-nodpi/
│   │   │           └── sfinder_splash_logo.jpg     # 1024x1024 uncompressed official emblem
│   │   ├── test/                                   # JVM Unit Tests (35 tests)
│   │   └── androidTest/                            # Connected Device Instrumentation Tests (3 tests)
├── docs/                                           # GitHub Pages Documentation & Privacy Webpage
│   ├── index.html                                  # Canonical redirect to privacy/
│   └── privacy/
│       └── index.html                              # Standalone HTML5 Midnight Cinema Privacy Policy
├── gradle/                                         # Gradle Wrapper & Version Catalogs
│   ├── libs.versions.toml                          # Centralized dependency catalog
│   └── wrapper/
├── screenshots/                                    # Verified Application UI Screenshot Gallery
│   ├── Splash Screen.jpeg
│   ├── Home Screen.jpeg
│   ├── DiscoverInOwnLanguage.jpeg
│   ├── DiscoverResult.jpeg
│   ├── Filters.jpeg
│   └── FiltersResult.jpeg
├── sfinder-backend/                                # Cloudflare Worker Backend Module
│   ├── wrangler.toml                               # Cloudflare deployment & D1 binding config
│   ├── package.json                                # Node dependencies & test scripts
│   ├── tsconfig.json                               # TypeScript compiler configuration
│   ├── .dev.vars.example                           # Template for local environment secrets
│   ├── migrations/                                 # D1 SQLite database migration scripts
│   │   ├── 0001_catalog_schema.sql
│   │   ├── 0002_fts_rowid_sync.sql
│   │   └── 0003_explicit_integer_primary_key.sql
│   ├── src/
│   │   ├── index.ts                                # Worker entry point, CORS & edge cache
│   │   ├── config.ts                               # Central configuration, budgets & timeouts
│   │   ├── types.ts                                # Backend TypeScript interfaces
│   │   ├── pipeline.ts                             # Hybrid D1-first + federated discovery & pagination
│   │   ├── deduplicator.ts                         # Cross-source title/year deduplication & merging
│   │   ├── wikipedia.ts                            # Wikipedia MediaWiki & REST summary resolver
│   │   ├── gemini.ts                               # Google Gemini API integration
│   │   ├── rateLimit.ts                            # In-memory sliding-window rate limiter
│   │   ├── relevance.ts                            # Cross-lingual & Hinglish semantic relevance evaluator
│   │   ├── tvmaze.ts                               # TVmaze resolver & filter matcher
│   │   ├── wikidata.ts                             # Wikidata SPARQL / API movie resolver
│   │   └── catalog/                                # D1 Database search engine
│   │       ├── catalogRepository.ts                # SQL queries, BM25 scoring & upserts
│   │       ├── discoveryEngine.ts                  # High-confidence classification & dynamic explanations
│   │       ├── language.ts                         # Multilingual & Hinglish normalization
│   │       ├── levenshtein.ts                      # Typo tolerance & edit distance
│   │       ├── tropes.ts                           # Trope extraction & FTS query building
│   │       └── types.ts                            # Catalog types & DB adapters
│   └── test/                                       # Backend unit & integration test suites (260 tests)
├── keystore.properties.example                     # Template for release signing configuration
├── .gitignore                                      # Comprehensive security & build exclusions
├── build.gradle.kts                                # Root Gradle build script
├── settings.gradle.kts                             # Project module inclusion
├── S-Finder-v1.aab                                 # Local archival baseline AAB (gitignored)
└── S-Finder-v2.aab                                 # Local Production v1.1 AAB (gitignored)
```

---

## Getting Started & Local Development

### 1. Prerequisites
* **Android Development**: Android Studio Ladybug (2024.2.1+) or newer, JDK 17 or 21, Android SDK API 36.
* **Backend Development**: Node.js `v18.0.0+`, npm `v9.0.0+`, Cloudflare Wrangler CLI.

### 2. Android Studio Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/programmer-kunal/S-Finder.git
   cd S-Finder
   ```
2. Open the project folder in Android Studio.
3. Allow Gradle to sync dependencies automatically.
4. Run the debug build on an emulator or connected physical Android device:
   ```bash
   ./gradlew installDebug
   ```

### 3. Backend Local Development
1. Navigate to the backend directory:
   ```bash
   cd sfinder-backend
   npm install
   ```
2. Copy the template environment variables:
   ```bash
   cp .dev.vars.example .dev.vars
   ```
3. Add your Google Gemini API key to `.dev.vars`:
   ```ini
   GEMINI_API_KEY=AIzaSyYourActualKeyHere
   ```
4. Start the local development server:
   ```bash
   npx wrangler dev
   ```
   The local discovery endpoint will be accessible at:
   `http://127.0.0.1:8787/api/v1/discover`

---

## Security, Credentials & Release Guardrails

To protect release integrity and prevent credential leaks, the repository enforces strict security protocols:

* **Strict Version-Control Exclusions (`.gitignore`)**:
  * Signing keystores (`*.jks`, `*.keystore`) and credentials (`keystore.properties`).
  * Machine-specific paths (`local.properties`) and IDE cache folders (`.idea/`, `.gradle/`).
  * Cloudflare secrets (`.dev.vars`, `.env`) and Wrangler build outputs (`.wrangler/`).
  * Generated build outputs (`build/`, `*.apk`, `*.aab`).
* **Zero Secret Logging**: The backend logging layer sanitizes all outgoing logs and explicitly strips API tokens and authorization headers before outputting diagnostics.
* **Release AAB Protection Rule**:
  * Production bundles `S-Finder-v2.aab` (`SHA-256: 1A92FE39235CECB27C05BCE65D2338B52032EFEAADD9A6FBB815B9DF2F57EA33`) and `S-Finder-v1.aab` (`SHA-256: ED018045A6AAA6DBEF6CADB93A8D29D645557EC69D317763A4970CF1442B51C5`) must remain local-only (gitignored) and **never** be overwritten, rebuilt, or regenerated without explicit user authorization.

---

## Future Roadmap & Planned Milestones

### Phase 6: Play Store Closed Testing Rollout
* Onboard 20 closed testers for 14-day Google Play compliance verification.
* Monitor discovery latency, cold-boot startup times, and network error rates.

### Phase 7: Streaming Availability & Deep Links
* Integrate JustWatch or OTT availability APIs to display direct watch badges (e.g., *"Available on Netflix"*, *"Stream on Prime Video"*).

### Phase 8: On-Device Personalization (Zero-Cloud Privacy)
* **Local Watchlist & Favorites**: Stored purely on-device via Android Room Database / Jetpack DataStore without cloud accounts.
* **Local Search History**: Fast client-side recall of past queries with one-tap clear functionality.

### Phase 9: Audio & Voice Discovery
* Voice-to-text input integration using Android SpeechRecognizer for hands-free story prompt input.

### Phase 10: Catalog Expansion
* Expand D1 catalog beyond 10,000 titles to include comprehensive anime seasons, regional Indian cinema (South Indian cinema, Marathi, Bengali), and classic international films.

---

## AI Prompt Engineering Guide (Using this README with Gemini)

> [!TIP]
> **For Users & AI Prompt Generators**:
> When feeding this `README.md` to an LLM (such as Gemini 1.5 Pro or Gemini Advanced) to generate instructions or tasks for Antigravity or any AI coding agent, follow these proven prompt structures:

### How to Instruct Gemini to Generate Tasks from this README
When asking Gemini to generate prompts for your agent, instruct Gemini:
```markdown
"You are an expert Android & Cloudflare Architect. I am providing the master README.md for S Finder.
Review the architecture, database schema, and existing endpoints.
Generate a precise, step-by-step implementation prompt for an AI agent to execute [INSERT FEATURE NAME, e.g. 'Add Room DB local watchlist'].
Ensure the prompt respects S Finder's Midnight Cinema theme tokens, maintains zero-login privacy, does NOT touch S-Finder-v2.aab or S-Finder-v1.aab, and includes unit tests."
```

### Contextual Invariants for Any Generated Task
1. **Never Touch the Release AABs**: Always remind the agent that `S-Finder-v2.aab` and `S-Finder-v1.aab` are locked and must not be rebuilt or overwritten without explicit user authorization.
2. **Preserve Midnight Cinema Design Tokens**: Keep the dark obsidian `#0B0B0D`, champagne gold `#D4AF65`, and velvet burgundy `#78303C` aesthetic.
3. **Respect D1 SQLite Trigger Synchronization**: Any catalog schema changes must preserve rowid synchronization with `catalog_fts` via `AFTER INSERT`, `AFTER UPDATE`, and `AFTER DELETE` triggers.
4. **Preserve Fallback Reliability**: All client and backend features must function smoothly even if the Gemini AI API experiences downtime or rate limits.

---

## Attribution & License

### Data Provider Attributions
* **TVmaze**: Television series metadata, episode schedules, and poster imagery are provided by [TVmaze.com](https://www.tvmaze.com) under the [Creative Commons Attribution-ShareAlike 4.0 International License (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/).
* **Wikidata**: Movie knowledge graph data derived from [Wikidata](https://www.wikidata.org) under the [Creative Commons CC0 1.0 Universal Public Domain Dedication (CC0)](https://creativecommons.org/publicdomain/zero/1.0/).

### Legal Rights & Copyright
Copyright © 2026 **KAVTORS / Kunal**. All rights reserved.  
*Proprietary software. All rights reserved. No reuse, commercial redistribution, or modification permissions are granted without prior written consent from the author.*
