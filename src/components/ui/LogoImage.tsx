'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { LOGO_DOMAINS } from '@/lib/indonesianBanks';

interface LogoImageProps {
  src: string | undefined | null;
  alt: string;
  fallbackText: string;
  className?: string;
  fallbackIcon?: React.ReactNode;
}

export const LogoImage = ({ src, alt, fallbackText, className, fallbackIcon }: LogoImageProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [fallback, setFallback] = useState<{ of: string; src: string } | null>(null);
  const resolvedSrc = useMemo(() => {
    if (!src) return null;

    if (src.includes('google.com/imgres') || src.includes('imgurl=')) {
      try {
        const urlObj = new URL(src);
        const imgUrl = urlObj.searchParams.get('imgurl');
        if (imgUrl) {
          return decodeURIComponent(imgUrl);
        }
      } catch (e) {
        console.error('Failed to parse Google Image URL:', e);
      }
    }

    if (src.includes('google.com/s2/favicons')) {
      try {
        const u = new URL(src);
        const domain = u.searchParams.get('domain');
        const size = u.searchParams.get('sz') || '128';
        if (domain && LOGO_DOMAINS.has(domain.toLowerCase())) return `/logos/${domain.toLowerCase()}.png`;
        if (domain)
          return `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&url=${encodeURIComponent(`https://${domain}`)}&size=${size}`;
      } catch {
      }
    }

    return src;
  }, [src]);
  const hasError = !!resolvedSrc && failedSrc === resolvedSrc;
  const shownSrc = resolvedSrc && fallback?.of === resolvedSrc ? fallback.src : resolvedSrc;
  const fallbackSrc = fallback?.of === resolvedSrc ? fallback.src : null;

  if (!resolvedSrc || hasError) {
    return (
      <div
        className={`${className} bg-slate-50 text-slate-400 flex items-center justify-center fs-8 font-black overflow-hidden`}
      >
        {fallbackIcon || fallbackText}
      </div>
    );
  }

  return (
    <Image
      src={shownSrc ?? ''}
      alt={alt}
      width={96}
      height={96}
      unoptimized
      className={className}
      onLoad={(e) => {
        if (
          resolvedSrc.includes('gstatic.com/faviconV2') &&
          e.currentTarget.naturalWidth > 0 &&
          e.currentTarget.naturalWidth <= 16
        )
          setFailedSrc(resolvedSrc);
      }}
      onError={() => {
        const local = /^\/logos\/([a-z0-9.-]+)\.png$/.exec(resolvedSrc);
        if (local && fallbackSrc !== `/api/logo?d=${local[1]}`) {
          setFallback({ of: resolvedSrc, src: `/api/logo?d=${local[1]}` });
          return;
        }
        console.warn(`Failed to load image: ${shownSrc}`);
        setFailedSrc(resolvedSrc);
      }}
      referrerPolicy="no-referrer"
    />
  );
};
