'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { animate, useMotionValue } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  format: (n: number) => string;
  className?: string;
}

export function AnimatedNumber({ value, format, className }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(value);
  const formatRef = useRef(format);

  useLayoutEffect(() => {
    formatRef.current = format;
    if (ref.current) ref.current.textContent = format(motionValue.get());
  });

  useEffect(() => {
    const from = motionValue.get();
    if (from === value) return;
    if (from === 0) {
      motionValue.set(value);
      if (ref.current) ref.current.textContent = formatRef.current(value);
      return;
    }
    const controls = animate(motionValue, value, {
      duration: 0.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = formatRef.current(v);
      },
    });
    return () => {
      controls.stop();
      motionValue.set(value);
    };
  }, [value, motionValue]);

  return <span ref={ref} className={className} />;
}
