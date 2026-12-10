'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  CalendarRange,
  CheckCircle2,
  AlertCircle,
  Plus,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { isAdmin } from '@/lib/permissions';
import { getErrorMessage } from '@/lib/errors';
import { SemesterType, TahunAkademik } from '@/types/monev';
import { useConfirm } from '@/components/ui';
import { usePeriod } from '@/components/PeriodProvider';

interface PeriodRow extends TahunAkademik {
  monev_count: number;
  review_soal_count: number;
}

// The period that follows the latest one: GASAL → GENAP of the same year,
// GENAP → GASAL of the next year.
function suggestNextPeriod(rows: PeriodRow[]): { tahun_ajaran: string; semester: SemesterType } {
  if (rows.length === 0) {
    const y = new Date().getFullYear();
    return { tahun_ajaran: `${y}/${y + 1}`, semester: 'GASAL' };
  }
  const latest = rows[0]; // API orders newest first
  if (latest.semester === 'GASAL') return { tahun_ajaran: latest.tahun_ajaran, semester: 'GENAP' };
  const start = Number(latest.tahun_ajaran.split('/')[1]);
  return { tahun_ajaran: `${start}/${start + 1}`, semester: 'GASAL' };
}

async function fetchPeriods(): Promise<{ data: PeriodRow[]; error: string | null }> {
  try {
    const json = await fetch('/api/tahun-akademik?usage=true').then(r => r.json());
    if (json.success) return { data: json.data, error: null };
    return { data: [], error: json.error || 'Gagal memuat daftar periode.' };
  } catch (err) {
    return { data: [], error: getErrorMessage(err) || 'Terjadi kesalahan sistem.' };
  }
}

