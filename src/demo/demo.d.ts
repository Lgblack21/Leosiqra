/** Skema SQLite hasil skema produksi + migrasi, disisipkan saat build (scripts/buat-demo.mjs). */
declare const SKEMA_DEMO: string[];

/** Worker asli (cloudflare/src/index.ts), dipasang lewat alias esbuild supaya tipe Cloudflare tidak ikut ke tsc web. */
declare module 'demo:worker' {
  const worker: { fetch(request: Request, env: unknown): Promise<Response> };
  export default worker;
}
