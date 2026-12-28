/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, X, Copy, Check, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { twoFactorService } from '@/lib/services/twoFactorService';
import { useTeks } from '@/lib/bahasa/teks';

interface TwoFactorModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'setup' | 'verify';
  email: string;
  // Menerima kode yang diketik; server yang mengecek. false / error = kode ditolak.
  onVerify: (value: string) => void | boolean | Promise<void | boolean>;
  setup?: { secret: string; uri: string }; // Mode setup: kunci dari server
}

export function TwoFactorModal({ isOpen, onClose, mode, onVerify, setup }: TwoFactorModalProps) {
  const { b, tr, trBebas } = useTeks(true);
  const [token, setToken] = useState(['', '', '', '', '', '']);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [error, setError] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);
  const [pakaiPemulihan, setPakaiPemulihan] = useState(false);
  const [kodePemulihan, setKodePemulihan] = useState('');
  const internalSecret = setup?.secret ?? '';
  const uri = setup?.uri ?? '';

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isOpen) {
      if (uri) twoFactorService.generateQRCode(uri).then(setQrCodeUrl);

      setPakaiPemulihan(false);
      setKodePemulihan('');
      setToken(['', '', '', '', '', '']);
      setError('');
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [isOpen, uri]);

  const handleInputChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newToken = [...token];
    newToken[index] = value.slice(-1);
    setToken(newToken);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newToken.every((t) => t !== '')) {
      handleVerify(newToken.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !token[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6).split('');
    const newToken = [...token];
    pastedData.forEach((char, i) => {
      if (/^\d$/.test(char)) newToken[i] = char;
    });
    setToken(newToken);
    if (newToken.every((t) => t !== '')) {
      handleVerify(newToken.join(''));
    }
  };

  const handleVerify = async (fullToken: string) => {
    setError('');

    try {
      if ((await onVerify(fullToken)) !== false) return;
      setError('Kode OTP salah atau sudah kedaluwarsa.');
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Terjadi kesalahan saat verifikasi.');
    }
    setToken(['', '', '', '', '', '']);
    inputRefs.current[0]?.focus();
  };

  const copyToClipboard = async (text: string, type: 'secret' | 'uri') => {
    await navigator.clipboard.writeText(text);
    if (type === 'secret') {
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } else {
      setCopiedUri(true);
      setTimeout(() => setCopiedUri(false), 2000);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-[500px] bg-white rounded-[40px] shadow-2xl overflow-hidden overflow-y-auto max-h-[95vh] custom-scrollbar"
        >
          <div className="p-8 pb-0 flex flex-col items-center text-center space-y-6 relative">
            <button
              onClick={onClose}
              className="absolute top-6 right-8 text-slate-300 hover:text-rose-500 transition-colors"
            >
              <X size={24} />
            </button>

            <div className="w-16 h-16 rounded-[24px] bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
              <ShieldCheck size={32} />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-serif font-black text-slate-900 tracking-tight">
                {mode === 'setup' ? tr('Setup Google 2FA') : tr('Verifikasi 2FA')}
              </h2>
              <p className="text-slate-400 font-medium fs-13">
                {mode === 'setup'
                  ? tr('Scan QR lalu masukkan 6 digit kode aktif.')
                  : pakaiPemulihan
                    ? tr('Masukkan satu kode pemulihan yang kamu simpan.')
                    : tr('Masukkan 6 digit kode dari aplikasi Authenticator Anda.')}
              </p>
            </div>

            {pakaiPemulihan ? (
              <form
                className="w-full space-y-3 pt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (kodePemulihan.trim()) void handleVerify(kodePemulihan);
                }}
              >
                <input
                  autoFocus
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={kodePemulihan}
                  onChange={(e) => setKodePemulihan(e.target.value)}
                  placeholder="XXXX-XXXX-XXXX"
                  aria-label={tr('Kode pemulihan')}
                  className="w-full rounded-2xl border-2 border-slate-100 bg-slate-50 px-4 py-4 text-center font-mono text-lg font-black uppercase text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                <button type="submit" className="w-full rounded-2xl bg-indigo-600 py-3.5 fs-13 font-black text-white">
                  {b === 'id' ? 'Masuk' : tr('Masuk ke akun')}
                </button>
              </form>
            ) : (
              <div className="flex gap-2.5 pt-4">
                {token.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputRefs.current[i] = el;
                    }}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleInputChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    onPaste={handlePaste}
                    className={cn(
                      'w-12 h-16 sm:w-14 sm:h-20 bg-slate-50 border-2 border-slate-100 rounded-2xl text-center text-2xl font-black text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white focus:shadow-xl focus:shadow-indigo-500/10 transition-all',
                      digit && 'border-indigo-500 bg-white shadow-lg shadow-indigo-500/5',
                      error && 'border-red-500 bg-red-50',
                    )}
                  />
                ))}
              </div>
            )}

            {error && <p className="text-red-500 fs-11 font-bold uppercase tracking-wider">{trBebas(error)}</p>}
            {mode === 'verify' && (
              <button
                type="button"
                onClick={() => {
                  setPakaiPemulihan((v) => !v);
                  setError('');
                }}
                className="fs-13 font-bold text-indigo-600 hover:underline"
              >
                {pakaiPemulihan ? tr('Pakai kode authenticator') : tr('Pakai kode pemulihan')}
              </button>
            )}
          </div>

          <div className="p-8 space-y-6">
            {mode === 'setup' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="p-6 rounded-[32px] bg-indigo-50/30 border border-indigo-50/50 flex flex-col items-center space-y-6">
                  <p className="fs-10 font-black text-indigo-600 uppercase tracking-[0.2em] self-start">
                    {tr('Barcode Authenticator')}
                  </p>

                  <div className="relative w-48 h-48 bg-white p-4 rounded-3xl shadow-sm flex items-center justify-center border border-indigo-100/50">
                    {qrCodeUrl ? (
                      <Image src={qrCodeUrl} alt="QR Code" fill className="object-contain p-4" />
                    ) : (
                      <div className="w-full h-full bg-slate-50 animate-pulse rounded-2xl" />
                    )}
                  </div>

                  <p className="fs-11 font-bold text-slate-400 text-center max-w-[200px]">
                    {tr('Scan barcode ini di Google Authenticator/Authy.')}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
                      {tr('Secret Manual')}
                    </label>
                    <div className="flex items-center gap-2 p-4 bg-slate-50 border border-slate-100 rounded-2xl group focus-within:bg-white focus-within:border-indigo-500 transition-all">
                      <span className="flex-1 fs-13 font-black text-slate-900 tracking-wider truncate">
                        {internalSecret}
                      </span>
                      <button
                        onClick={() => copyToClipboard(internalSecret, 'secret')}
                        className="p-2 text-slate-300 hover:text-indigo-600 hover:bg-white rounded-xl transition-all shadow-sm"
                      >
                        {copiedSecret ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="fs-10 font-black text-slate-400 uppercase tracking-widest pl-1">
                      {tr('URI Authenticator')}
                    </label>
                    <div className="flex items-center gap-2 p-4 bg-slate-50 border border-slate-100 rounded-2xl group focus-within:bg-white focus-within:border-indigo-500 transition-all">
                      <span className="flex-1 fs-13 font-black text-slate-900 tracking-wider truncate">{uri}</span>
                      <button
                        onClick={() => copyToClipboard(uri, 'uri')}
                        className="p-2 text-slate-300 hover:text-indigo-600 hover:bg-white rounded-xl transition-all shadow-sm"
                      >
                        {copiedUri ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <button
                      onClick={() => copyToClipboard(internalSecret, 'secret')}
                      className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-slate-50 border border-slate-100 fs-11 font-black text-slate-900 hover:bg-white hover:border-indigo-200 transition-all"
                    >
                      {tr('Salin Secret')}
                    </button>
                    <button
                      onClick={() => copyToClipboard(uri, 'uri')}
                      className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-slate-50 border border-slate-100 fs-11 font-black text-slate-900 hover:bg-white hover:border-indigo-200 transition-all"
                    >
                      {tr('Salin URI')}
                    </button>
                    <a
                      href={uri}
                      className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-indigo-600 text-white fs-11 font-black hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 text-center"
                    >
                      {tr('Buka Authenticator')}
                    </a>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-6 border-t border-slate-50 flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                <Info size={12} />
              </div>
              <p className="fs-10 text-slate-400 font-medium leading-relaxed">
                {mode === 'setup'
                  ? tr('Pastikan Anda telah menyimpan secret di atas secara aman sebelum melanjutkan. Kode 2FA akan dibutuhkan setiap kali Anda login.')
                  : tr('Jika Anda kehilangan akses ke aplikasi Authenticator, pakai kode pemulihan atau hubungi admin untuk melakukan reset 2FA manual.')}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
