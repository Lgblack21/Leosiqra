import type { NextConfig } from "next";
import { readFileSync } from "node:fs";

// Dua jalur versi di package.json (dinaikkan lewat `npm run versi`, lihat CHANGELOG.md):
// - "version"    = versi Web (situs + PWA), naik tiap rilis web.
// - "appVersion" = versi Aplikasi (APK Android + iOS), naik hanya kalau bagian native berubah.
// Nomor build diisi workflow deploy (nomor run); build lokal tanpa nomor.
const { version, appVersion } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
  appVersion: string;
};

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: version,
    NEXT_PUBLIC_NATIVE_VERSION: appVersion,
    NEXT_PUBLIC_APP_BUILD: process.env.LEOSIQRA_BUILD ?? "",
  },
};

export default nextConfig;
