export default {
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: false },
      { source: "/film.html", destination: "/film", permanent: false },
    ];
  },
  outputFileTracingIncludes: {
    "/game.js": ["./.generated/activities.js"],
    "/export.css": [
      "./app/base.css",
      "./public/fonts.css",
      "./ui/kitten/kitten.css",
      "./ui/teacher-site.css",
      "./ui/teacher-series.css",
      "./ui/games.css",
    ],
  },
  htmlLimitedBots: /.*/,
  devIndicators: false,
  poweredByHeader: false,
  experimental: { cpus: 2 },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      ...[
        "/lesson/:path*",
        "/cabinet/crm/lesson/:id",
        "/cabinet/learn/lesson/:id",
      ].map((source) => ({
        source,
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self), geolocation=()",
          },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      })),
    ];
  },
};
