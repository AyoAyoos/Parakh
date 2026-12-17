import type { NextConfig } from "next";

const privateFiles = ["./evaluation/data/**/*", "./*.db*", "./.env*"];
const config: NextConfig = {
  serverExternalPackages: ["@libsql/client"],
  outputFileTracingExcludes: { "/*": privateFiles, "next-server": privateFiles },
};
export default config;
