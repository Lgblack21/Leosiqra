'use client';

import { BrandSplash } from '@/components/app/BrandSplash';

interface SplashScreenProps {
  ready: boolean;
  userName?: string | null;
  userPhoto?: string | null;
}

export function SplashScreen({ ready, userName }: SplashScreenProps) {
  return <BrandSplash ready={ready} badge="Input Cepat" greetingName={userName} />;
}
