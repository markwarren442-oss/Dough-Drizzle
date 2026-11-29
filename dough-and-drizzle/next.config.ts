import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // allowedDevOrigins is for local LAN dev only — safe to keep
  allowedDevOrigins: ['192.168.1.12', '192.168.1.*', 'localhost:3000'],
  // Removed cacheComponents & partialPrefetching — unstable flags that break Vercel deploys
};

export default nextConfig;
