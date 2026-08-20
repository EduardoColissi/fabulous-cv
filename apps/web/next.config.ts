import type { NextConfig } from "next";

/**
 * Security headers, applied to every response.
 *
 * Deliberately absent: `X-Robots-Tag: noindex`. This site exists to be read by
 * crawlers and by the LLMs behind them — blocking indexing would defeat its
 * whole purpose.
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,

  /**
   * Packages ship raw TypeScript instead of a built `dist/`, so the app has to
   * compile them. This is what makes "I edited the package and the app did not
   * see it" impossible.
   */
  transpilePackages: ["@cv/data"],

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
