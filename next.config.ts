import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  serverExternalPackages: ['cheerio', 'yt-search', 'youtube-sr'],
};

export default nextConfig;
