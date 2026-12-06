# Unfurl — Meta Tag & Open Graph Preview, Audit & Generator Tool

**Unfurl** is a free, developer-friendly web tool to inspect, audit, preview, and generate Open Graph and Meta tags—including a **free Dynamic OG Image Builder** (a feature commonly paywalled by competitors).

## 1. Tech Stack & Hosting

* **Framework:** Next.js (App Router)
* **Styling:** Tailwind CSS
* **HTML Parsing:** `cheerio` (lightweight server-side scraper)
* **OG Image Generation:** `next/og` (`ImageResponse` via Satori + Resvg)
* **Database:** None (stateless, zero-cost architecture)

### Free Hosting Options

* **Vercel (Hobby):** Best for fastest zero-config setup and non-commercial/portfolio use.
* **Cloudflare Workers (via `@opennextjs/cloudflare`):** Best if you plan to monetize later (ads/sponsorships) or need higher free-tier bandwidth.
* **Netlify:** Good middle ground for simple Git-based deployments.

## 2. Core Features

### A. URL Audit & Health Review

When a user submits a URL, Unfurl's backend scrapes the `<head>` metadata, grades the implementation, and highlights errors or optimization opportunities.

| Check Category | What Gets Checked | Example Feedback |
| :--- | :--- | :--- |
| **Missing Core Tags** | `<title>`, `meta description`, `og:title`, `og:description`, `og:image`, `og:url`, `twitter:card` | **Error:** Missing `og:image` — links will appear without a preview image on Facebook and LinkedIn. |
| **Character Limits** | Title and description length against platform truncation limits | **Warning:** Title is 78 chars (recommended: 50–60). It may be truncated on Google and X. |
| **Image Health** | `HEAD` request to `og:image` checking HTTP status, absolute vs. relative URL, file size, and dimensions | **Error:** Image uses a relative path (`/og.png`) instead of an absolute URL (`https://...`), or exceeds 5MB. |
| **Platform Fallbacks** | `twitter:card` value (`summary_large_image` vs. `summary`) and canonical URL presence | **Tip:** Use `summary_large_image` for a full-width card on X (Twitter). |

* **Audit Score:** Displays a quick **Pass / Warning / Fail** breakdown (or score out of 100).
* **Quick Fix:** A **"Fix Missing Tags"** button that auto-populates the interactive generator with the scraped values so users can patch issues immediately.

### B. Multi-Platform Live Previews

Real-time, pixel-accurate card previews that update as the user edits their tags:

* **Social Media:** Facebook, X (Twitter), LinkedIn
* **Messaging Apps:** Discord, Slack, WhatsApp / iMessage
* **Search Engines:** Google Search snippet (Desktop & Mobile)

### C. Interactive Meta Tag Generator

Allows users to edit scraped metadata or build tags from scratch with live preview updates.

* **Multi-Format Code Export:**
  * Standard **HTML** (`<meta>` tags)
  * **Next.js App Router** (`export const metadata = { ... }`)
* **Localhost / Raw HTML Mode:** A tab where developers can paste raw `<head>` HTML directly to test pages running on `localhost` before deploying.

### D. Free Dynamic OG Image Builder *(Paywalled Feature Made Free)*

Powered by `next/og`, allowing users to generate `1200×630` social cards without a subscription.

* **Preset Templates:** Minimalist, Blog Post, SaaS Product, Dark/Light mode.
* **Live Controls:** Customize title, subtitle, domain/handle, accent color, and logo.
* **Export Options:**
  * Download as a `1200×630` PNG.
  * Copy a hosted dynamic URL (e.g., `/api/og?title=Hello&theme=dark`) to paste directly into `<meta property="og:image">`.

### E. High-Value Extras

* **Shareable Audit Links:** Store the target URL in the query string (`/?url=example.com`) so users can share audit results with teammates or clients.
* **Official Cache Debugger Links:** Direct shortcuts to the Facebook Sharing Debugger, LinkedIn Post Inspector, and X Card Validator so users can clear cached previews after updating their site.

## 3. UI/UX & Single-Page Layout

Unfurl uses a **tool-first, zero-fluff single-page architecture** where the landing page *is* the workspace—no marketing filler or multi-page navigation.

