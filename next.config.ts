import type { NextConfig } from "next";

const OG_FONT_TRACES = [
  "./node_modules/geist/dist/fonts/geist-sans/Geist-Regular.ttf",
  "./node_modules/geist/dist/fonts/geist-sans/Geist-Bold.ttf",
  "./node_modules/geist/dist/fonts/geist-mono/GeistMono-Regular.ttf",
];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/v1/og": OG_FONT_TRACES,
    "/api/og": OG_FONT_TRACES,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
