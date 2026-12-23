// Pengganti "cloudflare:workers" di demo: Durable Object realtime tidak dipakai di browser.
export class DurableObject {
  constructor(
    protected ctx: unknown,
    protected env: unknown,
  ) {}
}
