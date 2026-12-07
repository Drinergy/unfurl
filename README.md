<p align="center">
  <img src="./src/app/icon.svg" alt="Unfurl logo" width="56" height="56" />
</p>

<h1 align="center">unfurl</h1>

<p align="center">
  <strong>See how your links unfurl across social, search, and AI.</strong><br />
  Free, open-source, stateless Open Graph, SEO &amp; GEO inspector with a 1200×630 dynamic OG image builder.
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-09090B?style=flat-square" alt="GPL-3.0 License" /></a>
  <img src="https://img.shields.io/badge/Next.js-App%20Router-09090B?style=flat-square" alt="Next.js App Router" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-09090B?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Database-None%20(Stateless)-09090B?style=flat-square" alt="Stateless" />
</p>

---

## Features

- **0–100 OG, SEO & GEO Audit** — Scrapes `<head>` metadata server-side, verifies `og:image` reachability, content type, file size (≤ 5 MB), and pixel dimensions, and audits **GEO / AI Search Readiness** (`JSON-LD` structured data, `robots` indexing directives, `<html lang>`, and `/llms.txt`).
- **8-Platform Live Previews** — Studio Focus View + 1-click Grid View for **X (Twitter)**, **Facebook**, **LinkedIn**, **Discord**, **Slack**, **WhatsApp / iMessage**, and **Google Search (Desktop & Mobile)**.
- **Interactive Meta Editor & Quick Fix** — Edit tags with live monospace character counters, real-time score updates, highlighted auto-filled fields, and one-click **HTML `<meta>`** or **Next.js `metadata`** export.
- **Stack-Agnostic Fix with AI Prompt** — Generates a direct, framework-agnostic prompt with exact `live → target` diffs, remaining OG/SEO/GEO issues, and pre-filled Schema.org JSON-LD + `/llms.txt` templates for Cursor, Claude Code, Antigravity, or Copilot.
- **Localhost / Raw HTML Mode** — Paste raw `<head>` HTML directly to audit and preview local or auth-gated pages before deploying.
- **Free Dynamic OG Image Builder (`/api/v1/og`)** — Powered by `next/og` (`ImageResponse`) with Minimalist, Blog, and SaaS templates in Light & Dark modes. Download a `1200×630` PNG or copy a hosted dynamic URL.
- **Shareable Audits & Cache Debuggers** — Share results via `/?url=example.com` and jump directly to Facebook Sharing Debugger, LinkedIn Post Inspector, and X Card Validator.

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS + Geist / Geist Mono
- **HTML Parsing:** `cheerio`
- **OG Image Generation:** `next/og` (`ImageResponse` / Satori + Resvg)
- **Testing:** Vitest
- **Architecture:** Stateless, zero-database

## Quick Start

```bash
git clone https://github.com/Drinergy/unfurl.git
cd unfurl
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Available Scripts

```bash
npm run dev        # Start local development server
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript check
npm test           # Run unit & API route tests
npm run build      # Build for production
```

## API Reference

### `POST /api/v1/analyze`

Protected by Same-Origin checks, a 15-minute server-signed HMAC session token (`X-Unfurl-Token`), optional Cloudflare Turnstile verification, and per-IP rate limiting. Fetches a target URL server-side through an SSRF-safe validator (or accepts `{ "html": "..." }` for localhost Raw HTML mode), parses `<head>` metadata and GEO signals with `cheerio`, checks `og:image` health and `/llms.txt` in parallel, and returns structured `meta`, `imageHealth`, `llmsTxt`, and `audit` JSON.

### `GET /api/v1/og`

Generates a `1200×630` PNG social card via `next/og` with `Cache-Control: public, max-age=86400, s-maxage=86400`.

Query parameters: `title`, `subtitle`, `domain`, `template` (`minimalist` | `blog` | `saas`), `theme` (`light` | `dark`), `accent`, `logo`.

*(Unversioned `/api/analyze` and `/api/og` remain available as backwards-compatible aliases to `v1`.)*

## Security & Privacy

- **Zero storage:** No user accounts, no database, and no tracking cookies. URLs and HTML are processed transiently in memory.
- **SSRF defense-in-depth:** Every server-side outbound fetch (page HTML, `og:image` checks, `/llms.txt`, redirect hops, and external `logo` URLs in `/api/v1/og`) enforces `http:`/`https:` only, rejects URL credentials, resolves DNS to block loopback, private, link-local, CGNAT, NAT64, IPv4-mapped IPv6, and cloud metadata IP ranges, caps redirects (max 3) and response sizes, and enforces strict timeouts.
- **Reporting vulnerabilities:** Please report security issues privately via GitHub **Security Advisories (Private Vulnerability Reporting)** rather than opening a public issue.

## Deploy Your Own

Unfurl is stateless and requires no database. Import the repository into **Vercel** and deploy with the default Next.js preset.

**Optional environment variables (recommended for public production):**
- `NEXT_PUBLIC_SITE_URL` — Your deployed domain (e.g., `https://unfurl-meta.vercel.app`) for canonical self-metadata.
- `UNFURL_TOKEN_SECRET` — Random secret used to sign 15-minute `/api/v1/analyze` request tokens.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY` — Enables Cloudflare Turnstile bot protection on `/api/v1/analyze`.

## Documentation

- [How the Audit Engine Works](./docs/audit-engine.md) — Scoring formula, all 5 audit categories (OG, SEO & GEO), `og:image` header sniffing, and Quick Fix rules.
- [How the "Fix with AI" Prompt Is Generated](./docs/ai-fix-prompt.md) — `live → target` diffing, GEO JSON-LD & `/llms.txt` templates, and stack-agnostic prompt design.
- [Project Specification](./docs/unfurl_project_specification.md) — Original product architecture, UI layout, and branding spec.

## Contributing

Contributions are welcome:

1. Fork the repository and branch off `development` (`git checkout -b feat/your-feature`).
2. Keep changes focused and add unit tests for domain logic or API changes.
3. Verify `npm run lint`, `npm run typecheck`, and `npm test` all pass.
4. Open a pull request targeting `development`.

## License

Released under the **GNU General Public License v3.0 (GPL-3.0)** — free and open source forever. See [LICENSE](./LICENSE) for full terms.
