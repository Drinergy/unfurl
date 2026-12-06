# Unfurl

**Inspect, audit, preview, and generate Open Graph & Meta tags — with a free Dynamic OG Image Builder.**

Unfurl is a fast, stateless, zero-database web tool for developers and makers to test how links look across social platforms, messaging apps, and search engines, catch missing or broken tags, export ready-to-paste HTML or Next.js `metadata`, and generate `1200×630` Open Graph cards for free.

## Features

- **URL Audit & Health Score** — Scrapes `<head>` metadata server-side, checks `og:image` reachability, size, and dimensions, and grades pages across Missing Core Tags, Character Limits, Image Health, and Platform Fallbacks.
- **Multi-Platform Live Previews** — Real-time cards for **X (Twitter)**, **Facebook**, **LinkedIn**, **Discord**, **Slack**, **WhatsApp / iMessage**, and **Google Search (Desktop & Mobile)** with **Grid View** and **Focus View**.
- **Interactive Meta Editor & Quick Fix** — Edit any tag with live monospace character counters, real-time re-auditing, and one-click **Fix Missing Tags**.
- **Code Export** — One-click copy for **Standard HTML** (`<meta>` tags) and **Next.js App Router** (`export const metadata`).
- **Localhost / Raw HTML Mode** — Paste raw `<head>` HTML directly to audit and preview pages running on `localhost` before deploying.
- **Free Dynamic OG Image Builder (`/api/og`)** — Powered by `next/og` (`ImageResponse`) with Minimalist, Blog Post, and SaaS Product templates in Light/Dark modes. Download as a `1200×630` PNG or copy a hosted dynamic URL.
- **Shareable Audits & Cache Debuggers** — Share audit links via `/?url=example.com` and jump straight to the Facebook Sharing Debugger, LinkedIn Post Inspector, and X Card Validator.

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS + Geist / Geist Mono
- **HTML Parsing:** `cheerio`
- **OG Image Generation:** `next/og` (`ImageResponse` / Satori + Resvg)
- **Hosting:** Vercel (stateless, zero-database)

## Getting Started

```bash
git clone git@github.com:Drinergy/unfurl.git
cd unfurl
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use Unfurl locally.

### Scripts

```bash
npm run dev        # Start local development server
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript compiler check
npm test           # Run automated unit tests
npm run build      # Create production build
```

## API Endpoints

### `POST /api/v1/analyze` (also `GET /api/v1/analyze?url=...`)

Fetches a target URL server-side through an SSRF-safe validator, parses `<head>` metadata + GEO signals with `cheerio`, checks `og:image` health and `/llms.txt`, and returns structured `meta`, `imageHealth`, `llmsTxt`, and `audit` JSON.

### `GET /api/v1/og`

Generates a `1200×630` PNG social card via `next/og` with `Cache-Control: public, max-age=86400, s-maxage=86400`.

Query parameters: `title`, `subtitle`, `domain`, `template` (`minimalist` | `blog` | `saas`), `theme` (`light` | `dark`), `accent`, `logo`.

*(Unversioned `/api/analyze` and `/api/og` remain available as backwards-compatible aliases to `v1`.)*

## Security

Every server-side outbound request (HTML scraping, `og:image` verification, redirect hops, and external logo images) validates `http:`/`https:` schemes, resolves DNS to block loopback, private, link-local, CGNAT, and cloud metadata IP ranges, caps redirects and payload size, and enforces a 5-second timeout.

## Deploying to Vercel

Unfurl is stateless and requires no database or environment variables. Import the repository into Vercel and deploy with the default Next.js preset.

## License

GNU General Public License v3.0 (GPL-3.0) — free and open source forever. See [LICENSE](LICENSE).
