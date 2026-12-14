# Shreyash Verma — Personal Portfolio

Personal portfolio showcasing my work as a **software developer**, **tech content creator**, and **BCA student**.

- **Live (Full Stack):** [shreyashverma.vercel.app](https://shreyashverma.vercel.app)
- **Static Mirror (GitHub Pages):** [shreyash-verma16.github.io/Portfolio](https://shreyash-verma16.github.io/Portfolio/)

---

## Experiences

| Route | Experience | Key Highlights |
| :--- | :--- | :--- |
| `index.html` (`Code/index.html`) | **Gateway** | Animated 3D flipping logo splash screen and holographic pedestal selector. |
| `developer.html` (`Code/developer.html`) | **Developer** | Pure CSS/JS portfolio with staggered text-roll hero, CBSE/RATM academics, 8-card **Proof of Work** arc carousel, and orbital tech/AI stack. |
| `creator.html` (`Code/creator.html`) | **Creator** | Glitch-scramble hero, 5-step creation workflow, live **Creator Analytics** (`GET /api/analytics` + Chart.js), **Our Latest Work** mockups, and 2D physics CTA. |
| `person.html` (`Code/person.html`) | **Person** | Interactive kinetic typography (hover morphing + 240 Hz spring drag), **A Few Things About Me**, **Things I Love** showcase carousel, **Failure from me**, **Who Inspire me the most**, and **Still Becoming** colliding-particle ending + **Let's Work** dialog. |

---

## Architecture & Tech Stack

```mermaid
flowchart LR
    GW["Code/index.html (Gateway)"] --> DEV["Code/developer.html"] & CRE["Code/creator.html"] & PER["Code/person.html"]
    CRE -- "GET /api/analytics" --> SEC["api/_security.js"] --> API["api/analytics.js"]
    API --> YT["YouTube Data v3 & Analytics v2"] & IG["Instagram Graph v21.0"]
```

- **Frontend:** HTML5, CSS3 (`@layer`, `in oklab`, `linear()` spring easing, Popover & Dialog APIs), Vanilla JS, Tailwind CSS CDN (`Code/index.html`, `Code/creator.html`), Chart.js `4.4.1` (`Code/creator.html`), Font Awesome `6.5.1` (`Code/index.html`).
- **Backend & Security:** Node.js `v20+` (zero npm dependencies), Vercel Serverless Function ([api/analytics.js](api/analytics.js)), origin-allowlist CORS, 30 req/min IP rate limiter, secret redaction ([api/_security.js](api/_security.js)), and strict CSP/HSTS headers + `/Code/*` rewrites ([vercel.json](vercel.json)).
- **Hosting:** Vercel serves `Code/*` routes + `/api/analytics`; GitHub Pages serves static pages only (`/api/analytics` shows `Unavailable` there).

---

## Project Structure

```text
Portfolio/
├── .github/
│   ├── workflows/                 # CodeQL (security-and-quality) & CI security tests
│   └── dependabot.yml             # Weekly GitHub Actions dependency updates
├── Assest/
│   ├── Creator/                   # Channel icon & 5 creator process videos (.mp4)
│   ├── Person/                    # Personal photos (Me.jpg, Timeless.jpg, VK.jpg)
│   └── logo-avatar.jpg            # Header avatar used in Code/developer.html
├── Code/
│   ├── creator.html               # Creator experience & live analytics
│   ├── developer.html             # Developer experience
│   ├── index.html                 # Splash screen & 3D gateway
│   ├── person.css                 # Styles for Personal Portfolio (person.html)
│   ├── person.html                # Personal Portfolio experience
│   └── person.js                  # Kinetic typography, carousel & particle physics
├── Unused/
│   ├── gemini-code-1796988303533.html
│   └── google07ffa928433e943a.html
├── api/
│   ├── _security.js               # CORS allowlist, rate limiter, secret redaction
│   └── analytics.js               # /api/analytics handler (YouTube + Instagram)
├── tests/
│   └── security.test.mjs          # API, rate-limit, and server security tests
├── .env.example                   # Environment variable template
├── .gitignore                     # Ignores .env*, .vercel, node_modules
├── README.md                      # Project documentation
├── SECURITY.md                    # Vulnerability disclosure policy
├── package.json                   # ESM config & start/dev scripts
├── server.mjs                     # Local static + /api/analytics server (blocks Unused/)
└── vercel.json                    # Security headers, CSP & /Code/* route rewrites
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
