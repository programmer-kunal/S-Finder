
# S Finder — Discover What To Watch

[![Google Play](https://img.shields.io/badge/Google%20Play-Download%20on%20Play%20Store-414141?style=for-the-badge&logo=google-play&logoColor=white)](https://play.google.com/store/apps/details?id=com.kunal.sfinder)

[![Version](https://img.shields.io/badge/Release-v1.2%20Production-2ea44f.svg?style=flat)](https://play.google.com/store/apps/details?id=com.kunal.sfinder)
[![Platform](https://img.shields.io/badge/Android-8.0%2B%20(API%2026%E2%80%9336)-3DDC84.svg?style=flat&logo=android&logoColor=white)](https://www.android.com/)
[![Kotlin](https://img.shields.io/badge/Kotlin-Jetpack%20Compose%20(M3)-7F52FF.svg?style=flat&logo=kotlin&logoColor=white)](https://developer.android.com/jetpack/compose)
[![Backend](https://img.shields.io/badge/Backend-Cloudflare%20Workers%20%2B%20D1-F38020.svg?style=flat&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Privacy](https://img.shields.io/badge/Privacy-No%20Account%20%7C%20On--Device%20Watchlist-0A7E8C.svg?style=flat)](https://programmer-kunal.github.io/S-Finder/privacy/)

**S Finder** is a native Android movie, web series, and anime discovery app built by **KAVTORS** for the way people actually look for something to watch—whether you remember a single scene, crave a specific mood, or just finished a great show and want your next obsession.

> **Get it on Google Play:** [Download S Finder — Discover What To Watch](https://play.google.com/store/apps/details?id=com.kunal.sfinder)

---

## Why S Finder?

Most streaming apps only work if you already know the exact title. S Finder gives you two natural ways to discover your next watch:

- **Discover — *"I know the vibe or scene, help me find it."***  
  Search using plots, moods, twists, tropes, or half-remembered scenes in **English, Hindi, or Hinglish**. Filter by **Movies**, **Series**, **Genre**, or **Country**, or start from popular picks like *Time Loop*, *Survival Thriller*, *Heist Mastermind*, and *Mind-Bending Twist*.
- **S Like — *"I loved this exact show, give me my next obsession."***  
  Enter any movie, series, or anime—or tap **S Like** directly on any card—to get recommendations that match its tone, pacing, and narrative style without repeating the seed title.

---

## What's Inside (v1.2)

- **3-Tab Midnight Cinema Experience** — Clean, edge-to-edge dark cinema interface with a persistent header across **Discover**, **S Like**, and **Watchlist**.
- **On-Device Watchlist** — Save titles into **To Watch** and **Watched** lists stored locally on your device, complete with a live tab count badge and one-tap **S Like** handoff.
- **Voice Search & Recent Searches** — Speak a plot, mood, or title hands-free and jump back into recent queries anytime.
- **Where to Watch** — Check streaming availability straight from any title card.
- **Typo-Tolerant & Multilingual** — Handles spelling slips and everyday Hinglish phrases naturally without switching keyboards.
- **Privacy-First by Design** — No login, no account, and no background tracking. Your Watchlist and Recent Searches stay strictly on your device.

---

## Screenshots

| Splash Screen | Discover | Natural Language & Hinglish |
| :---: | :---: | :---: |
| <img src="screenshots/Splash%20Screen.jpeg" width="240" alt="S Finder Splash Screen" /> | <img src="screenshots/Home%20Screen.jpeg" width="240" alt="Discover Screen" /> | <img src="screenshots/DiscoverInOwnLanguage.jpeg" width="240" alt="Multilingual Discovery" /> |

| Search Results | Multi-Criteria Filters | Filtered Results & Pagination |
| :---: | :---: | :---: |
| <img src="screenshots/DiscoverResult.jpeg" width="240" alt="Search Results" /> | <img src="screenshots/Filters.jpeg" width="240" alt="Filters Dialog" /> | <img src="screenshots/FiltersResult.jpeg" width="240" alt="Filtered Results" /> |

---

## Architecture Overview

S Finder pairs a lightweight native Android client with an edge-hosted discovery backend:

| Layer | Technologies |
| :--- | :--- |
| **Android Client** | Kotlin, Jetpack Compose (Material 3), MVVM, Coroutines & `StateFlow`, Room Database (KSP), R8 Code Shrinking |
| **Edge Backend** | Cloudflare Workers (TypeScript), Cloudflare D1 (SQLite FTS5), Sliding-Window Rate Limiting |
| **Discovery & Similarity** | Hybrid D1 FTS5 full-text search + Google Gemini semantic understanding + live web federation (TVmaze, Wikidata, Wikipedia) |
| **Design System** | **Midnight Cinema** — Obsidian surfaces (`#0B0B0D`), Charcoal cards (`#19191C`), Champagne Gold accents (`#D4AF65`) |

---

## Repository Structure

```text
S-Finder/
├── app/                # Native Android client (Jetpack Compose, Room, MVVM, Unit & UI tests)
├── sfinder-backend/    # Cloudflare Worker API (Discover & S Like engines, D1 migrations, tests)
├── docs/               # GitHub Pages privacy policy
└── screenshots/        # App UI gallery

```

---

## Local Setup

### Prerequisites

* **Android Studio** (JDK 17+ and Android SDK 36)
* **Node.js 18+** & **Wrangler CLI** (for backend development)

### Run the Android App

```bash
git clone [https://github.com/programmer-kunal/S-Finder.git](https://github.com/programmer-kunal/S-Finder.git)
cd S-Finder
./gradlew installDebug

```

### Run the Backend Locally

```bash
cd sfinder-backend
npm install
cp .dev.vars.example .dev.vars
# Add your GEMINI_API_KEY in .dev.vars
npx wrangler dev

```

### Run Automated Tests

```bash
# Android unit tests
./gradlew testDebugUnitTest

# Backend test suite
cd sfinder-backend && npm test

```

---

## Privacy & Security

* **Privacy Policy:** [programmer-kunal.github.io/S-Finder/privacy](https://programmer-kunal.github.io/S-Finder/privacy/)
* All API keys, signing keystores, local environment files, and release artifacts (`*.aab`, `*.apk`, `keystore.properties`, `local.properties`, `.dev.vars`) are strictly excluded from version control.
* S Finder is a movie, series, and anime discovery tool; it does not host or stream full movies or TV episodes.

---

## Links & Attribution

* **Google Play Store:** [S Finder — Discover What To Watch](https://www.google.com/url?sa=E&source=gmail&q=https://play.google.com/store/apps/details?id=com.kunal.sfinder)
* **Developer Portfolio:** [kavtors.vercel.app](https://kavtors.vercel.app/)
* **Support:** `kchat.kavtors@gmail.com`

### Data Attributions

* **TVmaze:** Television metadata and artwork provided by [TVmaze.com](https://www.tvmaze.com) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
* **Wikidata:** Film metadata derived from [Wikidata](https://www.wikidata.org) under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

---

Copyright © 2026 **KAVTORS / Kunal**. All rights reserved.

*Proprietary software. No reuse, redistribution, or modification is permitted without prior written consent.*

```
