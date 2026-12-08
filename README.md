# Shreyash Verma — Personal Portfolio

A multi-experience personal developer portfolio showcasing my work as a **software developer**, **technology content creator**, and **BCA student**.

Live deployments:
- **Primary (Full Stack — Static + `/api/analytics`):** [shreyashverma.vercel.app](https://shreyashverma.vercel.app)
- **Mirror (Static Only via GitHub Pages):** [shreyash-verma16.github.io/Portfolio](https://shreyash-verma16.github.io/Portfolio/)

---

## Overview

The site opens with an interactive gateway (`index.html`) that leads into three distinct, independently styled experiences—**Developer**, **Creator**, and **Person**—backed by a Node.js/Vercel serverless analytics API (`/api/analytics`), a Formspree contact endpoint, and a scheduled GitHub Actions data-collection pipeline (`scripts/tracker.js` -> `stats.json`).

---

## Portfolio Experiences

| Experience | Entry File | Focus & Implemented Features |
| :--- | :--- | :--- |
| **Gateway** | `index.html` | Animated splash preloader (dual-sided 3D avatar flip, Siri-shimmer typography, click/keyboard skip, `prefers-reduced-motion` support) transitioning into a 3D holographic pedestal selector for all three experiences, plus a direct bypass link to `developer.html`. |
| **Developer** | `developer.html` | Pure CSS (`@layer`, `in oklab`, Popover API) and vanilla JS portfolio with ambient concentric ripple backdrop, ResizeObserver-driven responsive navigation, staggered character-roll hero phrases, **Academic Footprint** (CBSE Class 10th/12th; BCA at RATM — Sem 1: 72%, Sem 2: 75%, current Sem 3), **Proof of Work** 8-card infinite semicircle arc carousel with pointer inertia drag and wheel snapping (Labs Spark, TypeMind Spark, Cluster Studio, Spark Intelligence, 500+ Python solutions, LeetCode, HackerRank, Certifications), and an alternating orbital **Technology Stack** / **Tools & AI Ecosystem** display. |
| **Creator** | `creator.html` | Scroll-aware `mix-blend-difference` navbar, black hero canvas with 8-second glitch-scramble identity switcher (`Shreyash Verma` / `Tech With Shreyash` / `Tech Explained`) and 4 hover-spotlight SVG social badges (clickable links for Instagram, X, and YouTube; decorative spotlight badge for Facebook), **How I Create Content** 5-step editorial workflow with scroll-linked geometric SVG parallax, embedded **Creator Analytics** dashboard powered by `GET /api/analytics` and Chart.js, **Our Latest Work** 3-phone mockup showcase populated from live YouTube/Instagram metadata, and an interactive 2D spring-damper physics CTA stage above the footer. |
| **Person** | `person.html` | Sunset Amber/Terracotta theme with dark/light mode persistence (`localStorage` key `portfolio-theme`), HTML5 Canvas cursor-reactive **Magnetic Silk Wave** backdrop, 2-state `requestAnimationFrame` lerp navigation (`Adherent` <-> `Dynamic Island` with liquid indicator), native `<dialog>` mobile drawer, typing hero subtitle, **Narrative** bento cards, 4-tab **Interests & Hobbies** interactive stage (Cricket, Fitness & Strength, Music & Focus, Reading & Exploration), **Core Values & Guiding Principles**, personal note, and a live Formspree contact form (`https://formspree.io/f/xaqgkvwy`). |
| **Analytics Preview** | `analytics.html` | Standalone UI preview dashboard (`USE_SAMPLE_DATA = true`) rendering fictional placeholder metrics (`Alex Rivera Studio`) across 7D/30D/90D/1Y ranges with zero external API requests. |
| **Compatibility Redirect** | `devloper.html` | Legacy typo redirect (`<meta http-equiv="refresh">` + `window.location.replace`) forwarding visitors to `developer.html`. |

### Implementation Notes & Current Placeholders

To accurately reflect the codebase as implemented:
- **Creator Workflow Media (`creator.html`):** The 5 step cards under `#how-i-create` (`01 — DISCOVER` through `05 — PUBLISH & ANALYZE`) currently render placeholder containers awaiting final production images.
- **Creator Hero Badges (`creator.html`):** The floating Instagram, X (Twitter), and YouTube badges link directly to their respective profiles, while the Facebook badge serves as a visual spotlight element.
- **Standalone vs. Embedded Analytics:** `creator.html` fetches live telemetry from `/api/analytics` (showing `Unavailable` when unreachable, such as on GitHub Pages, with no mock fallback). `analytics.html` is strictly a static UI preview with hardcoded sample data.
- **Developer Contact Flow:** `developer.html` links out to GitHub, LinkedIn, HackerRank, and LeetCode; direct message submission lives on `person.html` (Formspree) and `creator.html` (Gmail compose link).

---

## Technical Architecture

The repository operates two complementary subsystems:

1. **Runtime Request & Live Analytics Path (Vercel / Local `server.mjs`):**
   - Static HTML pages are served directly by Vercel (with HTTP security headers and Content Security Policy defined in `vercel.json`) or locally via `server.mjs`.
   - `creator.html` calls `GET /api/analytics` (also reachable at `/Project/Portfolio/api/analytics` on the local dev server).
   - `api/analytics.js` validates origin/rate limits via `api/_security.js`, then queries **YouTube Data API v3** (plus optional **YouTube Analytics API v2** via OAuth2) and **Meta / Instagram Graph API v21.0** in parallel (`Promise.all`), returning normalized metrics, time-series arrays, and latest video/reel thumbnails.
   - `server.mjs` mirrors Vercel's `/api/analytics` route locally, loads `.env`, sets security headers, and blocks access (`403 Forbidden`) to dotfiles (`.env`, `.git`, `.github`), backend folders (`api/`, `scripts/`), and internal configs (`package.json`, `server.mjs`, `vercel.json`, `README.md`).

2. **Scheduled Historical Metrics Pipeline (GitHub Actions -> `stats.json`):**
   - `.github/workflows/daily-tracker.yml` runs `node scripts/tracker.js` daily at `00:00 UTC` (or manually via `workflow_dispatch`).
   - `scripts/tracker.js` fetches YouTube channel totals (via YouTube Data API v3 when `YT_KEY` is set, falling back to keyless `@shreyashverse` HTML/InnerTube scraping) and Instagram profile/feed stats via Behold (`IG_FEED_URL`), maintaining a rolling 90-day UTC-dated history (`YYYY-MM-DD`) in `stats.json`.
   - **Note:** After the Creator V2 update, `creator.html` reads directly from `/api/analytics` rather than `stats.json`; `stats.json` remains maintained daily by GitHub Actions as a historical dataset in the repository.

```mermaid
flowchart LR
    subgraph Client["Browser Client"]
        GW["index.html (Gateway)"]
        DEV["developer.html"]
        CRE["creator.html"]
        PER["person.html"]
        PRE["analytics.html (Sample Mode)"]
    end

    subgraph Runtime["Vercel Production / Local server.mjs"]
        SEC["api/_security.js (CORS, Rate Limit, Redaction)"]
        API["api/analytics.js (GET /api/analytics)"]
    end

    subgraph External["External Services"]
        YT["YouTube Data API v3 & Analytics API v2 (OAuth2)"]
        IG["Instagram / Meta Graph API v21.0"]
        FS["Formspree (Contact Form)"]
    end

    subgraph Automation["GitHub Actions (Daily 00:00 UTC)"]
        GHA["daily-tracker.yml"]
        TRK["scripts/tracker.js"]
        BH["Behold JSON Feed & YT Scrape Fallback"]
        JSON["stats.json (90-Day Archive)"]
    end

    GW --> DEV
    GW --> CRE
    GW --> PER
    CRE -- "GET /api/analytics" --> SEC --> API
    API --> YT
    API --> IG
    PER -- "POST" --> FS
    GHA --> TRK
    TRK --> YT
    TRK --> BH
    TRK -- "Commit & Push" --> JSON
```

---

## Technology Stack

| Category | Verified Technologies |
| :--- | :--- |
| **Core** | HTML5 (semantic markup, native `<dialog>`, Popover API), CSS3 (`@layer`, `in oklab` color mixing, `dvh`, Grid/Flexbox), Vanilla JavaScript (ES2022+, ES Modules), Node.js (`v20+`) |
| **Styling & UI** | Tailwind CSS CDN (`index.html`, `creator.html`, `person.html`, `analytics.html`; `preflight: false` on `creator.html`), custom CSS design systems (`developer.html`, `creator.html`, `person.html`), Google Fonts (`Inter`, `JetBrains Mono`, `Plus Jakarta Sans`, `Space Grotesk`), Font Awesome 6.5.1 (`index.html`, `person.html`), inline SVGs |
| **Animation & Physics** | CSS keyframes & `@supports (animation-timeline: view())` scroll reveals, custom `requestAnimationFrame` engines (Developer arc carousel inertia, Creator 2D spring-damper collision physics & scroll parallax, Person HTML5 Canvas Magnetic Silk Wave & lerp navbar), conditional `@oddbird/popover-polyfill` (`developer.html`) |
| **Data Visualization** | Chart.js `4.4.1` (UMD via jsDelivr CDN on `creator.html` and `analytics.html`) |
| **APIs & Integrations** | YouTube Data API v3, YouTube Analytics API v2 (optional OAuth2), Meta / Instagram Graph API v21.0 (`graph.facebook.com` / `graph.instagram.com`), Behold Instagram JSON feed (`scripts/tracker.js`), Formspree (`person.html`), ImgBB (`i.ibb.co`) image hosting |
| **Automation & Testing** | GitHub Actions (`daily-tracker.yml`), Node.js ESM (`scripts/tracker.js`), `node:test` & `node:assert/strict` (`tests/security.test.mjs`) |
| **Security & Hosting** | Vercel (static hosting + `/api/analytics` serverless function + `vercel.json` CSP/HSTS/security headers), GitHub Pages (static mirror), Google Search Console verification (`google07ffa928433e943a.html`) |
| **Dependencies** | Zero npm third-party packages (`package.json` uses Node.js built-ins and browser CDNs only) |

---

## Project Structure

```text
Portfolio/
├── .github/
│   └── workflows/
│       └── daily-tracker.yml      # Scheduled daily workflow (00:00 UTC) running tracker.js
├── api/
│   ├── _security.js               # Origin-allowlist CORS, sliding-window rate limiter, secret redaction
│   └── analytics.js               # Vercel serverless handler for /api/analytics (YouTube + Instagram)
├── assets/
│   ├── logo-avatar.jpg            # Header brand avatar used by developer.html
│   └── ...                        # Legacy project logos and thumbnail assets from prior iterations
├── scripts/
│   └── tracker.js                 # Daily ESM metrics collector updating stats.json
├── tests/
│   └── security.test.mjs          # Security, API validation, rate-limit, and HTML sanity tests
├── .env.example                   # Template for local/Vercel server-side API environment variables
├── .gitignore                     # Excludes .env*, .vercel, and node_modules
├── analytics.html                 # Standalone UI preview dashboard (USE_SAMPLE_DATA = true)
├── creator.html                   # Creator experience (workflow, live /api/analytics, latest work, physics CTA)
├── developer.html                 # Developer experience (academics, Proof of Work carousel, tech orbit)
├── devloper.html                  # Backward-compatibility redirect to developer.html
├── google07ffa928433e943a.html    # Google Search Console ownership verification file
├── index.html                     # Splash screen & 3D holographic persona gateway
├── package.json                   # ESM package config ("type": "module") and start/dev scripts
├── person.html                    # Person experience (silk wave canvas, dynamic island nav, hobbies, Formspree)
├── server.mjs                     # Local Node.js static + /api/analytics server with security guards
├── stats.json                     # Rolling 90-day YouTube & Instagram historical metrics archive
└── vercel.json                    # Vercel CSP, HSTS, X-Frame-Options, and /api/* cache headers
```

---

## Installation and Local Development

### Prerequisites

- **Node.js `20+`** (uses native `fetch`, `AbortSignal.timeout`, and ES modules; `.github/workflows/daily-tracker.yml` targets Node.js 20).
- No `npm install` step is needed—there are zero npm package dependencies.

### Setup & Run Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Shreyash-Verma16/Portfolio.git
   cd Portfolio
   ```

2. **Configure environment variables (optional for static browsing; required for live `/api/analytics`):**
   ```bash
   cp .env.example .env
   ```
   Populate `.env` with your server-side credentials (see [Environment Variables & Secrets](#environment-variables--secrets)).

3. **Start the local server:**
   ```bash
   npm start
   ```
   This runs `node server.mjs` on `http://127.0.0.1:3000`, serving all static pages and the `/api/analytics` endpoint with security protections enabled.
   > **Note:** Open the site via `http://127.0.0.1:3000` rather than `file://` so `creator.html` can reach `/api/analytics` cleanly on the same origin. If you only want to preview static pages without `/api/analytics`, any static HTTP server (such as `python -m http.server 8000`) works as well.

4. **Run tests:**
   ```bash
   # Ensure `npm start` is running on 127.0.0.1:3000 for the server integration test
   node --test tests/security.test.mjs
   ```

---

## Environment Variables & Secrets

Never commit `.env` files or expose API keys in frontend HTML/JS.

### Runtime API (`/api/analytics` — `.env` locally / Vercel Environment Variables)

| Variable | Requirement | Purpose |
| :--- | :--- | :--- |
| `YOUTUBE_API_KEY` | **Required** (for YouTube) | YouTube Data API v3 key (also falls back to `YT_KEY`). |
| `YOUTUBE_CHANNEL_ID` | Optional | Target YouTube channel ID (also falls back to `YT_CHANNEL`; defaults to `UC-n2JCyBM5b61_gSOdsQ3sA`). |
| `YOUTUBE_CLIENT_ID` | Optional | OAuth2 client ID for YouTube Analytics API v2 daily subscriber series. |
| `YOUTUBE_CLIENT_SECRET` | Optional | OAuth2 client secret paired with `YOUTUBE_CLIENT_ID`. |
| `YOUTUBE_REFRESH_TOKEN` | Optional | OAuth2 refresh token for `channel==MINE` daily reports (last 90 days). |
| `INSTAGRAM_ACCESS_TOKEN` | **Required** (for Instagram) | Meta Graph API (`EAA...`) or Instagram Login (`IGAA...`) token. |
| `INSTAGRAM_USER_ID` | Optional | Explicit Instagram Business/Creator user ID (also falls back to `INSTAGRAM_IG_USER_ID`; auto-discovered via `/me/accounts` or `/me` when omitted). |
| `ALLOWED_ORIGINS` | Optional | Comma-separated additional CORS origins permitted by `api/_security.js`. |
| `PORT` | Optional | Local HTTP port for `server.mjs` (defaults to `3000`). |

### GitHub Actions Metrics Logger (`scripts/tracker.js` — Repository Secrets)

| Secret | Requirement | Purpose |
| :--- | :--- | :--- |
| `YT_KEY` | Optional (Recommended) | YouTube Data API v3 key; if omitted or failing, `tracker.js` falls back to keyless scraping of `@shreyashverse` and then previous cached values. |
| `YT_CHANNEL` | Optional | Overrides target YouTube channel ID (defaults to `UC-n2JCyBM5b61_gSOdsQ3sA`). |
| `IG_FEED_URL` | Optional | Overrides the Behold Instagram JSON feed URL used by `scripts/tracker.js`. |

---

## Automation and Deployment

- **Vercel Production (`shreyashverma.vercel.app`):** Deploys the repository root as static assets alongside the `api/analytics.js` serverless function (`/api/analytics`) and applies the HTTP security headers and Content Security Policy in `vercel.json`.
- **GitHub Pages (`shreyash-verma16.github.io/Portfolio/`):** Automatically publishes static files from `main`. Because GitHub Pages does not execute `api/` serverless functions, the `/api/analytics` dashboard in `creator.html` displays `Unavailable` when viewed on GitHub Pages.
- **Daily Metrics Logger (`.github/workflows/daily-tracker.yml`):** Triggers daily at `00:00 UTC` (`schedule`) and on manual dispatch (`workflow_dispatch`). Checks out `main` with `contents: write`, runs `node scripts/tracker.js`, and commits/pushes changes to `stats.json` as `github-actions[bot]` when metrics change.

---

## Connect

- **GitHub:** [github.com/Shreyash-Verma16](https://github.com/Shreyash-Verma16)
- **LinkedIn:** [linkedin.com/in/shreyash-verma-9b791b400](https://www.linkedin.com/in/shreyash-verma-9b791b400/)
- **YouTube:** [youtube.com/channel/UC-n2JCyBM5b61_gSOdsQ3sA](https://www.youtube.com/channel/UC-n2JCyBM5b61_gSOdsQ3sA)
- **Instagram:** [instagram.com/techwith_shreyash](https://www.instagram.com/techwith_shreyash/)
- **X:** [x.com/Shreyash_verma_](https://x.com/Shreyash_verma_)
- **LeetCode:** [leetcode.com/u/shreyash_verma_16](https://leetcode.com/u/shreyash_verma_16/)
- **HackerRank:** [hackerrank.com/profile/shreyashverma_41](https://www.hackerrank.com/profile/shreyashverma_41)

---

## Usage & Rights

© 2026 Shreyash Verma. All rights reserved.

This personal developer portfolio—including its layout, source code, design, copy, and personal branding—is **not** an open-source template. You may view this repository for reference only and may **not** copy, clone for redistribution, or publish this portfolio or its assets as your own without prior written permission.

---

Built and maintained as part of my software development journey.
