import type { NextConfig } from "next";

// STATIC EXPORT ONLY: the out/ directory ships to Firebase Hosting / Amplify and
// is wrapped by Capacitor for iOS/Android. Do not add server features.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
};

export default nextConfig;
