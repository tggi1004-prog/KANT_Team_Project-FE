import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // db/seed.sql의 products.image_url 도메인 (next/image 원격 이미지 허용 목록)
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.daisomall.co.kr" },
      { protocol: "https", hostname: "www.ikea.com" },
      { protocol: "https", hostname: "3p-image.kurly.com" },
      { protocol: "https", hostname: "prs.ohousecdn.com" },
      { protocol: "https", hostname: "img.netpx.co.kr" },
      { protocol: "https", hostname: "product.mujikorea.co.kr" },
      { protocol: "https", hostname: "thumbnail.coupangcdn.com" },
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
