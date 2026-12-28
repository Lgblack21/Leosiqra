declare const SKEMA_DEMO: string[];

declare module 'demo:worker' {
  const worker: { fetch(request: Request, env: unknown): Promise<Response> };
  export default worker;
}