export default function AdminTahunAkademikPage() {
  const confirm = useConfirm();
  const { data: session, status: sessionStatus } = useSession();
  const isUserAdmin = isAdmin(session?.user);

  const [periods, setPeriods] = useState<PeriodRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create form; null fields mean "use the suggested next period"
  const [tahunAjaranInput, setTahunAjaranInput] = useState<string | null>(null);
  const [semesterInput, setSemesterInput] = useState<SemesterType | null>(null);
  const [saving, setSaving] = useState(false);

  const suggested = useMemo(() => suggestNextPeriod(periods), [periods]);
  const tahunAjaran = tahunAjaranInput ?? suggested.tahun_ajaran;
  const semester = semesterInput ?? suggested.semester;

  const applyPeriods = ({ data, error }: { data: PeriodRow[]; error: string | null }) => {
    setPeriods(data);
    setError(error);
    setLoading(false);
  };

  const { reload: reloadAppPeriods } = usePeriod();
  // Refresh this table and the navbar's period switcher together.
  const reload = () => Promise.all([fetchPeriods().then(applyPeriods), reloadAppPeriods()]);

  useEffect(() => {
    if (!isUserAdmin) return;
    let cancelled = false;
    fetchPeriods().then(result => {
      if (!cancelled) applyPeriods(result);
    });
    return () => {
      cancelled = true;
    };
  }, [isUserAdmin]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const json = await fetch('/api/tahun-akademik', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tahun_ajaran: tahunAjaran.trim(), semester }),
      }).then(r => r.json());
      if (json.success) {
        setNotice(`Periode ${semester} ${tahunAjaran.trim()} berhasil ditambahkan.`);
        setTahunAjaranInput(null);
        setSemesterInput(null);
        await reload();
      } else {
        setError(json.error || 'Gagal menambahkan periode.');
      }
    } catch (err) {
      setError(getErrorMessage(err) || 'Terjadi kesalahan sistem.');
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async (row: PeriodRow) => {
    const label = `${row.semester} ${row.tahun_ajaran}`;
    const ok = await confirm({
      title: `Aktifkan periode ${label}?`,
      description: 'Periode aktif saat ini akan dinonaktifkan, dan semua halaman akan memakai periode ini sebagai default.',
      confirmLabel: 'Jadikan periode aktif',
    });
    if (!ok) return;
    setBusyId(row.id);
    setError(null);
    setNotice(null);
    try {
      const json = await fetch(`/api/tahun-akademik/${row.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: true }),
      }).then(r => r.json());
      if (json.success) {
        setNotice(`${label} sekarang menjadi periode aktif.`);
        await reload();
      } else {
        setError(json.error || 'Gagal mengaktifkan periode.');
      }
    } catch (err) {
      setError(getErrorMessage(err) || 'Terjadi kesalahan sistem.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (row: PeriodRow) => {
    const label = `${row.semester} ${row.tahun_ajaran}`;
    const ok = await confirm({
      title: `Hapus periode ${label}?`,
      description: 'Periode ini akan dihapus permanen.',
      confirmLabel: 'Hapus periode',
      destructive: true,
    });
    if (!ok) return;
    setBusyId(row.id);
    setError(null);
    setNotice(null);
    try {
      const json = await fetch(`/api/tahun-akademik/${row.id}`, { method: 'DELETE' }).then(r => r.json());
      if (json.success) {
        setNotice(`Periode ${label} dihapus.`);
        await reload();
      } else {
        setError(json.error || 'Gagal menghapus periode.');
      }
    } catch (err) {
      setError(getErrorMessage(err) || 'Terjadi kesalahan sistem.');
    } finally {
      setBusyId(null);
    }
  };

  if (sessionStatus !== 'loading' && !isUserAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
        <Navbar />
        <main className="max-w-3xl mx-auto px-4 py-16 text-center">
          <div className="p-8 bg-white dark:bg-slate-800 rounded-2xl border border-rose-200 dark:border-rose-900 shadow-xs">
            <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Akses Ditolak</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Halaman ini dikhususkan untuk Administrator sistem.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const activePeriod = periods.find(p => p.is_active);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-2 mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Dashboard
          </Link>
        </div>

        {/* Header */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-xs mb-6 flex items-start gap-4">
          <div className="p-3 bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 rounded-xl">
            <CalendarRange className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">Kelola Periode Akademik</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Setiap semester siklus perwalian (Pra-KRS → Sebelum UTS → Sebelum UAS → KHS) dihitung ulang.
              Periode aktif menjadi periode default di form monev dan monitoring perwalian.
            </p>
            <p className="text-xs mt-2">
              Periode aktif:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {activePeriod ? `${activePeriod.semester} ${activePeriod.tahun_ajaran}` : 'Belum ada'}
              </strong>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 p-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="mb-4 flex items-start gap-2 p-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {/* Create form */}
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-xs mb-6 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tahun Ajaran</label>
            <input
              type="text"
              value={tahunAjaran}
              onChange={e => setTahunAjaranInput(e.target.value)}
              placeholder="2026/2027"
              pattern="\d{4}/\d{4}"
              required
              className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 py-2 px-3 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div className="sm:w-40">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Semester</label>
            <select
              value={semester}
              onChange={e => setSemesterInput(e.target.value as SemesterType)}
              className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 py-2 px-3 bg-slate-50 dark:bg-slate-900"
            >
              <option value="GASAL">GASAL</option>
              <option value="GENAP">GENAP</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Tambah Periode'}
          </button>
        </form>

        {/* Period list */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
          {loading ? (
            <p className="p-6 text-center text-xs text-slate-500">Memuat daftar periode...</p>
          ) : periods.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">Belum ada periode akademik.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 text-left">Tahun Ajaran</th>
                  <th className="py-3 px-4 text-left">Semester</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-center">Form Monev</th>
                  <th className="py-3 px-4 text-center">Review Soal</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {periods.map(row => {
                  const used = row.monev_count + row.review_soal_count > 0;
                  const busy = busyId === row.id;
                  return (
                    <tr key={row.id} className={row.is_active ? 'bg-emerald-50/60 dark:bg-emerald-950/20' : ''}>
                      <td className="py-3 px-4 font-semibold">{row.tahun_ajaran}</td>
                      <td className="py-3 px-4">{row.semester}</td>
                      <td className="py-3 px-4">
                        {row.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <Star className="w-3 h-3" /> Aktif
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">{row.monev_count}</td>
                      <td className="py-3 px-4 text-center">{row.review_soal_count}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          {!row.is_active && (
                            <button
                              type="button"
                              onClick={() => handleActivate(row)}
                              disabled={busy}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40 disabled:opacity-50"
                            >
                              Jadikan Aktif
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            disabled={busy || row.is_active || used}
                            title={
                              row.is_active
                                ? 'Periode aktif tidak dapat dihapus'
                                : used
                                  ? 'Sudah dipakai oleh form, tidak dapat dihapus'
                                  : 'Hapus periode'
                            }
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 disabled:hover:bg-transparent"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
