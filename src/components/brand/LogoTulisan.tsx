import { cn } from '@/lib/utils';

const RASIO = 720 / 194;

export function LogoTulisan({
  tinggi = 24,
  putih = false,
  kilau = false,
  className,
}: {
  tinggi?: number;
  putih?: boolean;
  kilau?: boolean;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label="Leosiqra"
      className={cn('logo-tulisan inline-block', putih && 'logo-tulisan-putih', kilau && 'logo-tulisan-kilau', className)}
      style={{ height: tinggi, width: Math.round(tinggi * RASIO) }}
    />
  );
}
