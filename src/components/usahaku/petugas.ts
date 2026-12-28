'use client';

import { createContext, useContext } from 'react';

export type Petugas = { kasName: string | null };
export const PetugasCtx = createContext<Petugas | null>(null);
export const usePetugas = () => useContext(PetugasCtx);
