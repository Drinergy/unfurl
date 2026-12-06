import type { OgBuilderState, OgTemplate, OgTheme } from "./types";

const VALID_TEMPLATES: readonly OgTemplate[] = ["minimalist", "blog", "saas"];
const VALID_THEMES: readonly OgTheme[] = ["light", "dark"];
const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const DEFAULT_OG_STATE: OgBuilderState = {
  title: "Inspect, audit, and generate Open Graph cards.",
  subtitle: "Free meta tag debugger, live social previews, and dynamic 1200×630 OG image builder.",
  domain: "unfurl.dev",
  template: "minimalist",
  theme: "light",
  accent: "#09090B",
  logo: "",
};

function clampText(value: string | null | undefined, maxLen: number, fallback: string): string {
  const cleaned = (value ?? "").replace(/\s+/g, " ").trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

/**
 * Sanitizes and clamps query parameters for GET /api/og.
 */
export function parseOgParams(params: URLSearchParams): OgBuilderState {
  const rawTemplate = (params.get("template") ?? "").toLowerCase() as OgTemplate;
  const template: OgTemplate = VALID_TEMPLATES.includes(rawTemplate)
    ? rawTemplate
    : DEFAULT_OG_STATE.template;

  const rawTheme = (params.get("theme") ?? "").toLowerCase() as OgTheme;
  const theme: OgTheme = VALID_THEMES.includes(rawTheme) ? rawTheme : DEFAULT_OG_STATE.theme;

  const rawAccent = (params.get("accent") ?? "").trim();
  const accent = HEX_COLOR_RE.test(rawAccent)
    ? rawAccent
    : theme === "dark"
      ? "#FAFAFA"
      : "#09090B";

  const rawLogo = (params.get("logo") ?? "").trim().slice(0, 500);

  return {
    title: clampText(params.get("title"), 100, DEFAULT_OG_STATE.title),
    subtitle: clampText(params.get("subtitle"), 180, DEFAULT_OG_STATE.subtitle),
    domain: clampText(params.get("domain"), 60, DEFAULT_OG_STATE.domain),
    template,
    theme,
    accent,
    logo: rawLogo,
  };
}

/**
 * Builds a relative /api/og?... query URL from builder state.
 */
export function buildOgImagePath(state: OgBuilderState): string {
  const params = new URLSearchParams();
  if (state.title.trim()) params.set("title", state.title.trim().slice(0, 100));
  if (state.subtitle.trim()) params.set("subtitle", state.subtitle.trim().slice(0, 180));
  if (state.domain.trim()) params.set("domain", state.domain.trim().slice(0, 60));
  params.set("template", state.template);
  params.set("theme", state.theme);
  if (HEX_COLOR_RE.test(state.accent.trim())) {
    params.set("accent", state.accent.trim());
  }
  if (state.logo.trim()) {
    params.set("logo", state.logo.trim().slice(0, 500));
  }
  return `/api/v1/og?${params.toString()}`;
}
