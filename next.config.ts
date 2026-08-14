import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the dev server's client assets (HMR, chunks) to load when the app is
  // opened over Tailscale or the LAN instead of localhost. Without this, Next 16
  // blocks cross-origin dev requests, which breaks hydration (clicks do nothing)
  // and asset loading (oversized icons).
  allowedDevOrigins: [
    "100.126.54.9", // Tailscale IP (macs-mac-mini)
    "macs-mac-mini",
    "macs-mac-mini.taile74c4c.ts.net",
    "192.168.12.135", // LAN
    "192.168.12.121",
  ],
};

export default nextConfig;
