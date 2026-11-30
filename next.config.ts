import type { NextConfig } from "next";

const commonHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
];

const protectedPaths = ["/account", "/settings", "/research", "/progress", "/vocabulary", "/teacher/:path*", "/learn/course/:path*", "/api/teacher/:path*"];

const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { "/teacher/courses/library": ["./public/audio/**/*.mp3"] },
  async headers() {
    return [
      { source: "/:path*", headers: commonHeaders },
      ...protectedPaths.map((source) => ({ source, headers: [{ key: "Cache-Control", value: "private, no-store" }] })),
    ];
  },
};

export default config;
