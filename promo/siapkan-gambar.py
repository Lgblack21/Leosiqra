"""Siapkan gambar promo dari Discord untuk feed Instagram/Facebook/Threads.

Instagram hanya menerima JPEG dengan rasio 4:5 (0,8) … 1,91:1. Gambar dari
ChatGPT sering PNG 2:3 → diberi bingkai warna tepi sampai rasionya masuk
(tidak dipotong, supaya tulisan di gambar tidak hilang), dikecilkan kalau
lebih lebar dari 1440 px, lalu disimpan JPEG.

    python3 siapkan-gambar.py masuk.bin keluar.jpg   → cetak JSON {asli, jadi, bingkai}
"""
import json
import sys

from PIL import Image, ImageOps

RASIO_MIN, RASIO_MAKS, LEBAR_MAKS = 0.8, 1.91, 1440


def warna_tepi(img):
    w, h = img.size
    px = img.load()
    titik = [(x, 0) for x in range(0, w, 4)] + [(x, h - 1) for x in range(0, w, 4)]
    titik += [(0, y) for y in range(0, h, 4)] + [(w - 1, y) for y in range(0, h, 4)]
    r = g = b = 0
    for t in titik:
        pr, pg, pb = px[t][:3]
        r, g, b = r + pr, g + pg, b + pb
    n = len(titik)
    return (round(r / n), round(g / n), round(b / n))


def main(masuk, keluar):
    img = Image.open(masuk)
    if img.format not in ("PNG", "JPEG", "WEBP"):
        raise SystemExit(f"format {img.format} tidak didukung (PNG/JPG/WEBP)")
    img = ImageOps.exif_transpose(img)
    w, h = img.size
    if w < 320 or h < 320 or w > 8000 or h > 8000:
        raise SystemExit(f"ukuran {w}x{h} di luar batas (320–8000 px)")
    if img.mode in ("RGBA", "LA", "P"):
        rgba = img.convert("RGBA")
        latar = Image.new("RGB", rgba.size, warna_tepi(rgba.convert("RGB")))
        latar.paste(rgba, mask=rgba.split()[3])
        img = latar
    else:
        img = img.convert("RGB")
    isi = warna_tepi(img)
    rasio = w / h
    W = -(-h * 8 // 10) if rasio < RASIO_MIN else w
    H = int(-(-w // RASIO_MAKS)) if rasio > RASIO_MAKS else h
    bingkai = (W, H) != (w, h)
    if bingkai:
        kanvas = Image.new("RGB", (W, H), isi)
        kanvas.paste(img, ((W - w) // 2, (H - h) // 2))
        img = kanvas
    if img.width > LEBAR_MAKS:
        img = img.resize((LEBAR_MAKS, round(img.height * LEBAR_MAKS / img.width)), Image.LANCZOS)
    img.save(keluar, "JPEG", quality=90, optimize=True, progressive=True)
    print(json.dumps({"asli": f"{w}x{h}", "jadi": f"{img.width}x{img.height}", "bingkai": bingkai}))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
