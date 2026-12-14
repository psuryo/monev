'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { signIn, getProviders } from 'next-auth/react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, AlertCircle, ArrowRight, Loader2, LogIn } from 'lucide-react';

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';
  const error = searchParams.get('error');

  const [devLoginAvailable, setDevLoginAvailable] = useState(false);
  const [nik, setNik] = useState('');

  useEffect(() => {
    getProviders()
      .then((providers) => setDevLoginAvailable(!!providers?.credentials))
      .catch(() => setDevLoginAvailable(false));
  }, []);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    error ? 'Login gagal. Silakan periksa kembali akun Anda.' : null
  );

  const handleKeycloakLogin = async () => {
    setIsLoading(true);
    try {
      await signIn('keycloak', { callbackUrl });
    } catch (err) {
      console.error(err);
      setErrorMessage('Gagal menghubungkan ke server Keycloak SSO.');
      setIsLoading(false);
    }
  };

  const handleDevLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    const res = await signIn('credentials', { nik, redirect: false, callbackUrl });
    if (res?.error) {
      setErrorMessage('Dev login gagal. NIK/email tidak ditemukan di database.');
      setIsLoading(false);
    } else {
      router.push(callbackUrl);
      router.refresh();
    }
  };

  return (
    <div className="signin-card relative w-full max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-800 p-8">
      {/* Header & UKWMS Logo */}
      <div className="flex flex-col items-center text-center mb-8">
        <div className="signin-logo-wrap relative w-16 h-16 mb-4">
          <div className="signin-logo-float relative w-full h-full">
            <span aria-hidden className="signin-logo-halo" />
            <div className="relative w-full h-full p-2 bg-white rounded-2xl shadow-md border border-slate-100 flex items-center justify-center">
              <Image
                src="/LogoWM.png"
                alt="Logo UKWMS"
                width={52}
                height={52}
                className="w-full h-full object-contain"
                priority
              />
            </div>
          </div>
        </div>
        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 mb-1 tracking-wider uppercase signin-stagger" style={{ '--d': '350ms' } as React.CSSProperties}>
          Fakultas Teknik UKWMS
        </span>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight signin-stagger" style={{ '--d': '450ms' } as React.CSSProperties}>
          SIMONEV Perwalian
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 signin-stagger" style={{ '--d': '550ms' } as React.CSSProperties}>
          Sistem Informasi Monitoring & Evaluasi Akademik Mahasiswa
        </p>
      </div>

      {/* Error notification */}
      {errorMessage && (
        <div className="mb-6 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-xl flex items-start gap-3 text-red-700 dark:text-red-300 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Keycloak SSO Action */}
      <div className="space-y-4 signin-stagger" style={{ '--d': '650ms' } as React.CSSProperties}>
        <button
          type="button"
          onClick={handleKeycloakLogin}
          disabled={isLoading}
          className="signin-shine w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 transition-all duration-200 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
        >
          <ShieldCheck className="w-5 h-5" />
          <span>Masuk dengan Keycloak SSO</span>
          <ArrowRight className="w-4 h-4 ml-auto" />
        </button>

        {/* Dev-only login: rendered only when the server exposes the credentials provider */}
        {devLoginAvailable && (
          <form
            onSubmit={handleDevLogin}
            className="mt-6 p-4 space-y-3 border-2 border-dashed border-amber-400 rounded-xl bg-amber-50 dark:bg-amber-950/30"
          >
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
              Dev login (localhost only)
            </p>
            <input
              type="text"
              value={nik}
              onChange={(e) => setNik(e.target.value)}
              placeholder="NIK atau email dosen"
              className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 dark:text-white"
              required
            />
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-xl text-sm disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{isLoading ? 'Memproses...' : 'Masuk (dev)'}</span>
            </button>
          </form>
        )}
      </div>

      {/* Security / Privacy footer note */}
      <div style={{ '--d': '750ms' } as React.CSSProperties} className="signin-stagger mt-8 pt-4 border-t border-slate-100 dark:border-slate-800/60 text-center">
        <p className="text-sm text-slate-400 dark:text-slate-500">
          Setiap Dosen hanya memiliki akses penuh ke data perwalian & mahasiswa binaan masing-masing.
        </p>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <div className="relative overflow-hidden min-h-screen bg-linear-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 selection:bg-blue-500 selection:text-white">
      <div aria-hidden className="signin-orb signin-orb-a -top-32 -left-32 w-[28rem] h-[28rem] bg-blue-600/30" />
      <div aria-hidden className="signin-orb signin-orb-b -bottom-40 -right-32 w-[32rem] h-[32rem] bg-cyan-500/20" />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgb(255_255_255)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <Suspense fallback={
        <div className="p-8 bg-white/95 dark:bg-slate-900/95 rounded-2xl shadow-xl flex items-center gap-3 text-slate-600 dark:text-slate-300">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span>Memuat halaman login...</span>
        </div>
      }>
        <SignInContent />
      </Suspense>
    </div>
  );
}
