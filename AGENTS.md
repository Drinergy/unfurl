# Unfurl

Stateless, zero-database Next.js (App Router) + Tailwind CSS web tool to inspect, audit, preview, and generate Open Graph & Meta tags, including a free `next/og` Dynamic OG Image Builder. Deployed on **Vercel**.

## Context Pointers

- **Product spec:** Read `docs/unfurl_project_specification.md` before implementing or changing audit rules, platform preview cards, code exporters, `/api/analyze`, `/api/og`, page layout, or visual styling.
- **Tickets:** Check `.scratch/unfurl/issues/` when picking up the next unblocked vertical slice or verifying acceptance criteria.

## Engineering Loop Playbook

1. **Branch first:** Work on a feature branch (e.g., `feat/<slug>`). Keep `main` clean for reviewed merges.
2. **Scope discipline:** Implement one ticket's acceptance criteria at a time in a narrow, demoable vertical slice (API + UI + tests). Reject scope creep and speculative abstractions (YAGNI).
3. **Deep, reusable modules:** Centralize pure domain logic in shared modules (`lib/ssrf.ts`, `lib/parser.ts`, `lib/audit.ts`, `lib/exporters.ts`, `lib/og.ts`) so routes, Raw HTML mode, and UI components share one source of truth with zero duplicated rules.
4. **Tight test loop:** Write failing unit tests first for URL/SSRF validation, HTML parsing, audit scoring, code export escaping, rate limiting, and `/api/og` parameter sanitization, then implement to green.
5. **Pre-ship gate (`ponytail-review`):** Before committing and pushing, run a `ponytail-review` pass checking correctness, security, load/edge cases, test coverage, and leanness, then verify `lint`, `typecheck`, `test`, and `build` all pass cleanly.

## Architectural & Security Invariants

- **Stateless & zero-DB:** Keep the app database-free; encode shareable state in URL query parameters (`/?url=...`, `/api/og?...`).
- **SSRF defense-in-depth:** Route every server-side outbound fetch—`/api/analyze` HTML fetches, `og:image` `HEAD`/range checks, redirect hops, and any external `logo` in `/api/og`—through `lib/ssrf.ts`. Enforce `http:`/`https:` only, strip/reject URL credentials, resolve DNS to block loopback, private, link-local, CGNAT, and cloud metadata (`169.254.169.254`) IPv4/IPv6 ranges, re-validate every redirect hop (max 3), cap response size, and enforce a ~5s timeout.
- **XSS & injection hygiene:** Render scraped metadata exclusively as React text/safe attributes (avoid `dangerouslySetInnerHTML`), validate external URLs rendered in `href`/`src` as `http:`/`https:` (rejecting `javascript:`/`data:`), properly escape HTML and JS/TS strings in code exporters, and return safe error messages without leaking internal stack traces or resolved private IPs.
- **Satori constraints for `/api/og`:** Build `next/og` (`ImageResponse`) templates with flexbox and inline styles using bundled font buffers, clamp all query parameter lengths, and return `Cache-Control: public, max-age=86400, s-maxage=86400`.
- **Default workspace state:** Pre-load the workspace from a static local sample fixture on initial render so page loads stay instant and avoid firing `/api/analyze` automatically; trigger live fetches only on user submission, sample chip click, or `?url=` query param.
- **Visual discipline:** Keep the UI strictly high-contrast monochrome (`#FAFAFA` canvas, `#FFFFFF` cards, `1px solid #E4E4E7` borders, `#09090B` primary actions, Geist + Geist Mono) and reserve color exclusively for audit status (muted green pass, amber warning, red error).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
