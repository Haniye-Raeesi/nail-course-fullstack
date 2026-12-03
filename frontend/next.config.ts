import type { NextConfig } from "next";

const apiOrigin =
  process.env.NAILCOURSE_API_ORIGIN ?? "http://localhost:5281";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/spotx",
        destination: `${apiOrigin}/spotx`,
      },
    ];
  },
};

export default nextConfig;






