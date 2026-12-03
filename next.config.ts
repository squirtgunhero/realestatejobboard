import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@libsql/client", "unpdf", "mammoth"],
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
