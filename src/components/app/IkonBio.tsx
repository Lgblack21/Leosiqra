import { Fingerprint, ScanFace } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { JenisBio } from '@/lib/kunciAplikasi';

/** Ikon biometrik sesuai HP: wajah, sidik jari, atau keduanya. */
export function IkonBio({ jenis, size = 20, className }: { jenis: JenisBio; size?: number; className?: string }) {
  if (jenis === 'keduanya') {
    return (
      <span className={cn('inline-flex items-center gap-0.5', className)}>
        <Fingerprint size={size} />
        <ScanFace size={size} />
      </span>
    );
  }
  const Ikon = jenis === 'faceid' || jenis === 'wajah' ? ScanFace : Fingerprint;
  return <Ikon size={size} className={className} />;
}
