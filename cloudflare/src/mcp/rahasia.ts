import { toBase64Url } from "../dasar/kripto";

export const mcpRandomSecret = (prefix: string) =>
  prefix + toBase64Url(crypto.getRandomValues(new Uint8Array(32)).buffer as ArrayBuffer);
