'use client';

import { useEffect, useRef, useState } from 'react';

export function FadeImg(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (ref.current?.complete && ref.current.naturalWidth > 0) setReady(true);
  }, [props.src]);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      alt=""
      {...props}
      onLoad={(e) => {
        setReady(true);
        props.onLoad?.(e);
      }}
      data-siap={ready || undefined}
      className={`app-gambar ${props.className ?? ''}`}
    />
  );
}
