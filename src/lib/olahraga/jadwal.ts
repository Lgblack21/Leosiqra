// Olahragaku › Jadwal harian (tanpa AI, gratis): jam bangun, makan, olahraga, kerja, dan tidur yang menyesuaikan
// shift kerja hari itu + pola makan (metode). Makanan dipilih dari menu yang gampang dicari (warteg, warung,
// minimarket, pasar) dan bergilir per tanggal. Murni (tanpa fetch/DOM).

import { GERAKAN, GERAKAN_BY_KEY } from './gerakan';
import { hitung, OBESITAS_BERAT, imtDari } from './hitung';
import { METODE_BY_KEY } from './metode';
import {
  gerakanAman,
  hariKe,
  jendelaShiftDefault,
  latihanHariIni,
  shiftHari,
  type FitKerja,
  type Plan,
} from './program';
import type { FitProfile, MetodeKey } from './types';

export type JadwalJenis = 'bangun' | 'makan' | 'camilan' | 'olahraga' | 'kerja' | 'tidur' | 'jendela';
export type JadwalItem = {
  jam: string; // HH.MM
  jenis: JadwalJenis;
  judul: string;
  isi?: string;
  tempat?: string; // di mana gampang didapat
  detail?: string[];
};
export type Jadwal = {
  items: JadwalItem[];
  shiftLabel: string;
  pola: MetodeKey;
  catatan: string[];
};

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const norm = (m: number) => ((m % 1440) + 1440) % 1440;
const jam = (m: number) => {
  const x = norm(m);
  return `${String(Math.floor(x / 60)).padStart(2, '0')}.${String(x % 60).padStart(2, '0')}`;
};
const bulat15 = (m: number) => Math.round(m / 15) * 15;

// ── Menu gampang dicari ────────────────────────────────────────────────────────────────────────────────
type Menu = { isi: string; tempat: string };
const m = (isi: string, tempat: string): Menu => ({ isi, tempat });

const UMUM = {
  sarapan: [
    m('Nasi uduk porsi kecil, telur rebus, timun', 'warung sarapan'),
    m('Bubur ayam tanpa kerupuk, kecap sedikit', 'gerobak bubur'),
    m('Roti gandum 2 lembar, telur rebus 2, pisang', 'minimarket'),
    m('Nasi 1/2 porsi, tempe orek, telur dadar, tumis sayur', 'warteg'),
    m('Oatmeal tawar diseduh, pisang, susu UHT plain', 'minimarket'),
    m('Lontong sayur porsi kecil + telur', 'warung sarapan'),
    m('Ubi atau singkong rebus, telur rebus 2, teh tawar', 'pasar'),
  ],
  utama: [
    m('Nasi 1/2 porsi, ayam bakar, sayur asem, tempe', 'warteg'),
    m('Nasi, ikan tongkol/kembung balado, tumis kangkung', 'warteg'),
    m('Gado-gado atau pecel, lontong sedikit, tanpa kerupuk', 'warung pecel'),
    m('Soto ayam bening + nasi 1/2 porsi', 'warung soto'),
    m('Nasi, ayam goreng tanpa kulit, lalapan, sambal', 'warung pecel lele'),
    m('Nasi, capcay, telur ceplok', 'warteg / chinese food'),
    m('Nasi padang: ayam pop atau ikan bakar, daun singkong, kuah sedikit', 'rumah makan padang'),
    m('Sate ayam 10 tusuk + lontong sedikit', 'warung sate'),
    m('Nasi, ikan bakar, sayur bening bayam', 'warung ikan bakar'),
    m('Nasi 1/2 porsi, pepes tahu/ayam, sayur lodeh', 'warung sunda'),
  ],
  camilan: [
    m('Pisang 1 buah', 'minimarket / pasar'),
    m('Pepaya atau semangka potong', 'penjual buah'),
    m('Telur rebus 1', 'minimarket'),
    m('Yogurt plain kecil', 'minimarket'),
    m('Kacang rebus segenggam', 'pasar'),
    m('Jeruk atau apel 1 buah', 'minimarket'),
    m('Jagung rebus 1', 'gerobak jagung'),
  ],
};
const RENDAH_KARBO = {
  sarapan: [
    m('Telur dadar 2 + tumis sayur, tanpa nasi', 'warteg'),
    m('Telur rebus 2 + alpukat 1/2', 'minimarket / pasar'),
    m('Omelet sayur + tempe goreng 1', 'warung'),
  ],
  utama: [
    m('Ayam bakar + lalapan + sambal, tanpa nasi', 'warung pecel lele'),
    m('Ikan bakar + tumis kangkung, tanpa nasi', 'warung ikan bakar'),
    m('Sate ayam tanpa lontong + sayur', 'warung sate'),
    m('Ayam pop + daun singkong + sayur nangka, tanpa nasi', 'rumah makan padang'),
    m('Pepes ikan + tumis buncis + tahu, tanpa nasi', 'warung sunda'),
  ],
  camilan: [
    m('Telur rebus 1–2', 'minimarket'),
    m('Kacang tanah sangrai segenggam', 'minimarket'),
    m('Timun dan tomat potong', 'pasar'),
    m('Keju 1 lembar', 'minimarket'),
  ],
};
const NABATI = {
  sarapan: [
    m('Roti gandum + selai kacang + pisang', 'minimarket'),
    m('Bubur kacang hijau, santan sedikit', 'warung burjo'),
    m('Nasi 1/2 porsi, tempe orek, tumis sayur', 'warteg'),
  ],
  utama: [
    m('Gado-gado atau pecel, tanpa kerupuk', 'warung pecel'),
    m('Nasi, tahu & tempe bacem, sayur lodeh', 'warteg'),
    m('Nasi, sayur asem, perkedel jagung, tempe', 'warteg'),
    m('Ketoprak tanpa kerupuk', 'gerobak ketoprak'),
    m('Nasi, capcay tahu', 'warteg / chinese food'),
  ],
  camilan: [
    m('Pisang 1 buah', 'minimarket / pasar'),
    m('Kacang rebus segenggam', 'pasar'),
    m('Susu kedelai tawar', 'minimarket'),
    m('Ubi rebus', 'pasar'),
  ],
};
const menuPola = (k: MetodeKey) =>
  k === 'rendah-karbo' || k === 'keto' ? RENDAH_KARBO : k === 'nabati' ? NABATI : UMUM;

