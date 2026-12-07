# How the Audit Engine Works

Unfurl's audit engine is a pure, deterministic TypeScript module (`src/lib/audit.ts`) that runs **identically on both the server** (`POST /api/v1/analyze`) **and the client** (live re-auditing as users edit fields in the Meta Editor).

## Scoring Formula

Every page starts at **100** and loses points for unresolved findings:

```text
score = clamp(100 - (errors * 12) - (warnings * 4), 0, 100)
```

| Score Range | Status Label | Meaning |
| :--- | :--- | :--- |
| **85–100** | Share-ready | Core Open Graph, SEO, and GEO tags are healthy. |
| **60–84** | Needs polish | Link will unfurl, but has warnings or missing secondary tags. |
| **0–59** | Missing key tags | Missing critical tags or broken image assets. |

## Audit Categories & Rules

### 1. Missing Core Tags
Each missing core tag is graded as an **error** (`-12` points):

| Rule ID | Tag | Why It Matters |
| :--- | :--- | :--- |
| `core-title` | `<title>` | Required for search engine results and browser tabs. |
| `core-description` | `meta[name="description"]` | Prevents Google from synthesizing a random snippet. |
| `core-og-title` | `og:title` | Primary headline on Facebook, LinkedIn, Discord, and Slack. |
| `core-og-description` | `og:description` | Summary text shown beneath social preview headlines. |
| `core-og-image` | `og:image` | Required for rich visual cards on social and messaging platforms. |
| `core-og-url` | `og:url` | Consolidates shares and engagement to one canonical share URL. |
| `core-twitter-card` | `twitter:card` | Required by X (Twitter) to render a rich link card. |

### 2. Character Limits
Length checks use the effective title (`og:title || <title>`) and effective description (`og:description || meta description`):

| Rule ID | Check | Pass Range | Warning Condition (`-4`) |
| :--- | :--- | :--- | :--- |
| `len-title` | Title length | `15–60` chars | `< 15` chars or `> 60` chars |
| `len-description` | Description length | `50–160` chars | `< 50` chars or `> 160` chars |

### 3. Image Health
Image checks validate both the raw tag value and live server-side telemetry (`src/lib/image-health.ts`):

| Rule ID | Check | Severity | Trigger |
| :--- | :--- | :--- | :--- |
| `img-absolute` | Absolute URL | Error (`-12`) | `og:image` uses a relative path (e.g. `/og.png`) instead of `http://` or `https://`. |
| `img-reachable` | HTTP reachability | Error (`-12`) | Image fails to fetch or returns non-`2xx` status. |
| `img-type` | Content-Type | Error (`-12`) | Response `Content-Type` does not start with `image/`. |
| `img-size` | File size | Error (`-12`) | `Content-Length` / `Content-Range` exceeds **5 MB** (`5,242,880` bytes). |
| `img-dimensions` | Pixel dimensions | Warning (`-4`) | Width `< 600px` or height `< 315px` (recommended: `1200×630px`). |

**How image telemetry is collected without downloading full files:**
1. Sends an SSRF-safe `HEAD` request (`src/lib/ssrf.ts`) to inspect HTTP status, `Content-Type`, and `Content-Length`.
2. If the server rejects `HEAD` (`403`/`405`/`501`) or dimensions are not declared in `og:image:width`/`height`, falls back to a bounded `GET` with `Range: bytes=0-65535` (max 64 KB) and parses pixel dimensions directly from PNG, JPEG, GIF, or WebP headers.

### 4. Platform Fallbacks

| Rule ID | Check | Severity | Trigger |
| :--- | :--- | :--- | :--- |
| `fallback-twitter-card` | X card format | Warning (`-4`) | `twitter:card` is `"summary"` instead of `"summary_large_image"`. |
| `fallback-canonical` | Canonical link | Warning (`-4`) | Missing `<link rel="canonical">`. |

### 5. GEO / AI Readiness
Checks whether generative AI answer engines (ChatGPT Search, Perplexity, Google AI Overviews, Claude) can accurately index, attribute, and cite the page:

| Rule ID | Check | Severity | Trigger |
| :--- | :--- | :--- | :--- |
| `geo-jsonld` | JSON-LD structured data | Warning (`-4`) | No valid `<script type="application/ld+json">` with a Schema.org `@type` found. |
| `geo-robots` | AI & search indexing | Error (`-12`) | `meta[name="robots"]` contains `noindex` or `noai`. |
| `geo-lang` | Document language | Warning (`-4`) | Missing `<html lang="...">` attribute. |
| `geo-llms-txt` | `/llms.txt` availability | Warning (`-4`) | Live URL mode only: parallel SSRF-safe `HEAD /llms.txt` check did not return a `2xx` text/markdown response. |

## Quick Fix (`applyQuickFixes`)

Clicking **Quick Fix** runs `applyQuickFixes(meta)` in `src/lib/audit.ts`, which safely fills missing tags from existing scraped values without inventing copy:
- Copies `<title>` ↔ `og:title` and `meta description` ↔ `og:description` when one side is missing.
- Copies `canonical` ↔ `og:url` (falling back to the analyzed `sourceUrl`).
- Defaults missing or `"summary"` `twitter:card` to `"summary_large_image"`.
- Resolves a relative `og:image` path to its absolute URL (or falls back to `twitter:image` if available).

Quick Fix **never modifies the user's live site** — it highlights patched fields in the editor and guides the user to copy the exported code or use **Fix with AI**.

## Contributing New Audit Rules

When adding or tuning a rule:
1. Keep all scoring logic in `src/lib/audit.ts` (never duplicate rules in UI components or API routes).
2. Route any new server-side network checks through `safeFetch` in `src/lib/ssrf.ts` and run them in parallel with `checkOgImageHealth` in `src/app/api/v1/analyze/route.ts`.
3. Add unit tests covering both pass and fail/warn cases in `src/lib/core.test.ts`.
4. Update this document so the public baseline stays in sync.