### Page Structure

1. **Minimal Top Bar:**
   * **Left:** Unfurl logo + wordmark.
   * **Right:** Utility icons only (Theme toggle, "How it works" modal, GitHub/Share link).
2. **Command Hero (Above the Fold):**
   * **Headline:** *"Inspect, audit, and generate Open Graph cards."*
   * **Primary Input:** Centered URL bar with an **"Unfurl"** CTA button.
   * **Mode Switcher:** Subtle pill toggle (`URL` | `Raw HTML`) for testing `localhost` pages.
   * **Sample Chips:** Quick-try links (`stripe.com`, `linear.app`, `github.com`) for instant one-click demos.
3. **Split-Screen Workspace (Immediately Below):**
   * Pre-loaded with a default sample URL so the workspace is never empty.
   * **Left Column (40% width — Edit & Audit):**
     * Compact **Health Audit Strip** (score + expandable Pass / Warn / Fail pills).
     * **Meta Editor** (Title, Description, Image URL inputs with live character counters).
     * **OG Image Builder Tab** to switch into the free `1200×630` card generator inline.
   * **Right Column (60% width — Preview & Export):**
     * **Sticky Preview Canvas** showing live social and search cards.
     * **View Toggle** between **Grid View** (all platforms) and **Focus View** (single platform).
     * **Sticky Code Export Bar** with one-click copy for **HTML** and **Next.js `metadata`**.

## 4. Visual Direction & Branding

* **Color Palette:** High-contrast monochrome—crisp off-white (`#FAFAFA`) canvas, pure white cards, hairline borders (`1px solid #E4E4E7`), and ink-black (`#09090B`) primary buttons. Color is reserved strictly for audit status (muted green for pass, amber for warning, red for error).
* **Typography:** Clean geometric sans-serif (**Geist** or **Inter**) for UI paired with monospace (**Geist Mono** or **JetBrains Mono**) for URLs, character counts, and `<meta>` code blocks.
* **Signature Micro-Interaction:** A subtle 200ms vertical unfolding/expanding transition on the preview cards when a URL is submitted.

### Logo Direction

Monochrome geometric SVG mark optimized for `16×16` favicons and `32×32` headers, paired with a lowercase **`unfurl`** wordmark:

1. **The Z-Fold Card (Recommended):** Three narrow, angled slabs unfolding outward like a link expanding into a preview card.
2. **The Corner Peel:** A clean rounded square with the top-right corner folded/peeling back.
3. **The Unrolling `U` Monogram:** A minimalist lowercase `u` with the right stroke curling outward like a scroll.

## 5. API Architecture

### `POST /api/analyze` (or `GET /api/analyze?url=...`)

1. Validates the input URL (blocks private/localhost IPs to prevent SSRF).
2. Fetches the target HTML server-side with a standard `User-Agent` header and a short timeout (e.g., 5 seconds).
3. Parses `<title>`, `<meta>`, and `<link rel="canonical">` tags using `cheerio`.
4. Sends a `HEAD` request to the `og:image` URL to verify it returns `200 OK` and checks `Content-Length` / `Content-Type`.
5. Runs the audit rules and returns structured JSON (`meta` + `audit` score, errors, warnings, passed checks).

### `GET /api/og`

1. Reads query parameters (`title`, `subtitle`, `theme`, `template`, `accent`).
2. Renders a `1200×630` PNG using `ImageResponse` from `next/og`.
3. Sets `Cache-Control: public, max-age=86400, s-maxage=86400` headers to leverage CDN caching and keep serverless usage minimal.

## 6. Suggested Build Roadmap

1. **Phase 1 (MVP):** Single-page layout, URL input, `/api/analyze` scraper + audit engine, and live previews for X, Facebook, LinkedIn, and Google.
2. **Phase 2 (Generator):** Interactive tag editor, HTML & Next.js code export, and Raw HTML paste mode.
3. **Phase 3 (OG Builder):** `/api/og` dynamic image route with 3–4 templates and PNG download.
4. **Phase 4 (Polish):** Shareable audit URLs, rate limiting, and deployment to Vercel or Cloudflare.