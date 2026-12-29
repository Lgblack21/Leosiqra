export class DurableObject {
  constructor(
    protected ctx: unknown,
    protected env: unknown,
  ) {}
}

export const waitUntil = (tugas: Promise<unknown>) => void tugas;
