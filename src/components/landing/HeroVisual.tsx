// Foto hero: laptop dan HP dengan ilustrasi tampilan Leosiqra (angka contoh).
// <img> biasa karena situs diekspor statis: next/image tidak membuat ukuran kecil untuk HP.
export function HeroVisual() {
  return (
    <figure className="relative mx-auto w-full max-w-[760px]">
      <div
        aria-hidden
        className="absolute -inset-x-6 -inset-y-8 rounded-[40px] bg-[radial-gradient(70%_60%_at_60%_40%,rgba(72,165,255,0.28),transparent_75%)]"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/situs/hero-1800.webp"
        srcSet="/images/situs/hero-960.webp 960w, /images/situs/hero-1800.webp 1800w"
        sizes="(min-width: 1024px) 50vw, 100vw"
        width={1800}
        height={1285}
        alt="Seseorang memegang HP dan memakai laptop yang menampilkan Leosiqra: total aset, arus keuangan, dan ringkasan bulan ini"
        fetchPriority="high"
        decoding="async"
        className="relative block h-auto w-full rounded-2xl shadow-[0_40px_80px_-36px_rgba(7,27,89,0.5)] ring-1 ring-brand-navy/10 sm:rounded-3xl"
      />
      <figcaption className="relative mt-3 text-center fs-13 text-slate-600">Ilustrasi tampilan, angka hanya contoh.</figcaption>
    </figure>
  );
}
