<div align="center">

<img src="screenshots/S%20Finder%20Logo.png" width="110" alt="S Finder Logo" />

# S Finder — Discover What To Watch

**Find movies, TV series, and anime matched to your mood, plot idea, or favorite titles.**

[![Download on Google Play](https://img.shields.io/badge/Google%20Play-Download%20S%20Finder-414141?style=for-the-badge&logo=google-play&logoColor=white)](https://play.google.com/store/apps/details?id=com.kunal.sfinder)
[![KAVTORS](https://img.shields.io/badge/By-KAVTORS-D4AF65?style=for-the-badge&logoColor=black)](https://kavtors.vercel.app/)

[![Platform](https://img.shields.io/badge/Android-8.0%2B-3DDC84?style=flat&logo=android&logoColor=white)](https://play.google.com/store/apps/details?id=com.kunal.sfinder)
[![Kotlin](https://img.shields.io/badge/Kotlin-Jetpack%20Compose-7F52FF?style=flat&logo=kotlin&logoColor=white)](https://developer.android.com/jetpack/compose)
[![Backend](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-F38020?style=flat&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Privacy](https://img.shields.io/badge/Privacy-No%20Account%20%7C%20On--Device-2ea44f?style=flat)](https://programmer-kunal.github.io/S-Finder/privacy/)

</div>

---

## Why S Finder Is Different

Most entertainment and streaming apps only work when you already know the exact title, actor, or director. They fall short the moment you remember only a single scene, want a very specific vibe, or finish a great show and want something that carries the exact same energy.

**S Finder** is built around the way people actually think about movies and shows:

- **No exact title required** — describe a plot twist, a half-remembered scene, a storytelling trope, or the mood you are in.
- **Natural, multilingual discovery** — write the way you speak in **English, Hindi, or Hinglish**, even with spelling slips.
- **Grounded results with clear reasons** — every recommendation comes with a concise explanation of *why* it matches what you asked for.
- **Zero-account privacy** — open the app and start discovering immediately. No sign-up, no tracking, and all saved titles stay locally on your device.

---

## What Makes S Finder Stand Out

### 1. Discover — *"I know the vibe or scene, help me find it."*
Turn a vague idea or memory into your next watch. Search by story premise, emotional tone, genre blend, or trope—or tap curated starter ideas like **Time Loop**, **Survival Thriller**, **Heist Mastermind**, and **Mind-Bending Twist**.

### 2. S Like — *"I loved this exact show, give me my next obsession."*
Enter any movie, TV series, or anime—or tap **S Like** directly on any result card or Watchlist item—to uncover titles that share its tone, pacing, and storytelling style without repeating the title you started with.

### 3. Smart Filters
Narrow any search effortlessly by **Media Type** (*All*, *Movies*, *Series*), **Genre**, and **Country of Origin** to explore both global hits and regional cinema, with smooth pagination to keep browsing deeper.

### 4. On-Device Watchlist
Save titles into **To Watch** and **Watched** lists stored directly on your phone. A live count badge keeps your queue visible across tabs, and every saved title connects straight into **S Like** with a single tap.

### 5. Voice Search, Recent Searches & Where to Watch
- **Voice Search** lets you speak a plot idea, mood, or title hands-free.
- **Recent Searches** keeps your past queries one tap away on-device.
- **Where to Watch** checks streaming availability directly from any title card.

---

## App Preview

| Splash Screen | Home Screen | Discover Results |
| :---: | :---: | :---: |
| <img src="screenshots/Splash%20Screen.jpeg" width="230" alt="Splash Screen" /> | <img src="screenshots/HomeScreen.jpeg" width="230" alt="Home Screen" /> | <img src="screenshots/Discover.jpeg" width="230" alt="Discover Results" /> |

| Search in English | Search in Your Language | Smart Filters |
| :---: | :---: | :---: |
| <img src="screenshots/DiscoverInEnglish.jpeg" width="230" alt="Discover in English" /> | <img src="screenshots/DiscoverInOwnLanguage.jpeg" width="230" alt="Discover in Hindi & Hinglish" /> | <img src="screenshots/Filters.jpeg" width="230" alt="Smart Filters" /> |

| S Like Discovery | Similar Recommendations | On-Device Watchlist |
| :---: | :---: | :---: |
| <img src="screenshots/S%20Like.jpeg" width="230" alt="S Like Tab" /> | <img src="screenshots/SLike.jpeg" width="230" alt="S Like Results" /> | <img src="screenshots/Watchlist.jpeg" width="230" alt="On-Device Watchlist" /> |

---

## Design & Tech Stack

Designed with a **Midnight Cinema** aesthetic—deep obsidian surfaces, warm ivory typography, and champagne gold accents—S Finder pairs a fast native Android app with a lightweight serverless edge backend.

| Area | Stack |
| :--- | :--- |
| **Android App** | Kotlin, Jetpack Compose (Material 3), MVVM, Coroutines & `StateFlow`, Room Database |
| **Edge Backend** | Cloudflare Workers (TypeScript), Cloudflare D1 (SQLite FTS5) |
| **Discovery Engine** | Hybrid full-text search, semantic query understanding, and live catalog federation (TVmaze, Wikidata, Wikipedia) |

---

## Running Locally

```bash
# Clone the repository
git clone [https://github.com/programmer-kunal/S-Finder.git](https://github.com/programmer-kunal/S-Finder.git)
cd S-Finder

# Run the Android app on a connected device or emulator
./gradlew installDebug
```

To run the Cloudflare Worker backend locally:

```bash
cd sfinder-backend
npm install
cp .dev.vars.example .dev.vars
# Add your API keys inside .dev.vars
npx wrangler dev
```

---

## Links & Support

- **Google Play Store:** [Download S Finder — Discover What To Watch](https://play.google.com/store/apps/details?id=com.kunal.sfinder)
- **Privacy Policy:** [programmer-kunal.github.io/S-Finder/privacy](https://programmer-kunal.github.io/S-Finder/privacy/)
- **Developer Brand:** [KAVTORS — Building Modern Digital Products](https://kavtors.vercel.app/)
- **Support Contact:** `kchat.kavtors@gmail.com`

> *Note: S Finder is a movie, TV series, and anime discovery application. It helps you find titles and check where they are available; it does not host or stream full movies or TV episodes.*

---

## Attributions & Copyright

- Television metadata and artwork provided by [TVmaze](https://www.tvmaze.com) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Film metadata derived from [Wikidata](https://www.wikidata.org) under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

**Copyright © 2026 KAVTORS (Kunal). All rights reserved.**  
*Proprietary software. No reuse, redistribution, or modification is permitted without prior written consent from the author.*
