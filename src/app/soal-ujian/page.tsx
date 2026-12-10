'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Upload,
  FileText,
  UserCheck,
  User,
  Search,
  Eye,
  Download,
  Trash2,
  CheckCircle2,
  Clock,
  X,
  PlusCircle,
  AlertCircle,
  FileCheck2,
  ClipboardCheck,
  ArrowRight,
  RefreshCw,
  HardDrive,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { MataKuliahSearchSelect } from '@/components/MataKuliahSearchSelect';
import { Dosen, MataKuliah, Prodi, SoalUjianAssignment } from '@/types/monev';
import { isDosen, isMonev } from '@/lib/permissions';
import { useConfirm, useToast } from '@/components/ui';

function formatFileSize(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function SoalUjianPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const { data: session } = useSession();
  const canAssignReviewer = isMonev(session?.user);
  const canUploadSoal = isDosen(session?.user) || canAssignReviewer;
  const myDosenId = (session?.user as { dosen_id?: string } | undefined)?.dosen_id || session?.user?.id || '';

  const [assignments, setAssignments] = useState<SoalUjianAssignment[]>([]);
  const [dosens, setDosens] = useState<Dosen[]>([]);
  const [prodis, setProdis] = useState<Prodi[]>([]);
  const [mataKuliahList, setMataKuliahList] = useState<MataKuliah[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [driveConfigured, setDriveConfigured] = useState(false);

  // Filters
  const [activeTab, setActiveTab] = useState<'ALL' | 'MINE' | 'UNASSIGNED' | 'PENDING' | 'REVIEWED'>('ALL');
  const [selectedProdi, setSelectedProdi] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Upload Modal State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pembuatSoal, setPembuatSoal] = useState('');
  const [reviewerDosenId, setReviewerDosenId] = useState('');
  const [selectedMataKuliahId, setSelectedMataKuliahId] = useState<string | null>(null);
  const [namaMk, setNamaMk] = useState('');
  const [kodeMk, setKodeMk] = useState('');
  const [prodiId, setProdiId] = useState('');
  const [waktuPeninjauan, setWaktuPeninjauan] = useState('UJIAN TENGAH SEMESTER (UTS)');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // PDF Preview Modal State
  const [previewItem, setPreviewItem] = useState<SoalUjianAssignment | null>(null);

  // Review / Reassign Modal State
  const [reviewItem, setReviewItem] = useState<SoalUjianAssignment | null>(null);
  const [reviewCatatan, setReviewCatatan] = useState('');
  const [reviewStatus, setReviewStatus] = useState<'UNASSIGNED' | 'PENDING' | 'REVIEWED'>('REVIEWED');
  const [reassignDosenId, setReassignDosenId] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const fetchAllData = async () => {
    const [soalRes, dosenRes, prodiRes, mkRes, statusRes] = await Promise.all([
      fetch('/api/soal-ujian').then(r => r.json()).catch(() => ({ success: false, data: [] })),
      fetch('/api/dosen').then(r => r.json()).catch(() => ({ success: false, data: [] })),
      fetch('/api/prodi').then(r => r.json()).catch(() => ({ success: false, data: [] })),
      fetch('/api/mata-kuliah').then(r => r.json()).catch(() => ({ success: false, data: [] })),
      fetch('/api/db-status').then(r => r.json()).catch(() => ({ isConnected: false })),
    ]);

    if (soalRes.success) {
      setAssignments(soalRes.data || []);
      setDriveConfigured(Boolean(soalRes.driveConfigured));
    }
    if (dosenRes.success) setDosens(dosenRes.data || []);
    if (prodiRes.success) setProdis(prodiRes.data || []);
    if (mkRes.success) setMataKuliahList(mkRes.data || []);
    if (statusRes.isConnected !== undefined) setIsDbConnected(Boolean(statusRes.isConnected));
  };

  const loadData = async () => {
    try {
      setLoading(true);
      await fetchAllData();
    } catch (err) {
      console.error('Failed to load soal ujian data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [soalRes, dosenRes, prodiRes, mkRes, statusRes] = await Promise.all([
          fetch('/api/soal-ujian').then(r => r.json()).catch(() => ({ success: false, data: [] })),
          fetch('/api/dosen').then(r => r.json()).catch(() => ({ success: false, data: [] })),
          fetch('/api/prodi').then(r => r.json()).catch(() => ({ success: false, data: [] })),
          fetch('/api/mata-kuliah').then(r => r.json()).catch(() => ({ success: false, data: [] })),
          fetch('/api/db-status').then(r => r.json()).catch(() => ({ isConnected: false })),
        ]);
        if (!active) return;
        if (soalRes.success) {
          setAssignments(soalRes.data || []);
          setDriveConfigured(Boolean(soalRes.driveConfigured));
        }
        if (dosenRes.success) setDosens(dosenRes.data || []);
        if (prodiRes.success) setProdis(prodiRes.data || []);
        if (mkRes.success) setMataKuliahList(mkRes.data || []);
        if (statusRes.isConnected !== undefined) setIsDbConnected(Boolean(statusRes.isConnected));
      } catch (err) {
        console.error('Failed to load soal ujian data:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = assignments.length;
    const mine = assignments.filter(a => myDosenId && a.reviewer_dosen_id === myDosenId).length;
    const unassigned = assignments.filter(a => a.status === 'UNASSIGNED').length;
    const pending = assignments.filter(a => a.status === 'PENDING').length;
    const reviewed = assignments.filter(a => a.status === 'REVIEWED').length;
    return { total, mine, unassigned, pending, reviewed };
  }, [assignments, myDosenId]);

  const filteredAssignments = useMemo(() => {
    // "Menunggu Review" first (assigned-to-me before others), then unassigned, then reviewed.
    // Array.prototype.sort is stable, so the API order is kept within each group.
    const rank = (item: SoalUjianAssignment) => {
      if (item.status === 'PENDING') return myDosenId && item.reviewer_dosen_id === myDosenId ? 0 : 1;
      if (item.status === 'UNASSIGNED') return 2;
      return 3;
    };
    return assignments.filter(item => {
      if (activeTab === 'MINE' && item.reviewer_dosen_id !== myDosenId) return false;
      if (activeTab === 'UNASSIGNED' && item.status !== 'UNASSIGNED') return false;
      if (activeTab === 'PENDING' && item.status !== 'PENDING') return false;
      if (activeTab === 'REVIEWED' && item.status !== 'REVIEWED') return false;
      if (selectedProdi !== 'ALL' && item.prodi_id !== selectedProdi) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchFile = item.file_name?.toLowerCase().includes(q);
        const matchMaker = item.pembuat_soal?.toLowerCase().includes(q);
        const matchReviewer = item.reviewer_nama?.toLowerCase().includes(q);
        const matchMk = item.nama_mk?.toLowerCase().includes(q) || item.kode_mk?.toLowerCase().includes(q);
        return matchFile || matchMaker || matchReviewer || matchMk;
      }
      return true;
    }).sort((a, b) => rank(a) - rank(b));
  }, [assignments, activeTab, myDosenId, selectedProdi, searchQuery]);

  const filteredMataKuliah = useMemo(() => {
    if (!prodiId) return mataKuliahList;
    return mataKuliahList.filter(mk => mk.prodi_id === prodiId);
  }, [mataKuliahList, prodiId]);

  const openUploadModal = () => {
    setSelectedFile(null);
    setPembuatSoal(session?.user?.name || (session?.user as { nama?: string } | undefined)?.nama || '');
    setReviewerDosenId('');
    setSelectedMataKuliahId(null);
    setNamaMk('');
    setKodeMk('');
    setProdiId('');
    setWaktuPeninjauan('UJIAN TENGAH SEMESTER (UTS)');
    setUploadError(null);
    setIsUploadOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setUploadError('Hanya file berformat PDF (.pdf) yang diperbolehkan.');
      setSelectedFile(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran file PDF maksimal 10 MB.');
      setSelectedFile(null);
      return;
    }
    setUploadError(null);
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Silakan pilih file soal dalam format PDF.');
      return;
    }
    if (!pembuatSoal.trim()) {
      setUploadError('Nama pembuat soal wajib diisi.');
      return;
    }

    try {
      setUploading(true);
      setUploadError(null);

      const fd = new FormData();
      fd.append('file', selectedFile);
      fd.append('pembuat_soal', pembuatSoal.trim());
      if (canAssignReviewer && reviewerDosenId) {
        fd.append('reviewer_dosen_id', reviewerDosenId);
      }
      if (namaMk.trim()) fd.append('nama_mk', namaMk.trim());
      if (kodeMk.trim()) fd.append('kode_mk', kodeMk.trim());
      if (prodiId) fd.append('prodi_id', prodiId);
      if (waktuPeninjauan) fd.append('waktu_peninjauan', waktuPeninjauan);

      const res = await fetch('/api/soal-ujian', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (json.success) {
        setIsUploadOpen(false);
        loadData();
      } else {
        setUploadError(json.error || 'Gagal mengunggah dan menugaskan soal.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah file.';
      setUploadError(message);
    } finally {
      setUploading(false);
    }
  };

  const openReviewModal = (item: SoalUjianAssignment) => {
    setReviewItem(item);
    setReviewCatatan(item.review_catatan || '');
    if (item.status === 'UNASSIGNED') {
      setReviewStatus('PENDING');
    } else {
      setReviewStatus(item.status === 'REVIEWED' ? 'REVIEWED' : 'REVIEWED');
    }
    setReassignDosenId(item.reviewer_dosen_id || myDosenId || '');
    setReviewError(null);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewItem) return;

    try {
      setSavingReview(true);
      setReviewError(null);

      const payload: {
        status: 'UNASSIGNED' | 'PENDING' | 'REVIEWED';
        review_catatan: string;
        reviewer_dosen_id?: string | null;
      } = {
        status: reviewStatus,
        review_catatan: reviewCatatan,
      };
      if (canAssignReviewer && reassignDosenId !== (reviewItem.reviewer_dosen_id || '')) {
        payload.reviewer_dosen_id = reassignDosenId || null;
        if (reassignDosenId && reviewItem.status === 'UNASSIGNED' && reviewStatus === 'UNASSIGNED') {
          payload.status = 'PENDING';
        }
      }

      const res = await fetch(`/api/soal-ujian/${reviewItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setReviewItem(null);
        loadData();
      } else {
        setReviewError(json.error || 'Gagal menyimpan hasil review.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan sistem.';
      setReviewError(message);
    } finally {
      setSavingReview(false);
    }
  };

  const handleDelete = async (item: SoalUjianAssignment) => {
    const ok = await confirm({
      title: 'Hapus berkas soal?',
      description: <>Berkas <strong>{item.file_name}</strong> (pembuat: {item.pembuat_soal}) akan dihapus permanen.</>,
      confirmLabel: 'Hapus berkas',
      destructive: true,
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/soal-ujian/${item.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setAssignments(prev => prev.filter(a => a.id !== item.id));
        toast.success('Berkas soal dihapus', item.file_name);
      } else {
        toast.error('Gagal menghapus data soal', json.error);
      }
    } catch {
      toast.error('Gagal menghapus data soal', 'Terjadi kesalahan jaringan. Coba lagi.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <Navbar isDbConnected={isDbConnected} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Banner */}
        <div className="bg-linear-to-r from-slate-900 via-blue-950 to-indigo-900 text-white rounded-2xl p-6 sm:p-8 shadow-md mb-8 relative overflow-hidden">
          <div className="relative z-10 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 text-xs font-semibold backdrop-blur">
                <Upload className="w-3.5 h-3.5" /> Modul Distribusi Soal PDF
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-semibold backdrop-blur">
                <UserCheck className="w-3.5 h-3.5" /> Penugasan Dosen Peninjau
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur ${
                  driveConfigured
                    ? 'bg-sky-500/20 text-sky-200'
                    : 'bg-amber-500/20 text-amber-200'
                }`}
              >
                <HardDrive className="w-3.5 h-3.5" />
                {driveConfigured
                  ? 'Penyimpanan: Google Drive (PDF)'
                  : 'Penyimpanan: Database Fallback (Set env Google Drive)'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Unggah & Penugasan Review Soal Ujian
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
              Setiap dosen dapat mengunggah berkas soal ujian (PDF). Tim Monev menugaskan dosen peninjau (termasuk diri sendiri) untuk melakukan evaluasi soal.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {canUploadSoal && (
                <button
                  type="button"
                  onClick={openUploadModal}
                  className="inline-flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-xs transition-all hover:scale-[1.02] cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  {canAssignReviewer ? 'Unggah & Tugaskan Soal (PDF)' : 'Unggah Soal (PDF)'}
                </button>
              )}
              <Link
                href="/review-soal"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
              >
                <FileCheck2 className="w-4 h-4" />
                Daftar Form Review Soal (047)
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-slate-300 hover:text-white text-xs sm:text-sm px-3 py-2 transition-colors"
              >
                Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-extrabold">{stats.total}</div>
              <div className="text-[11px] text-slate-500">Total Soal PDF</div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-extrabold">{stats.mine}</div>
              <div className="text-[11px] text-slate-500">Ditugaskan ke Saya</div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-extrabold">{stats.pending}</div>
              <div className="text-[11px] text-slate-500">Menunggu Review</div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-extrabold">{stats.reviewed}</div>
              <div className="text-[11px] text-slate-500">Selesai Direview</div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-4 mb-6 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'ALL', label: 'Semua Soal' },
                { key: 'MINE', label: `Ditugaskan ke Saya (${stats.mine})` },
                { key: 'UNASSIGNED', label: `Belum Ditugaskan (${stats.unassigned})` },
                { key: 'PENDING', label: 'Menunggu Review' },
                { key: 'REVIEWED', label: 'Selesai Direview' },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key as 'ALL' | 'MINE' | 'UNASSIGNED' | 'PENDING' | 'REVIEWED')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === tab.key
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Muat Ulang
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama file, pembuat soal, dosen peninjau, atau mata kuliah..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <select
                value={selectedProdi}
                onChange={(e) => setSelectedProdi(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="ALL">Semua Program Studi</option>
                {prodis.map(p => (
                  <option key={p.id} value={p.id}>{p.nama}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500">Memuat daftar soal ujian...</p>
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada soal ujian yang sesuai
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {canUploadSoal
                ? 'Klik tombol "Unggah Soal (PDF)" untuk mengunggah berkas soal ujian Anda.'
                : 'Belum ada soal ujian yang diunggah atau ditugaskan kepada Anda.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredAssignments.map(item => {
              const isAssignedToMe = Boolean(myDosenId && item.reviewer_dosen_id === myDosenId);
              const isOwnUnassigned = Boolean(
                myDosenId && item.uploaded_by_dosen_id === myDosenId && item.status === 'UNASSIGNED'
              );
              const canReviewThis = isAssignedToMe || canAssignReviewer;
              // Reviewed soal are locked; only Monev can still change them
              const canEditThis = canReviewThis && (item.status !== 'REVIEWED' || canAssignReviewer);

              return (
                <div
                  key={item.id}
                  className={`bg-white dark:bg-slate-950 rounded-xl border p-5 shadow-2xs transition-all ${
                    isAssignedToMe && item.status === 'PENDING'
                      ? 'border-indigo-300 dark:border-indigo-700 ring-1 ring-indigo-100 dark:ring-indigo-950'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.status === 'REVIEWED' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" /> Selesai Direview
                          </span>
                        ) : item.status === 'PENDING' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <Clock className="w-3 h-3" /> Menunggu Review
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <Clock className="w-3 h-3" /> Belum Ditugaskan
                          </span>
                        )}

                        {isAssignedToMe && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                            Ditugaskan ke Saya
                          </span>
                        )}

                        {item.waktu_peninjauan && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            {item.waktu_peninjauan}
                          </span>
                        )}

                        {item.prodi_nama && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-[11px] font-medium text-blue-700 dark:text-blue-300">
                            {item.prodi_nama}
                          </span>
                        )}

                        {item.storage_provider === 'google_drive' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                            <HardDrive className="w-3 h-3" /> Google Drive
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <FileText className="w-4 h-4 text-red-500 shrink-0" />
                          <span>
                            {item.nama_mk
                              ? `${item.nama_mk}${item.kode_mk ? ` (${item.kode_mk})` : ''}`
                              : item.file_name}
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Berkas: <span className="font-medium text-slate-700 dark:text-slate-300">{item.file_name}</span> ({formatFileSize(item.file_size)}) • Diunggah {formatDateTime(item.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs pt-1">
                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-slate-500">Pembuat Soal:</span>
                          <span className="font-semibold text-slate-900 dark:text-white">{item.pembuat_soal}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                          <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                          <span className="text-slate-500">Dosen Peninjau:</span>
                          {item.reviewer_nama ? (
                            <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                              {item.reviewer_nama}
                            </span>
                          ) : (
                            <span className="italic text-slate-400">
                              Belum ditentukan (menunggu Tim Monev)
                            </span>
                          )}
                        </div>
                      </div>

                      {item.review_catatan && (
                        <div className="mt-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                          <span className="font-semibold">Catatan Review:</span> {item.review_catatan}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" /> Lihat PDF
                      </button>

                      <a
                        href={`/api/soal-ujian/${item.id}/pdf?download=1`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" /> Unduh
                      </a>

                      {canReviewThis && (
                        <>
                          {item.review_soal_form_id ? (
                            <Link
                              href={`/review-soal/${item.review_soal_form_id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" /> Lihat Form 047
                            </Link>
                          ) : canEditThis ? (
                            <Link
                              href={`/review-soal/new?soalId=${item.id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" /> Isi Form 047
                            </Link>
                          ) : null}

                          {canEditThis && (
                            <button
                              type="button"
                              onClick={() => openReviewModal(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" />
                              {item.status === 'UNASSIGNED' && canAssignReviewer
                                ? 'Tugaskan Peninjau'
                                : item.status === 'REVIEWED'
                                ? 'Perbarui Catatan'
                                : 'Catatan Cepat'}
                            </button>
                          )}
                        </>
                      )}

                      {(canAssignReviewer || isOwnUnassigned) && (
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                          title="Hapus Soal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Upload & Assign Modal (Monev) */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Unggah & Tugaskan Soal Ujian (PDF)
                </h2>
                <p className="text-xs text-slate-500">
                  Unggah berkas PDF, isi nama pembuat soal, dan pilih dosen peninjau.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              {uploadError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* 1. Upload PDF */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  1. Berkas Soal Ujian (PDF) <span className="text-red-500">*</span>
                </label>
                <label className="flex flex-col items-center justify-center w-full p-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl cursor-pointer hover:border-blue-500 dark:hover:border-blue-500 bg-slate-50 dark:bg-slate-900/50 transition-colors">
                  <Upload className="w-6 h-6 text-blue-600 mb-1.5" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {selectedFile ? selectedFile.name : 'Klik untuk memilih file PDF soal'}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    {selectedFile
                      ? `Ukuran: ${formatFileSize(selectedFile.size)}`
                      : 'Format .pdf (maksimal 10 MB)'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* 2. Maker Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  2. Nama Pembuat Soal <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  list="dosen-maker-list"
                  required
                  placeholder="Masukkan nama lengkap pembuat soal..."
                  value={pembuatSoal}
                  onChange={(e) => setPembuatSoal(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <datalist id="dosen-maker-list">
                  {dosens.map(d => (
                    <option key={d.id} value={d.nama} />
                  ))}
                </datalist>
              </div>

              {/* 3. Reviewer Lecturer (MONEV only) */}
              {canAssignReviewer ? (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      3. Dosen Peninjau (Opsional — Khusus Monev)
                    </label>
                    {myDosenId && (
                      <button
                        type="button"
                        onClick={() => setReviewerDosenId(myDosenId)}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 cursor-pointer"
                      >
                        Tugaskan ke Diri Sendiri
                      </button>
                    )}
                  </div>
                  <select
                    value={reviewerDosenId}
                    onChange={(e) => setReviewerDosenId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">-- Belum Ditugaskan (Tugaskan Nanti) --</option>
                    {dosens.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.nama}{d.id === myDosenId ? ' (Saya Sendiri)' : ''} — {d.nik}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-[11px] text-blue-700 dark:text-blue-300">
                  Setelah soal diunggah, Tim Monev akan menentukan dosen peninjau untuk soal ini.
                </div>
              )}

              {/* Optional Metadata */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Informasi Mata Kuliah &amp; Ujian (Opsional)
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Program Studi
                    </label>
                    <select
                      value={prodiId}
                      onChange={(e) => {
                        const nextProdi = e.target.value;
                        setProdiId(nextProdi);
                        setSelectedMataKuliahId(null);
                        setNamaMk('');
                        setKodeMk('');
                      }}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Semua / Pilih Prodi --</option>
                      {prodis.map(p => (
                        <option key={p.id} value={p.id}>{p.nama}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Jenis Ujian
                    </label>
                    <select
                      value={waktuPeninjauan}
                      onChange={(e) => setWaktuPeninjauan(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="UJIAN TENGAH SEMESTER (UTS)">UJIAN TENGAH SEMESTER (UTS)</option>
                      <option value="UJIAN AKHIR SEMESTER (UAS)">UJIAN AKHIR SEMESTER (UAS)</option>
                      <option value="UJIAN SISIPAN">UJIAN SISIPAN</option>
                      <option value="LAINNYA">LAINNYA</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Mata Kuliah (Cari atau pilih dari daftar)
                  </label>
                  <MataKuliahSearchSelect
                    mataKuliahList={filteredMataKuliah}
                    selectedId={selectedMataKuliahId}
                    fallbackNama={namaMk}
                    fallbackKode={kodeMk}
                    onSelect={(mk) => {
                      if (!mk) {
                        setSelectedMataKuliahId(null);
                        setNamaMk('');
                        setKodeMk('');
                        return;
                      }
                      setSelectedMataKuliahId(mk.id);
                      setNamaMk(mk.nama);
                      setKodeMk(mk.kode);
                      if (mk.prodi_id && !prodiId) {
                        setProdiId(mk.prodi_id);
                      }
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Mengunggah...' : 'Unggah & Tugaskan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {previewItem.file_name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Pembuat Soal: {previewItem.pembuat_soal} • Peninjau: {previewItem.reviewer_nama}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/soal-ujian/${previewItem.id}/pdf?download=1`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh PDF
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 dark:bg-slate-900">
              <iframe
                src={`/api/soal-ujian/${previewItem.id}/pdf`}
                title={previewItem.file_name}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Review / Reassign Modal */}
      {reviewItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Review Soal Ujian
                </h2>
                <p className="text-xs text-slate-500">
                  {reviewItem.file_name} • Pembuat: {reviewItem.pembuat_soal}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewItem(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReview} className="p-6 space-y-4">
              {reviewError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{reviewError}</span>
                </div>
              )}

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-xs">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    Berkas Soal PDF
                  </div>
                  <div className="text-[11px] text-slate-500">{reviewItem.file_name}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(reviewItem)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-blue-600" /> Buka PDF
                </button>
              </div>

              {canAssignReviewer && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Dosen Peninjau (Khusus Tim Monev)
                    </label>
                    {myDosenId && (
                      <button
                        type="button"
                        onClick={() => setReassignDosenId(myDosenId)}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 cursor-pointer"
                      >
                        Tugaskan ke Diri Sendiri
                      </button>
                    )}
                  </div>
                  <select
                    value={reassignDosenId}
                    onChange={(e) => setReassignDosenId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">-- Belum Ditugaskan --</option>
                    {dosens.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.nama}{d.id === myDosenId ? ' (Saya Sendiri)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Status Review
                </label>
                <select
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value as 'UNASSIGNED' | 'PENDING' | 'REVIEWED')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="REVIEWED">Selesai Direview (REVIEWED)</option>
                  <option value="PENDING">Menunggu Review (PENDING)</option>
                  {canAssignReviewer && <option value="UNASSIGNED">Belum Ditugaskan (UNASSIGNED)</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Catatan Hasil Review
                </label>
                <textarea
                  rows={4}
                  placeholder="Tuliskan catatan kesesuaian soal dengan RPKPS, typo, alokasi waktu, dll..."
                  value={reviewCatatan}
                  onChange={(e) => setReviewCatatan(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Link
                  href={
                    reviewItem.review_soal_form_id
                      ? `/review-soal/${reviewItem.review_soal_form_id}/edit`
                      : `/review-soal/new?soalId=${reviewItem.id}`
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  {reviewItem.review_soal_form_id ? 'Edit Form ISO 047' : 'Isi Form ISO 047'}
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewItem(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingReview}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    {savingReview ? 'Menyimpan...' : 'Simpan Review'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
