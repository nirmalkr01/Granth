import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep your security headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
        ],
      },
    ];
  },

  images: {
    remotePatterns: [
      // Existing Google profile images
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: "",
        pathname: "/**",
      },
      // ✅ Add your Backblaze B2 S3 endpoint (Europe region)
      {
        protocol: "https",
        hostname: "s3.eu-central-003.backblazeb2.com",
        port: "",
        pathname: "/**",
      },
      // ✅ Optional: Add your secondary Backblaze endpoint (US-West region)
      {
        protocol: "https",
        hostname: "s3.us-west-002.backblazeb2.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
