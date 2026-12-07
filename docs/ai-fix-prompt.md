# How the "Fix with AI" Prompt Is Generated

Unfurl's **Fix with AI** modal (`src/components/AiFixPromptModal.tsx`) calls `generateAiFixPrompt(meta, audit, baselineMeta)` in `src/lib/exporters.ts` to produce a deterministic, stack-agnostic prompt that developers can paste directly into Cursor, Claude Code, Antigravity, Copilot, or any coding agent.

## Inputs

| Input | Purpose |
| :--- | :--- |
| `baselineMeta` | The original metadata scraped from the live URL (or pasted Raw HTML) before any edits. |
| `meta` | The user's current metadata after **Quick Fix** and/or manual edits in the Meta Editor (with any local `/api/v1/og?...` paths qualified to absolute URLs). |
| `audit` | The live `AuditResult` computed by `auditMetadata(meta, imageHealth, llmsTxt)`. |

## Prompt Anatomy

The prompt is assembled in a fixed, predictable section order so coding agents can execute it with minimal ambiguity:

1. **Direct Task Header**
   - Names the target URL and the current Unfurl score (`X/100`, error count, warning count).
2. **`## 1. Metadata Changes to Apply (live -> target)`** *(omitted if no edits were made)*
   - Compares `baselineMeta` against `meta` across 10 core fields (`<title>`, `meta description`, `og:title`, `og:description`, `og:image`, `og:url`, `canonical`, `og:site_name`, `twitter:card`, `twitter:site`).
   - Emits exact per-tag diffs such as:
     ```text
     - `og:title`: (missing) -> "My Site Title"
     - `twitter:card`: "summary" -> "summary_large_image"
     ```
   - Both `meta` and `baselineMeta` qualify relative `/api/v1/og?...` paths identically before diffing so unchanged default fixtures never produce false diffs.
3. **`## Open Graph & SEO Issues to Resolve`** *(omitted if all OG/SEO checks pass)*
   - Lists every remaining non-GEO `error` and `warn` item from `audit.items` with `[ERROR]` / `[WARN]` severity tags and exact remediation messages.
4. **`## GEO / AI Search Readiness Fixes`** *(omitted if all GEO checks pass)*
   - Lists every failing/warning GEO check (`geo-jsonld`, `geo-robots`, `geo-lang`, `geo-llms-txt`).
   - **Conditional Schema.org JSON-LD template:** When `geo-jsonld` is missing, embeds a pre-filled `<script type="application/ld+json">` `WebSite` block populated from the site's actual name, URL, description, and image, instructing the agent to refine `@type` to match the page (`Organization`, `Person`, `SoftwareApplication`, `Article`, etc.).
   - **Conditional `/llms.txt` template:** When `geo-llms-txt` is missing, embeds a pre-filled Markdown `/llms.txt` starter summarizing the site's title, description, and root URL.
5. **`## Target Rendered <head> Reference (Universal HTML)`**
   - Always includes properly escaped standard HTML (`<title>`, `<meta>`, `<link rel="canonical">`) as the universal rendered specification regardless of backend language or framework.
6. **`## Implementation Rules & Verification`**
   - Five concise rules instructing the agent to:
     1. Inspect the repository first and use its native language/framework convention (HTML templates, Laravel Blade, Rails ERB, Django, Go templates, Next.js `metadata`, Astro, Nuxt, etc.) without adding unnecessary dependencies.
     2. Preserve existing per-page dynamic metadata overrides and avoid emitting duplicate `<meta>` tags.
     3. Keep `og:image`, `twitter:image`, `og:url`, and `canonical` as absolute `https://` URLs (`1200×630` recommended, `< 5 MB`).
     4. Declare `<html lang="...">` and ensure public pages do not emit `noindex` or `noai`.
     5. Run the repository's build/check command and verify the rendered `<head>` HTML (and `/llms.txt` if added) before finishing.

## Design Principles

- **Language- & framework-agnostic:** Never assume the target site uses Next.js, TypeScript, or a specific folder layout like `public/`. Use universal HTML `<head>` markup as the ground truth.
- **Deterministic & zero-hallucination:** Every value in the prompt comes strictly from `baselineMeta`, `meta`, and `audit` — no external LLM calls and no fabricated copy.
- **Diff-grounded:** Even after a user clicks **Quick Fix** and brings their local preview score to 100/100, the prompt retains the exact `live -> target` diff so their coding agent knows every change to apply to the real codebase.

## Contributing Prompt Improvements

1. Edit `generateAiFixPrompt` in `src/lib/exporters.ts`.
2. Keep the output concise and checkable — avoid framework lock-in or vague instructions.
3. Update or add assertions in `src/lib/core.test.ts` verifying diff output, OG/SEO issues, GEO templates, and framework-agnostic phrasing.
4. Update this document if sections or rules change.
