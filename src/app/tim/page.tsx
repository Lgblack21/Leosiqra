'use client';

import { StaffApp } from '@/components/tim/StaffApp';
import { TimInstall } from '@/components/install/TimInstall';
import { TimSplash } from '@/components/tim/TimSplash';

export default function TimPage() {
  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <StaffApp />
      <TimInstall />
      <TimSplash />
    </div>
  );
}
