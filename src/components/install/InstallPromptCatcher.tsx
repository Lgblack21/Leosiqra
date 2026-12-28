'use client';

import { useEffect } from 'react';
import { startInstallPromptCapture } from '@/lib/pwaInstall';

export function InstallPromptCatcher() {
  useEffect(() => {
    startInstallPromptCapture();
  }, []);
  return null;
}
