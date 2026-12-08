# Shreyash Verma — Personal Portfolio

Personal portfolio showcasing my work as a **software developer**, **tech content creator**, and **BCA student**.

- **Live (Full Stack):** [shreyashverma.vercel.app](https://shreyashverma.vercel.app)
- **Static Mirror (GitHub Pages):** [shreyash-verma16.github.io/Portfolio](https://shreyash-verma16.github.io/Portfolio/)

---

## Experiences

| Route | Experience | Key Highlights |
| :--- | :--- | :--- |
| `index.html` | **Gateway** | Animated 3D flipping logo splash screen and holographic pedestal selector. |
| `developer.html` | **Developer** | Pure CSS/JS portfolio with staggered text-roll hero, CBSE/RATM academics, 8-card **Proof of Work** arc carousel, and orbital tech/AI stack. |
| `creator.html` | **Creator** | Glitch-scramble hero, 5-step creation workflow, live **Creator Analytics** (`GET /api/analytics` + Chart.js), **Our Latest Work** mockups, and 2D physics CTA. |
| `person.html` | **Person** | Magnetic silk-wave canvas, Dynamic Island nav, interactive 4-tab hobbies stage, values/principles, and Formspree contact form. |

---

## Architecture & Tech Stack

```mermaid
flowchart LR
    GW["index.html (Gateway)"] --> DEV["developer.html"] & CRE["creator.html"] & PER["person.html"]
    CRE -- "GET /api/analytics" --> SEC["api/_security.js"] --> API["api/analytics.js"]
    API --> YT["YouTube Data v3 & Analytics v2"] & IG["Instagram Graph v21.0"]
    PER -- "POST" --> FS["Formspree"]
```

- **Frontend:** HTML5, CSS3 (`@layer`, `in oklab`, Popover API), Vanilla JS, Tailwind CSS CDN (`index.html`, `creator.html`, `person.html`), Chart.js `4.4.1` (`creator.html`), Font Awesome `6.5.1` (`index.html`, `person.html`).
- **Backend & Security:** Node.js `v20+` (zero npm dependencies), Vercel Serverless Function ([api/analytics.js](api/analytics.js)), origin-allowlist CORS, 30 req/min IP rate limiter, secret redaction ([api/_security.js](api/_security.js)), and strict CSP/HSTS headers ([vercel.json](vercel.json)).
- **Hosting:** Vercel serves static files + `/api/analytics`; GitHub Pages serves static pages only (`/api/analytics` shows `Unavailable` there).

---

## Project Structure

```text
Portfolio/
├── .github/
│   ├── workflows/                 # CodeQL (security-and-quality) & CI security tests
│   └── dependabot.yml             # Weekly GitHub Actions dependency updates
├── api/
│   ├── _security.js               # CORS allowlist, rate limiter, secret redaction
│   └── analytics.js               # /api/analytics handler (YouTube + Instagram)
├── assets/
│   └── logo-avatar.jpg            # Header avatar used in developer.html
├── tests/
│   └── security.test.mjs          # API, rate-limit, and server security tests
├── .env.example                   # Environment variable template
├── .gitignore                     # Ignores .env*, .vercel, node_modules
├── SECURITY.md                    # Vulnerability disclosure policy
├── creator.html                   # Creator experience & live analytics
├── developer.html                 # Developer experience
├── google07ffa928433e943a.html    # Google Search Console verification
├── index.html                     # Splash screen & 3D gateway
├── package.json                   # ESM config & start/dev scripts
├── person.html                    # Personal profile & Formspree contact
├── server.mjs                     # Local static + /api/analytics server
└── vercel.json                    # Security headers & CSP
```

---

## Local Development & Environment

Requires **Node.js `20+`** (no `npm install` needed).

```bash
git clone https://github.com/Shreyash-Verma16/Portfolio.git
cd Portfolio
cp .env.example .env   # Optional: required only for live /api/analytics
npm start              # Serves http://127.0.0.1:3000
```

Run tests while `npm start` is active:
```bash
node --test tests/security.test.mjs
```

### Environment Variables (`.env` / Vercel)

| Variable | Requirement | Purpose |
| :--- | :--- | :--- |
| `YOUTUBE_API_KEY` | Required (YouTube) | YouTube Data API v3 key (fallback: `YT_KEY`). |
| `YOUTUBE_CHANNEL_ID` | Optional | Channel ID override (fallback: `YT_CHANNEL`). |
| `YOUTUBE_CLIENT_ID` / `_SECRET` / `_REFRESH_TOKEN` | Optional | OAuth2 for YouTube Analytics API v2 daily series. |
| `INSTAGRAM_ACCESS_TOKEN` | Required (Instagram) | Meta (`EAA...`) or Instagram Login (`IGAA...`) token. |
| `INSTAGRAM_USER_ID` | Optional | Explicit IG Business/Creator ID (fallback: `INSTAGRAM_IG_USER_ID`). |
| `ALLOWED_ORIGINS` | Optional | Comma-separated extra CORS origins. |
| `PORT` | Optional | Local server port (default `3000`). |

---

## Connect

[GitHub](https://github.com/Shreyash-Verma16) • [LinkedIn](https://www.linkedin.com/in/shreyash-verma-9b791b400/) • [YouTube](https://www.youtube.com/channel/UC-n2JCyBM5b61_gSOdsQ3sA) • [Instagram](https://www.instagram.com/techwith_shreyash/) • [X](https://x.com/Shreyash_verma_) • [LeetCode](https://leetcode.com/u/shreyash_verma_16/) • [HackerRank](https://www.hackerrank.com/profile/shreyashverma_41)

---

## Usage & Rights

© 2026 Shreyash Verma. All rights reserved.

This personal portfolio—including its layout, code, design, copy, and branding—is **not** an open-source template. You may view it for reference only and may **not** copy, redistribute, or publish it as your own without prior written permission.
