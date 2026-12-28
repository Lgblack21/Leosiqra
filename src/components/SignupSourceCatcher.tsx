'use client';

import { useEffect } from 'react';
import { captureSignupSource, captureReferralCode } from '@/lib/signupSource';

export function SignupSourceCatcher() {
  useEffect(() => {
    captureSignupSource();
    captureReferralCode();
  }, []);
  return null;
}