const pilih = <T>(list: T[], seed: number) => list[((seed % list.length) + list.length) % list.length];

// ── Jam bangun/tidur & kerja ───────────────────────────────────────────────────────────────────────────
const TIDUR_MENIT = 450; // 7,5 jam

function waktuHari(kerja: FitKerja, date: string) {
  const s = shiftHari(kerja, date);
  if (kerja.mode === 'shift' && !s) {
    // Mode shift tapi hari ini tidak memilih shift = libur.
    return {
      shift: null,
      label: 'Libur',
      mulai: null,
      selesai: null,
      bangun: 6 * 60 + 30,
      tidur: 22 * 60 + 30,
      malam: false,
    };
  }
  const mulai = s ? toMin(s.mulai) : 8 * 60;
  let selesai = s ? toMin(s.selesai) : 17 * 60;
  if (selesai <= mulai) selesai += 1440; // lewat tengah malam
  let bangun: number;
  let tidur: number;
  if (mulai >= 4 * 60 && mulai < 13 * 60) {
    bangun = Math.max(4 * 60, mulai - 120);
    tidur = bangun - TIDUR_MENIT + 1440; // malam sebelumnya → dipakai sebagai jam tidur malam ini
  } else if (mulai >= 13 * 60 && mulai < 18 * 60) {
    tidur = selesai + 90;
    bangun = tidur + TIDUR_MENIT - 1440;
  } else {
    // shift malam: tidur setelah pulang
    tidur = selesai + 60;
    bangun = tidur + TIDUR_MENIT;
  }
  return {
    shift: s,
    label: s
      ? `${s.label} (${s.mulai.replace(':', '.')}–${s.selesai.replace(':', '.')})`
      : 'Jam kerja biasa (08.00–17.00)',
    mulai,
    selesai,
    bangun: norm(bangun),
    tidur: norm(tidur),
    malam: !(mulai >= 4 * 60 && mulai < 18 * 60),
  };
}

