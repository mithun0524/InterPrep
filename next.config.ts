import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Resume PDFs up to 2 MB arrive as ~2.8 MB of base64; the default server action limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
