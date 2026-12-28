export const Buffer = {
  from: (teks: string) => Uint8Array.from(atob(teks), (c) => c.charCodeAt(0)),
};
