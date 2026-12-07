import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // ~8 KB of CSS in total: inlining removes the render-blocking request and helps mobile LCP.
  experimental: { inlineCss: true },
  partialPrefetching: true,
};

export default nextConfig;
