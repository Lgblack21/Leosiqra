import Image from 'next/image';

// Tampilan asli aplikasi (tema Astronot, data contoh) di laptop dan HP.
// Tangkapan layarnya di public/images/situs.
export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[720px] pb-8 pl-[4%] pr-[3%] sm:pb-14">
      <div
        aria-hidden
        className="absolute -inset-x-6 -top-8 bottom-0 rounded-[40px] bg-[radial-gradient(70%_60%_at_60%_40%,rgba(72,165,255,0.28),transparent_75%)]"
      />
      <div className="relative">
        <div className="rounded-t-[18px] bg-[#10131a] p-[1.6%] pb-[2%] shadow-[0_40px_80px_-40px_rgba(7,27,89,0.55)]">
          <Image
            src="/images/situs/dasbor-web.webp"
            alt="Dashboard Leosiqra di laptop: saldo bersih, pengeluaran, dan pemasukan bulan ini (data contoh)"
            width={1600}
            height={1000}
            priority
            className="block h-auto w-full rounded-[6px]"
          />
        </div>
        <div aria-hidden className="relative -mx-[5%] h-[10px] rounded-b-[14px] bg-gradient-to-b from-[#d6dce6] to-[#a9b3c3] sm:h-[14px]">
          <span className="absolute left-1/2 top-0 h-[5px] w-[14%] -translate-x-1/2 rounded-b-md bg-[#97a2b4]" />
        </div>
      </div>
      <div className="absolute bottom-0 right-0 w-[23%] min-w-[92px] rounded-[clamp(14px,2.4vw,28px)] bg-[#10131a] p-[1%] shadow-[0_30px_60px_-24px_rgba(7,27,89,0.6)] ring-1 ring-white/40">
        <Image
          src="/images/situs/aplikasi-hp.webp"
          alt="Aplikasi Leosiqra di HP: total saldo dan menu utama (data contoh)"
          width={560}
          height={1212}
          priority
          className="block h-auto w-full rounded-[clamp(11px,2vw,22px)]"
        />
      </div>
    </div>
  );
}