// ── Olahraga hari ini ──────────────────────────────────────────────────────────────────────────────────
function olahraga(p: FitProfile, date: string, plan: Plan | null, programStart: string | null) {
  if (plan && programStart) {
    const h = latihanHariIni(plan, hariKe(programStart, date));
    if (h) {
      const items = h.latihan.gerakan.map((g) => {
        const x = GERAKAN_BY_KEY[g.key];
        return x ? `${x.emoji} ${x.nama} ${g.set}×${g.jumlah} ${x.satuan}` : '';
      });
      return {
        judul: h.latihan.judul || (items.length ? 'Latihan program' : 'Istirahat aktif'),
        menit: items.length ? 30 : 15,
        detail: items.filter(Boolean).length
          ? items.filter(Boolean)
          : ['Jalan santai 15–20 menit atau peregangan ringan'],
      };
    }
  }
  const aman = gerakanAman(GERAKAN, p);
  const imt = imtDari(p.weightKg, p.heightCm) ?? 0;
  const ringan =
    imt >= OBESITAS_BERAT ||
    p.conditions.some((c) => c === 'sendi' || c === 'jantung' || c === 'pingsan') ||
    !aman.some((g) => g.key === 'jalan-cepat');
  const dasar = p.experience === 'rutin' ? 40 : p.experience === 'pernah' ? 30 : 20;
  const kardio = ringan ? '🚶 Jalan santai' : '🚶‍♂️ Jalan cepat';
  const kekuatan = aman.filter((g) => g.kategori === 'kekuatan').slice(0, 4);
  const lentur = aman.filter((g) => g.kategori === 'kelenturan').slice(0, 3);
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Minggu
  if (dow === 0)
    return {
      judul: 'Istirahat aktif',
      menit: 15,
      detail: [
        'Jalan santai 15 menit, santai saja',
        ...lentur.map((g) => `${g.emoji} ${g.nama} ${g.bawaan.jumlah} ${g.satuan}`),
      ],
    };
  if (dow === 2 || dow === 4)
    return {
      judul: 'Latihan kekuatan ringan',
      menit: 25,
      detail: [
        ...kekuatan.map((g) => `${g.emoji} ${g.nama} ${g.bawaan.set}×${g.bawaan.jumlah} ${g.satuan}`),
        'Tutup dengan jalan santai 10 menit',
      ],
    };
  const menit = dow === 6 ? dasar + 10 : dasar;
  return {
    judul: `${kardio} ${menit} menit`,
    menit,
    detail: [
      ringan
        ? 'Tempo nyaman, masih bisa ngobrol. Boleh dicicil 2× setelah makan.'
        : 'Tempo cepat sampai napas agak berat tapi masih bisa bicara pendek.',
      'Pemanasan 3 menit jalan pelan, pendinginan + peregangan betis 2 menit.',
    ],
  };
}

