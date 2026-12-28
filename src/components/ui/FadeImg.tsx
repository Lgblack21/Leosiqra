'use client';

import { useEffect, useRef, useState } from 'react';

// <img> yang muncul pelan setelah selesai dimuat (kelas .app-gambar di globals.css),
// supaya gambar tidak "pop" di atas kotak kosong. Gambar dari cache langsung tampil.
export function FadeImg(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- gambar dari cache sudah selesai sebelum hidrasi
    if (ref.current?.complete && ref.current.naturalWidth > 0) setReady(true);
  }, [props.src]);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, tanpa next/image loader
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
