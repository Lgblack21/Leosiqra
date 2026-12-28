'use client';

import { useEffect, useRef } from 'react';

export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: 'div' | 'section' | 'li';
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.reveal = 'tunggu';
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
        el.dataset.reveal = 'masuk';
        io.disconnect();
      },
      { rootMargin: '0px 0px -80px 0px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.reveal;
    };
  }, []);
  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={className}
      style={{ '--reveal-y': `${y}px`, '--reveal-jeda': `${delay}s` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}
