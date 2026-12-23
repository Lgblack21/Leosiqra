// Worker hanya memakai Buffer.from(teks, 'base64').
export const Buffer = {
  from: (teks: string) => Uint8Array.from(atob(teks), (c) => c.charCodeAt(0)),
};
