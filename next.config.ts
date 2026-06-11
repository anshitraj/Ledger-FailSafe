import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@ledgerhq/device-management-kit",
    "@ledgerhq/device-transport-kit-speculos",
    "@ledgerhq/device-signer-kit-ethereum",
    "@ledgerhq/context-module",
    "@anthropic-ai/sdk",
  ],
};

export default nextConfig;
