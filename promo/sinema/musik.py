import json
import subprocess
import sys
import wave

import numpy as np

SR = 48000
film = json.load(open(sys.argv[1]))
keluar, FF = sys.argv[2], sys.argv[3]
D, TK, TL, TA, TE = (film[k] for k in ("total", "tKoin", "tLogo", "tAlat", "tAkhir"))
NADA = film["nada"]
n = int(D * SR)
rng = np.random.default_rng(film["seed"] % 2**32)
hz = lambda m: 440 * 2 ** ((m + NADA - 69) / 12)
BAR = 2.4
BL, BE = round(TL / BAR), round(TE / BAR)


def lp(x, fc, o=2):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (f / fc) ** (2 * o)), len(x))


def hp(x, fc):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * (f / fc) ** 2 / np.sqrt(1 + (f / fc) ** 4), len(x))


def gema(x, d, seed):
    m = int(d * SR * 1.6)
    r = np.random.default_rng(seed).normal(size=m) * np.exp(-np.arange(m) / SR * 3.2 / d)
    r = lp(hp(r, 180), 5200, 1)
    r /= np.sqrt((r**2).sum())
    total = len(x) + m
    return np.fft.irfft(np.fft.rfft(x, total) * np.fft.rfft(r, total), total)[: len(x)]


dry, wet, drum, fx = (np.zeros((2, n)) for _ in range(4))


def put(b, at, s, g=1, pan=0):
    i = int(at * SR)
    if i < 0:
        s, i = s[-i:], 0
    s = s[: max(0, n - i)]
    b[0, i : i + len(s)] += s * g * np.sqrt((1 - pan) / 2) * 1.41
    b[1, i : i + len(s)] += s * g * np.sqrt((1 + pan) / 2) * 1.41


detik = lambda L: np.arange(int(L * SR)) / SR


def env(L, a, r):
    k = detik(L)
    return np.clip(k / a, 0, 1) * np.clip((L - k) / r, 0, 1)


def saw(f, L, det=0, br=10):
    k, y, ph = detik(L), 0, rng.random() * 6.28
    y = np.zeros(len(k))
    for h in range(1, br):
        if f * h > 9000:
            break
        y += np.sin(2 * np.pi * f * (1 + det) * h * k + ph * h) / h
    return y * 0.5


AKOR = [
    [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67]],
    [[41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [50, 57, 62, 65, 69], [46, 53, 58, 62, 65]],
    [[46, 53, 58, 62, 65], [41, 53, 57, 60, 65], [43, 55, 58, 62, 67], [48, 55, 60, 64, 67]],
][film["seed"] % 3]
akor = lambda b: AKOR[(b - BE) % 4]


def pad(at, L, notes, g, fc, br=8):
    for m in notes:
        for dt, pn in ((-0.0022, -0.6), (0.0019, 0.6), (0, 0)):
            s = lp(saw(hz(m), L, dt, br), fc) * env(L, min(1.1, L * 0.35), min(1.2, L * 0.4))
            put(wet, at, s, g * 0.55, pn)
            put(dry, at, s, g * 0.45, pn)


for b in range(BL):
    u = b * 10 / BL
    pad(b * BAR - 0.2, BAR + 1.2, akor(b)[1:] if u < 4 else akor(b), 0.032 + 0.004 * u, 650 + 170 * u)
for b in range(BL, BE):
    pad(b * BAR - 0.05, BAR + 0.5, akor(b) + [akor(b)[2] + 12], 0.06, 3400, 14)
pad(TE, D - TE, [41, 48, 53, 57, 60, 65, 69], 0.062, 2300, 12)


def petik(m, L=1.1, br=5.5):
    k, f = detik(L), hz(m)
    return (np.sin(2 * np.pi * f * k) + 0.45 * np.sin(4 * np.pi * f * k) * np.exp(-k * 6) + 0.22 * np.sin(2 * np.pi * 3.01 * f * k) * np.exp(-k * 11)) * np.exp(-k * br) * np.clip(k / 0.003, 0, 1)


def piano(m, L=4):
    k, f = detik(L), hz(m)
    return sum(np.sin(2 * np.pi * f * h * np.sqrt(1 + 0.0004 * h * h) * k) * np.exp(-k * (1.1 + 0.75 * h)) / h**1.25 for h in range(1, 8)) * np.clip(k / 0.004, 0, 1)


for i, at in enumerate(np.arange(0.6, TL - 10, 1.8)):
    m = akor(int(at / BAR))[[3, 1, 4, 2][i % 4]] + 12
    g = [0.15, 0.1, 0.13, 0.12][i % 4]
    put(wet, at, piano(m), g, rng.uniform(-0.3, 0.3))
    put(dry, at, piano(m), g * 0.5)
