const API_PATH_RE = /^\/(api|oauth|mcp)(\/|$)|^\/\.well-known\/oauth-/;

export function applySecurityHeaders(request: Request, response: Response): Response {
  if (response.status === 101) return response;
  const isApi = API_PATH_RE.test(new URL(request.url).pathname);
  const wanted: [string, string][] = [
    ["x-content-type-options", "nosniff"],
    ["referrer-policy", "strict-origin-when-cross-origin"],
  ];
  if (isApi) {
    wanted.push(["cache-control", "no-store"], ["x-frame-options", "DENY"]);
  }
  const missing = wanted.filter(([name]) => !response.headers.has(name));
  if (!missing.length) return response;
  const out = new Response(response.body, response);
  for (const [name, value] of missing) out.headers.set(name, value);
  return out;
}