// ── Jadwal lengkap ─────────────────────────────────────────────────────────────────────────────────────
export function jadwalHari({
  profile,
  kerja,
  date,
  pola,
  plan,
  programStart,
  geser = 0,
}: {
  profile: FitProfile;
  kerja: FitKerja;
  date: string;
  pola: MetodeKey;
  plan: Plan | null;
  programStart: string | null;
  geser?: number; // "Ganti menu": geser pilihan makanan
}): Jadwal {
  const w = waktuHari(kerja, date);
  const metode = METODE_BY_KEY[pola];
  const menu = menuPola(pola);
  const seed = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400_000) + geser;
  const items: (JadwalItem & { t: number })[] = [];
  const add = (t: number, it: JadwalItem) => items.push({ ...it, t: norm(t), jam: jam(t) });
  const catatan: string[] = [];
  const h = hitung(profile);

  add(w.bangun, { jenis: 'bangun', jam: '', judul: 'Bangun', isi: 'Minum 1–2 gelas air putih' });
  if (w.mulai !== null && w.selesai !== null) {
    add(w.mulai, { jenis: 'kerja', jam: '', judul: 'Mulai kerja', isi: w.label });
    add(w.selesai, { jenis: 'kerja', jam: '', judul: 'Selesai kerja' });
  }
  add(w.tidur, {
    jenis: 'tidur',
    jam: '',
    judul: 'Tidur',
    isi: 'Usahakan 7–8 jam. Layar HP dimatikan 30 menit sebelumnya.',
  });

  // Waktu sadar relatif terhadap bangun (0..awake) supaya shift malam tetap berurutan.
  const rel = (t: number) => norm(t - w.bangun);
  const awake = rel(w.tidur);

  // Slot makan
  const jendela = plan?.jendela ?? metode.jendela ?? null;
  type Slot = { t: number; jenis: 'makan' | 'camilan'; judul: string };
  const slots: Slot[] = [];
  if (jendela) {
    const s = w.shift;
    const buka = s
      ? toMin(s.jendela ?? jendelaShiftDefault(s))
      : plan?.jendela
        ? toMin(plan.jendela.mulai)
        : jendela.makan >= 10
          ? w.bangun + 60
          : bulat15(w.bangun + Math.max(60, awake - 180 - jendela.makan * 60));
    const tutup = buka + jendela.makan * 60;
    add(buka, { jenis: 'jendela', jam: '', judul: `Jendela makan buka (${jendela.makan} jam)` });
    add(tutup, {
      jenis: 'jendela',
      jam: '',
      judul: 'Jendela makan tutup',
      isi: 'Setelah ini cukup air putih, teh/kopi tanpa gula.',
    });
    if (jendela.makan <= 1) slots.push({ t: buka, jenis: 'makan', judul: 'Makan (satu kali)' });
    else if (jendela.makan <= 4) {
      slots.push({ t: buka, jenis: 'makan', judul: 'Makan pertama' });
      slots.push({ t: tutup - 45, jenis: 'makan', judul: 'Makan kedua' });
    } else if (jendela.makan <= 8) {
      slots.push({ t: buka, jenis: 'makan', judul: 'Makan pertama' });
      slots.push({ t: buka + Math.round((jendela.makan * 60) / 2) - 30, jenis: 'camilan', judul: 'Camilan' });
      slots.push({ t: tutup - 45, jenis: 'makan', judul: 'Makan terakhir' });
    } else {
      slots.push({ t: buka, jenis: 'makan', judul: 'Sarapan' });
      slots.push({ t: buka + 4 * 60, jenis: 'makan', judul: 'Makan siang' });
      slots.push({ t: tutup - 180, jenis: 'camilan', judul: 'Camilan' });
      slots.push({ t: tutup - 45, jenis: 'makan', judul: 'Makan malam' });
    }
  } else {
    const t0 = w.bangun + 45;
    const akhir = w.bangun + awake - 180; // makan terakhir 3 jam sebelum tidur
    const span = Math.max(360, akhir - t0);
    slots.push({ t: t0, jenis: 'makan', judul: w.malam ? 'Makan pertama' : 'Sarapan' });
    slots.push({
      t: t0 + bulat15(span * 0.45),
      jenis: 'makan',
      judul: w.malam ? 'Makan sebelum kerja' : 'Makan siang',
    });
    slots.push({ t: t0 + bulat15(span * 0.7), jenis: 'camilan', judul: 'Camilan' });
    slots.push({ t: t0 + span, jenis: 'makan', judul: w.malam ? 'Makan saat istirahat kerja' : 'Makan malam' });
  }
  if (pola === 'puasa-5-2' && [1, 4].includes(new Date(`${date}T00:00:00Z`).getUTCDay())) {
    catatan.push('Hari ini hari hemat 5:2: cukup 2 kali makan kecil (±500–600 kkal total), sisanya air putih.');
    slots.splice(0, slots.length, slots[0], slots[slots.length - 1]);
  }

  // Isi makanan: dari menu program hari ini kalau ada, kalau tidak dari daftar menu gampang dicari.
  const progMenu = plan && programStart ? (latihanHariIni(plan, hariKe(programStart, date))?.menu.makan ?? []) : [];
  let iUtama = 0;
  let iCamilan = 0;
  slots.forEach((s, i) => {
    const dariProgram = progMenu[i];
    const kerjaSaatItu = w.mulai !== null && w.selesai !== null && rel(s.t) > rel(w.mulai) && rel(s.t) < rel(w.selesai);
    const pertama = i === 0 && s.jenis === 'makan';
    const mm =
      s.jenis === 'camilan'
        ? pilih(menu.camilan, seed + iCamilan++ * 3)
        : pertama && slots.length > 2
          ? pilih(menu.sarapan, seed)
          : pilih(menu.utama, seed + iUtama++ * 4 + 1);
    add(s.t, {
      jenis: s.jenis,
      jam: '',
      judul: s.judul,
      isi: dariProgram?.isi ?? mm.isi,
      tempat: dariProgram ? 'menu programmu' : kerjaSaatItu ? `${mm.tempat} · bisa dibawa sebagai bekal` : mm.tempat,
    });
  });

  // Olahraga: shift pagi/siang → sesudah pulang kerja (kalau cukup waktu sebelum tidur), shift malam → sebelum berangkat.
  const o = olahraga(profile, date, plan, programStart);
  const sesudahKerja = (w.selesai ?? 16 * 60) + 60;
  let tOlahraga: number;
  if (w.selesai === null)
    tOlahraga = w.bangun + 60; // libur: pagi, sebelum siang panas
  else if (w.malam) tOlahraga = w.bangun + 90;
  else if (rel(sesudahKerja) + o.menit + 120 <= awake) tOlahraga = sesudahKerja;
  else tOlahraga = w.bangun + 60;
  // jangan tepat setelah makan besar
  for (const s of slots) {
    const d = rel(tOlahraga) - rel(s.t);
    if (s.jenis === 'makan' && d >= 0 && d < 60) tOlahraga = s.t + 60;
  }
  add(bulat15(tOlahraga), { jenis: 'olahraga', jam: '', judul: o.judul, detail: o.detail, isi: `±${o.menit} menit` });

  if (h.turun)
    catatan.push(
      `Target kalorimu ±${h.targetKalori.toLocaleString('id-ID')} kkal/hari. Porsi nasi cukup 1/2 centong per makan.`,
    );
  catatan.push('Minum air putih ±8 gelas, dicicil sepanjang hari.');

  items.sort((a, b) => rel(a.t) - rel(b.t) || (a.jenis === 'kerja' ? -1 : 1));
  return {
    items: items.map((x) => ({
      jam: x.jam,
      jenis: x.jenis,
      judul: x.judul,
      isi: x.isi,
      tempat: x.tempat,
      detail: x.detail,
    })),
    shiftLabel: w.label,
    pola,
    catatan,
  };
}
