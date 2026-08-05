import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ['yt-search', 'cheerio'],
  
  outputFileTracingIncludes: {
    '/*': ['./node_modules/cheerio/**/*'],
  },
};

export default nextConfig;
