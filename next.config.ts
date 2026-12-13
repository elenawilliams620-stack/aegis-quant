import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Turbopack scoped to this repo: C:\Users\musaz has an unrelated
  // package-lock.json that it would otherwise try to walk up into.
  turbopack: {
    root: __dirname,
  },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