mulai = np.ceil(max(TK, 2.4) / 0.3) * 0.3
pola = [[0, 2, 3, 4, 3, 2, 4, 3], [4, 3, 2, 3, 0, 2, 3, 2], [0, 3, 2, 4, 0, 3, 4, 2]][film["seed"] // 3 % 3]
for i in range(int(round((TE - mulai) / 0.3))):
    at = mulai + i * 0.3
    if TL - 1.2 <= at < TL - 0.01:
        continue
    m = akor(int(at / BAR + 1e-6))[pola[i % 8]] + 12
    g = 0.075 if at >= TL - 0.01 else 0.028 + 0.035 * min(1, (at - mulai) / 12)
    put(dry, at, petik(m), g, 0.45 * (-1) ** i)
    put(wet, at, petik(m), g * 0.7, -0.45 * (-1) ** i)
    if at >= TL + 4.8 and i % 2 == 0:
        put(wet, at, petik(m + 12, 0.8, 8), g * 0.45, 0.2)
t, naik = TL, 0
while t < TE - 0.5:
    m = akor(int(t / BAR + 1e-6))[[4, 3, 4, 2][naik % 4]] + 12
    put(wet, t, piano(m, 3.5), 0.17)
    put(dry, t, piano(m, 3.5), 0.15)
    t += [1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 2.4][naik % 7]
    naik += 1
for at, m in ((0, 81), (1.2, 77), (3.6, 72)):
    put(wet, TE + at, piano(m, 3.5), 0.17)
    put(dry, TE + at, piano(m, 3.5), 0.15)


def kick(L=0.45):
    k = detik(L)
    return np.sin(2 * np.pi * (46 * k + 4 * (1 - np.exp(-30 * k)))) * np.exp(-k * 7.5) * np.clip(k / 0.001, 0, 1)


def tepuk():
    k = detik(0.35)
    e = sum(np.exp(-np.clip(k - d, 0, 9) * 60) * (k >= d) * 0.5 for d in (0, 0.011, 0.022)) + np.exp(-k * 16) * 0.6
    return lp(hp(rng.normal(size=len(k)), 900), 6500) * e


def hat(d=60):
    k = detik(0.12)
    return hp(rng.normal(size=len(k)), 7500) * np.exp(-k * d)


duck = np.ones(n)
for i, at in enumerate(np.arange(max(TL - 10.8, 2.4), TL - 1.3, 1.2)):
    put(drum, at, kick(0.6), 0.32 + 0.02 * i)
    put(drum, at + 0.27, kick(0.5), 0.16 + 0.015 * i)
for i in range(int(round((TE - TL) / 0.6))):
    at = TL + i * 0.6
    put(drum, at, kick(), 0.62)
    j = int(at * SR)
    s = 1 - 0.42 * np.exp(-detik(0.34) * 9)
    duck[j : j + len(s)] = np.minimum(duck[j : j + len(s)], s[: n - j])
    if i % 2:
        put(drum, at, tepuk(), 0.13)
        put(wet, at, tepuk(), 0.05)
    put(drum, at + 0.3, hat(38), 0.075, 0.25)
    if at >= TL + 4.8:
        for q in (0.15, 0.45):
            put(drum, at + q, hat(90), 0.035, -0.3)
for i in range(8):
    put(drum, TE - 1.2 + i * 0.15, tepuk(), 0.03 + 0.013 * i)
for b in range(max(0, BL - 6), BE):
    r = akor(b)[0] - 12
    r = r + 12 if r < 33 else r
    if b < BL:
        put(dry, b * BAR, np.sin(2 * np.pi * hz(r) * detik(2.35)) * env(2.35, 0.2, 0.5), 0.13)
        continue
    for i in range(8):
        k = detik(0.27)
        put(dry, b * BAR + i * 0.3, np.tanh(1.6 * (np.sin(2 * np.pi * hz(r) * k) + 0.35 * np.sin(4 * np.pi * hz(r) * k))) * env(0.27, 0.006, 0.06), 0.2 if i % 2 else 0.11)
k = detik(D - TE)
put(dry, TE, np.sin(2 * np.pi * hz(29) * k) * np.exp(-k * 0.55), 0.3)


def sapu(L, f0, f1, p=2.0):
    m, B = int(L * SR), 2048
    x, o, w = rng.normal(size=m), np.zeros(m), np.hanning(B)
    f = np.fft.rfftfreq(B, 1 / SR)
    for i in range(0, m - B, B // 2):
        c = f0 * (f1 / f0) ** (i / m)
        o[i : i + B] += np.fft.irfft(np.fft.rfft(x[i : i + B] * w) * np.exp(-((np.log2((f + 1) / c) / 0.75) ** 2)), B)
    return o * (np.arange(m) / m) ** p


def dentum(L=3.2):
    k = detik(L)
    return np.sin(2 * np.pi * (34 * k + 7 * (1 - np.exp(-7 * k)))) * np.exp(-k * 1.5) + lp(rng.normal(size=len(k)), 1400) * np.exp(-k * 6) * 0.5


def desir(L=0.9):
    s = sapu(L, 300, 2600, 0)
    return s * np.sin(np.pi * np.arange(len(s)) / len(s)) ** 2


def denting(m):
    k = detik(2)
    return sum(np.sin(2 * np.pi * hz(m) * r * k) * np.exp(-k * d) * a for r, d, a in ((1, 2.4, 1), (2.76, 5, 0.4), (5.4, 9, 0.2)))


L = min(3.9, TL)
put(fx, TL - L - 0.05, sapu(L, 220, 6500, 2.4), 0.75, -0.3)
put(fx, TL - L - 0.05, sapu(L, 240, 7000, 2.4), 0.75, 0.3)
k = detik(3.6)
put(fx, TL - 3.8, np.sin(2 * np.pi * np.cumsum(hz(50) * 2 ** (k / 3.6 * 2)) / SR) * (k / 3.6) ** 2, 0.09)
for at, g in ((TL, 0.95), (TE, 0.8)):
    put(fx, at, dentum(), g)
    put(wet, at, dentum(1.2), 0.28)
put(fx, 0.05, dentum(2.5), 0.3)
for i, at in enumerate(film["pindah"]):
    pn = [-0.3, 0.3, -0.2, 0.4][i % 4]
    put(fx, at - 0.1, desir(), 0.45, pn)
    put(wet, at - 0.1, desir(), 0.16, -pn)
put(fx, TE - 1, sapu(1, 400, 6000, 2), 0.45)
if TK > 1:
    for i in range(22):
        put(wet, 0.5 + rng.random() * (TK - 0.5), denting(88 + rng.choice([0, 3, 5, 7, 10, 12])), 0.018 + 0.02 * rng.random(), rng.uniform(-0.8, 0.8))
put(wet, TA + 1, denting(89), 0.05)
put(wet, film["tAlamat"], denting(86), 0.06)
put(wet, film["tAlamat"] + 0.15, denting(93), 0.04)
ruang = lambda b: np.stack([gema(b[0], 2.6, 1), gema(b[1], 2.6, 2)])
mus = (dry + wet * 0.55 + ruang(wet) * 0.6) * duck + drum
mus = np.stack([hp(c, 28) for c in mus])
fx = fx + ruang(fx) * 0.18

vo = np.zeros(n)
for s in film["suara"]:
    x = np.frombuffer(subprocess.run([FF, "-v", "error", "-i", s["berkas"], "-af", "highpass=f=80,equalizer=f=3800:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=140:makeup=2", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).copy()
    j = int(s["di"] * SR)
    x = x[: max(0, n - j)]
    vo[j : j + len(x)] += x
ada = np.abs(vo) > 0.02
if ada.any():
    vo *= 0.17 / np.sqrt((vo[ada] ** 2).mean())


def halus(x, w):
    total = len(x) + len(w)
    return np.fft.irfft(np.fft.rfft(x, total) * np.fft.rfft(w, total), total)[len(w) // 2 : len(w) // 2 + len(x)]


m = int(0.03 * SR)
aktif = (halus(np.abs(vo), np.ones(m) / m) > 0.012).astype(float)
w = np.hanning(int(0.35 * SR))
aktif = np.clip(halus(aktif, w / w.sum()) * 1.4, 0, 1)
rms = lambda x: np.sqrt((x**2).mean())
mus *= 0.09 / rms(mus[:, int(TL * SR) : int(TE * SR)])
h = np.random.default_rng(3).normal(size=int(1.1 * SR)) * np.exp(-np.arange(int(1.1 * SR)) / SR * 6)
h /= np.sqrt((h**2).sum())
pantul = np.fft.irfft(np.fft.rfft(vo, n + len(h)) * np.fft.rfft(h, n + len(h)), n + len(h))[:n]
y = mus * (1 - 0.58 * aktif) + fx * 0.5 * (1 - 0.25 * aktif) + vo + pantul * 0.07
k = int(1.6 * SR)
y[:, -k:] *= np.linspace(1, 0, k) ** 1.3
y = np.tanh(y * 1.15) / 1.15
y *= 0.95 / np.abs(y).max()
with wave.open(keluar + ".mentah.wav", "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((y.T * 32767).astype("<i2").tobytes())
subprocess.run([FF, "-v", "error", "-y", "-i", keluar + ".mentah.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), keluar], check=True)
