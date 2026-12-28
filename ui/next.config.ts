import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Version dyal l-app (lib/lifeline.ts: "version jdida" wla l-page t-9etlat?)
  env: { NEXT_PUBLIC_BUILD: (process.env.VERCEL_GIT_COMMIT_SHA ?? "dev").slice(0, 7) },
  // Bla logo dyal Next.js f z-zawya (mode dev)
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Les pages l-9dam (dashboard / read) t-jem3o f /khatma -> redirect bach links l-9dam ma ytherssouch
  async redirects() {
    return [
      { source: "/dashboard", destination: "/home", permanent: false },
      { source: "/read/:surahId", destination: "/khatma", permanent: false },
    ];
  },
};

export default nextConfig;