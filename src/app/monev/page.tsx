'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  PlusCircle,
  FileText,
  Printer,
  Edit3,
  Trash2,
  Search,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  GraduationCap,
  Users,
  ArrowRight,
  RotateCcw,
  X,
  ClipboardCheck,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { MonevFormData, Prodi, TahunAkademik } from '@/types/monev';
import { useConfirm, useToast } from '@/components/ui';

function formatJenisPertemuan(jenis: string) {
  switch (jenis) {
    case 'PRA_KRS':
      return {
        label: 'Pra KRS',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
      };
    case 'SEBELUM_UTS':
      return {
        label: 'Sebelum UTS',
        badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
      };
    case 'SEBELUM_UAS':
      return {
        label: 'Sebelum UAS',
        badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
      };
    case 'KHS':
      return {
        label: 'KHS',
        badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
      };
    default:
      return {
        label: 'Sebelum UTS / UAS',
        badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
      };
  }
}

export default function DaftarFormPerwalianPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const [forms, setForms] = useState<MonevFormData[]>([]);
  const [prodis, setProdis] = useState<Prodi[]>([]);
  const [tahunAkademiks, setTahunAkademiks] = useState<TahunAkademik[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);

  // Filters
  const [selectedProdi, setSelectedProdi] = useState<string>('ALL');
  const [selectedJenis, setSelectedJenis] = useState<string>('ALL');
  const [selectedTa, setSelectedTa] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      try {
        const [formsRes, prodiRes, taRes, statusRes] = await Promise.all([
          fetch('/api/monev').then(r => r.json()).catch(() => ({ success: false, data: [] })),
          fetch('/api/prodi').then(r => r.json()).catch(() => ({ success: false, data: [] })),
          fetch('/api/tahun-akademik').then(r => r.json()).catch(() => ({ success: false, data: [] })),
          fetch('/api/db-status').then(r => r.json()).catch(() => ({ isConnected: false })),
        ]);

        if (cancelled) return;

        if (formsRes.success) {
          setForms(formsRes.data || []);
        }
        if (prodiRes.success) {
          setProdis(prodiRes.data || []);
        }
        if (taRes.success) {
          setTahunAkademiks(taRes.data || []);
        }
        if (statusRes.isConnected !== undefined) {
          setIsDbConnected(Boolean(statusRes.isConnected));
        }
      } catch (err) {
        console.error('Failed to load perwalian forms:', err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = await confirm({
      title: 'Hapus formulir Monev Perwalian?',
      description: 'Formulir ini akan dihapus permanen dan tidak dapat dikembalikan.',
      confirmLabel: 'Hapus formulir',
      destructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/monev/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setForms(prev => prev.filter(f => f.id !== id));
        toast.success('Formulir Monev Perwalian dihapus');
      } else {
        toast.error('Gagal menghapus formulir', json.error);
      }
    } catch {
      toast.error('Gagal menghapus formulir', 'Terjadi kesalahan jaringan. Coba lagi.');
    }
  };

  const resetFilters = () => {
    setSelectedProdi('ALL');
    setSelectedJenis('ALL');
    setSelectedTa('ALL');
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedProdi !== 'ALL' ||
    selectedJenis !== 'ALL' ||
    selectedTa !== 'ALL' ||
    searchQuery.trim() !== '';

  const filteredForms = useMemo(() => {
    return forms.filter(form => {
      if (selectedProdi !== 'ALL' && form.prodi_id !== selectedProdi && form.prodi_nama !== selectedProdi) {
        return false;
      }
      if (selectedJenis !== 'ALL' && form.jenis_pertemuan !== selectedJenis) {
        return false;
      }
      if (selectedTa !== 'ALL' && form.tahun_akademik_id !== selectedTa) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchDoc = form.no_dokumen?.toLowerCase().includes(q);
        const matchDosen = form.dosen_nama?.toLowerCase().includes(q) || form.dosen_nik?.toLowerCase().includes(q);
        const matchProdi = form.prodi_nama?.toLowerCase().includes(q);
        const matchMhs = form.attendees?.some(
          a => a.nama?.toLowerCase().includes(q) || a.nrp?.toLowerCase().includes(q)
        );
        return Boolean(matchDoc || matchDosen || matchProdi || matchMhs);
      }
      return true;
    });
  }, [forms, selectedProdi, selectedJenis, selectedTa, searchQuery]);

  // Statistics
  const totalForms = forms.length;
  const praKrsForms = forms.filter(f => f.jenis_pertemuan === 'PRA_KRS').length;
  const signedForms = forms.filter(f => Boolean(f.signature_url)).length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <Navbar isDbConnected={isDbConnected} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Banner Section */}
        <div className="bg-linear-to-r from-slate-900 via-blue-950 to-indigo-900 text-white rounded-2xl p-6 sm:p-8 shadow-md mb-8 relative overflow-hidden">
          <div className="relative z-10 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 text-xs font-semibold backdrop-blur">
                <CheckCircle2 className="w-3.5 h-3.5" /> Standar Dokumen ISO: 051/FORM/PDK/FT/2023
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-semibold backdrop-blur">
                <ShieldCheck className="w-3.5 h-3.5" /> Monev Perwalian Mahasiswa
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Daftar Form Perwalian
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
              Arsip dan daftar formulir bimbingan serta konsultasi perwalian mahasiswa (Form 051) yang telah dibuat di lingkungan Fakultas Teknik UKWMS.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/monev/new"
                className="inline-flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-xs transition-all hover:scale-[1.02]"
              >
                <PlusCircle className="w-4 h-4" />
                Buat Formulir Perwalian Baru
              </Link>
              <Link
                href="/perwalian"
                className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl backdrop-blur transition-all"
              >
                <Users className="w-4 h-4" />
                Mahasiswa Bimbingan
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-slate-300 hover:text-white text-xs sm:text-sm px-3 py-2 transition-colors"
              >
                Kembali ke Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{totalForms}</div>
              <div className="text-xs text-slate-500">Total Form Perwalian</div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{praKrsForms}</div>
              <div className="text-xs text-slate-500">Periode Pra KRS</div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{signedForms}</div>
              <div className="text-xs text-slate-500">Sudah Ditandatangani Kaprodi</div>
            </div>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs mb-6 space-y-3">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap items-center gap-3 grow">
              {/* Search Input */}
              <div className="relative grow min-w-55">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cari dosen wali, nama mahasiswa, NRP, atau no. dokumen..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Program Studi Filter */}
              <select
                value={selectedProdi}
                onChange={(e) => setSelectedProdi(e.target.value)}
                className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 py-2 px-3 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="ALL">Semua Program Studi</option>
                {prodis.map(p => (
                  <option key={p.id} value={p.id}>{p.nama}</option>
                ))}
              </select>

              {/* Jenis Pertemuan Filter */}
              <select
                value={selectedJenis}
                onChange={(e) => setSelectedJenis(e.target.value)}
                className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 py-2 px-3 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="ALL">Semua Periode</option>
                <option value="PRA_KRS">Pra KRS</option>
                <option value="SEBELUM_UTS">Sebelum UTS</option>
                <option value="SEBELUM_UAS">Sebelum UAS</option>
                <option value="KHS">KHS</option>
                <option value="SEBELUM_UTS_UAS">Sebelum UTS / UAS</option>
              </select>

              {/* Tahun Akademik Filter */}
              {tahunAkademiks.length > 0 && (
                <select
                  value={selectedTa}
                  onChange={(e) => setSelectedTa(e.target.value)}
                  className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 py-2 px-3 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  <option value="ALL">Semua Tahun Akademik</option>
                  {tahunAkademiks.map(ta => (
                    <option key={ta.id} value={ta.id}>
                      {ta.tahun_ajaran} ({ta.semester})
                    </option>
                  ))}
                </select>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs px-2.5 py-2 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <Link
              href="/monev/new"
              className="text-xs font-semibold px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1.5 shadow-2xs shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Form Perwalian Baru
            </Link>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/60">
            <span>
              Menampilkan <strong className="text-slate-800 dark:text-slate-200">{filteredForms.length}</strong> dari{' '}
              <strong className="text-slate-800 dark:text-slate-200">{forms.length}</strong> formulir perwalian
              {hasActiveFilters ? ' (tersaring)' : ''}
            </span>
            <span className="text-[10px] bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded-full font-medium">
              Standar ISO 051
            </span>
          </div>
        </div>

        {/* Forms List Table */}
        <div className="bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              Memuat daftar formulir perwalian...
            </div>
          ) : filteredForms.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                {hasActiveFilters ? 'Tidak ada formulir yang cocok dengan filter' : 'Belum ada formulir Perwalian'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {hasActiveFilters
                  ? 'Coba sesuaikan kata kunci pencarian atau reset filter yang aktif.'
                  : 'Buat formulir monitoring dan evaluasi perwalian mahasiswa (Form 051).'}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Filter
                </button>
              ) : (
                <Link
                  href="/monev/new"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-2xs"
                >
                  <PlusCircle className="w-4 h-4" /> Buat Formulir Sekarang
                </Link>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                    <th className="py-3 px-4">No. Dokumen &amp; Tanggal</th>
                    <th className="py-3 px-4">Dosen Wali</th>
                    <th className="py-3 px-4">Program Studi</th>
                    <th className="py-3 px-4">Periode &amp; Semester</th>
                    <th className="py-3 px-4">Mahasiswa Hadir</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredForms.map((form) => {
                    const jenisInfo = formatJenisPertemuan(form.jenis_pertemuan);
                    return (
                      <tr
                        key={form.id}
                        className="hover:bg-blue-50/30 dark:hover:bg-slate-900/50 transition-colors cursor-pointer group"
                        onClick={() => router.push(`/monev/${form.id}`)}
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                            {form.no_dokumen || '051/FORM/PDK/FT/2023'}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {form.tanggal_pertemuan
                              ? new Date(form.tanggal_pertemuan).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '-'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                            <GraduationCap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>{form.dosen_nama || 'Dosen Wali'}</span>
                          </div>
                          {form.dosen_nik && (
                            <div className="text-[10px] text-slate-500 mt-0.5">NIK: {form.dosen_nik}</div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                            {form.prodi_nama || 'Informatika'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold text-[10.5px] ${jenisInfo.badgeClass}`}>
                            {jenisInfo.label}
                          </span>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {form.semester ? `Semester ${form.semester}` : ''}
                            {form.tahun_ajaran ? ` • ${form.tahun_ajaran}` : ''}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-medium">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            <span>{form.attendees?.length || 0} Mahasiswa</span>
                          </div>
                          <div className="text-[10px] text-slate-500 truncate max-w-42.5 mt-0.5">
                            {form.attendees?.map(a => a.nama).filter(Boolean).slice(0, 2).join(', ')}
                            {(form.attendees?.length || 0) > 2 ? '...' : ''}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {form.signature_url ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10.5px] font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> Ditandatangani
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 text-[10.5px] font-medium">
                              {form.status || 'DRAFT'}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <Link
                              href={`/monev/${form.id}`}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                              title="Lihat & Cetak Formulir A4"
                            >
                              <Printer className="w-4 h-4" />
                            </Link>
                            <Link
                              href={`/monev/${form.id}/edit`}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                              title="Edit Formulir"
                            >
                              <Edit3 className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={(e) => handleDelete(form.id!, e)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                              title="Hapus Formulir"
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
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
