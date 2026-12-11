'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { 
  Printer, 
  ArrowLeft, 
  Eye, 
  CheckCircle2, 
  AlertCircle, 
  BookOpen, 
  UserCheck, 
  Building2, 
  Check, 
  X,
  FileCheck2,
  Lock,
  ShieldCheck,
  FileText,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { 
  Prodi, 
  Dosen, 
  TahunAkademik, 
  MataKuliah, 
  ReviewSoalFormData, 
  DEFAULT_REVIEW_SOAL_POINTS,
  SoalUjianAssignment
} from '@/types/monev';
import { SignatureCanvas } from './SignatureCanvas';
import { MataKuliahSearchSelect } from './MataKuliahSearchSelect';
import { getErrorMessage } from '@/lib/errors';
import { isMonev } from '@/lib/permissions';
import { Button, useToast } from '@/components/ui';
import { ReviewSoalPrintLayout } from './ReviewSoalPrintLayout';
import {
  DraftRestoreBanner,
  FormSaveBar,
  FormSectionNav,
  ReviewChecklist,
  scrollToSection,
  useFormDraft,
  useUnsavedChangesGuard,
  type ChecklistIssue,
  type FormSection,
} from '@/components/forms';

interface ReviewSoalFormEditorProps {
  initialData?: ReviewSoalFormData;
  isEditMode?: boolean;
  soalId?: string;
}

export function ReviewSoalFormEditor({ initialData, isEditMode = false, soalId }: ReviewSoalFormEditorProps) {
  const router = useRouter();
  const { data: session } = useSession();

  // Reference lists
  const [prodis, setProdis] = useState<Prodi[]>([]);
  const [dosens, setDosens] = useState<Dosen[]>([]);
  const [tahunAkademiks, setTahunAkademiks] = useState<TahunAkademik[]>([]);
  const [mataKuliahList, setMataKuliahList] = useState<MataKuliah[]>([]);

  // Form State
  const [formData, setFormData] = useState<ReviewSoalFormData>(() => {
    if (initialData) return initialData;

    return {
      no_dokumen: '047/FORM/PDK/FT/2023',
      prodi_id: '',
      tahun_akademik_id: '',
      semester_tipe: 'GASAL',
      mata_kuliah_id: null,
      nama_mk: '',
      kode_mk: '',
      semester_mk: '1',
      sks_mk: 3,
      dosen_pengampu: '',
      waktu_peninjauan: 'UJIAN TENGAH SEMESTER (UTS)',
      tanggal_peninjauan: new Date().toISOString().split('T')[0],
      kota_peninjauan: 'Surabaya',
      peninjau_dosen_id: null,
      peninjau_nama: '',
      peninjau_nik: '',
      peninjau_signature_url: null,
      peninjau_signed_at: null,
      kaprodi_dosen_id: null,
      kaprodi_nama: 'Ir. Drs. Peter R. Angka, M.Kom., IPM., ASEAN Eng.',
      kaprodi_nik: '581880136',
      kaprodi_signature_url: '/api/signature/kaprodi',
      kaprodi_signed_at: null,
      status: 'SUBMITTED',
      catatan_umum: '',
      items: DEFAULT_REVIEW_SOAL_POINTS.map(p => ({ ...p })),
    };
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [linkedSoal, setLinkedSoal] = useState<SoalUjianAssignment | null>(null);
  const [showPdfPreview, setShowPdfPreview] = useState(true);

  // Sync peninjau to active logged-in user
  // No effect needed: the render falls back to the session user for display,
  // and handleSave enforces the session user as peninjau/creator for new forms.

  // Load Reference Datasets
  useEffect(() => {
    async function loadReferences() {
      try {
        const [prodiRes, dosenRes, taRes, mkRes, soalRes] = await Promise.all([
          fetch('/api/prodi').then(r => r.json()),
          fetch('/api/dosen').then(r => r.json()),
          fetch('/api/tahun-akademik').then(r => r.json()),
          fetch('/api/mata-kuliah').then(r => r.json()),
          soalId && !initialData
            ? fetch(`/api/soal-ujian/${soalId}`).then(r => r.json()).catch(() => null)
            : Promise.resolve(null),
        ]);

        if (prodiRes.success) setProdis(prodiRes.data);
        if (dosenRes.success) setDosens(dosenRes.data);
        if (taRes.success) setTahunAkademiks(taRes.data);
        if (mkRes.success) setMataKuliahList(mkRes.data);

        const soalData: SoalUjianAssignment | null = soalRes?.success ? soalRes.data : null;
        if (soalData) {
          setLinkedSoal(soalData);
        }

        // Auto-select initial defaults if new form
        if (!initialData) {
          const defaultProdi = prodiRes.data?.find((p: Prodi) => p.kode === 'INF') || prodiRes.data?.[0];
          const activeTa = taRes.data?.find((t: TahunAkademik) => t.is_active) || taRes.data?.[0];
          const matchedMk: MataKuliah | undefined = soalData && mkRes.data
            ? mkRes.data.find(
                (m: MataKuliah) =>
                  (soalData.kode_mk && m.kode.toLowerCase() === soalData.kode_mk.toLowerCase()) ||
                  (soalData.nama_mk && m.nama.toLowerCase() === soalData.nama_mk.toLowerCase())
              )
            : undefined;

          setFormData(prev => ({
            ...prev,
            prodi_id: soalData?.prodi_id || matchedMk?.prodi_id || prev.prodi_id || defaultProdi?.id || '',
            tahun_akademik_id: prev.tahun_akademik_id || activeTa?.id || '',
            semester_tipe: activeTa?.semester || 'GASAL',
            mata_kuliah_id: matchedMk?.id || prev.mata_kuliah_id || null,
            nama_mk: matchedMk?.nama || soalData?.nama_mk || prev.nama_mk,
            kode_mk: matchedMk?.kode || soalData?.kode_mk || prev.kode_mk,
            sks_mk: matchedMk?.sks || prev.sks_mk,
            semester_mk: matchedMk ? String(matchedMk.semester) : prev.semester_mk,
            dosen_pengampu: soalData?.pembuat_soal || prev.dosen_pengampu,
            waktu_peninjauan: soalData?.waktu_peninjauan || prev.waktu_peninjauan,
            peninjau_nama: (session?.user?.name || session?.user?.nama || prev.peninjau_nama || ''),
            peninjau_nik: (session?.user?.nik || prev.peninjau_nik || ''),
            peninjau_dosen_id: (session?.user?.dosen_id || prev.peninjau_dosen_id || null),
          }));
        } else if (initialData && !initialData.mata_kuliah_id && mkRes.data) {
          // If editing an existing form without mata_kuliah_id, match from master data
          const matchedMk = mkRes.data.find(
            (m: MataKuliah) => 
              m.kode.toLowerCase() === initialData.kode_mk?.toLowerCase() ||
              m.nama.toLowerCase() === initialData.nama_mk?.toLowerCase()
          );
          if (matchedMk) {
            setFormData(prev => ({
              ...prev,
              mata_kuliah_id: matchedMk.id,
            }));
          }
        }
      } catch (err) {
        console.error('Failed to load references:', err);
      }
    }

    loadReferences();
  }, [initialData, session, soalId]);

  // Filter Mata Kuliah based on selected Prodi
  const filteredMataKuliah = mataKuliahList.filter(
    mk => !formData.prodi_id || mk.prodi_id === formData.prodi_id
  );

  // Handle selecting a course from dropdown
  const handleSelectMataKuliah = (mkId: string) => {
    if (!mkId) {
      setFormData(prev => ({
        ...prev,
        mata_kuliah_id: null,
        nama_mk: '',
        kode_mk: '',
        sks_mk: 3,
        semester_mk: '1',
      }));
      return;
    }

    const selected = mataKuliahList.find(m => m.id === mkId);
    if (selected) {
      setFormData(prev => ({
        ...prev,
        mata_kuliah_id: selected.id,
        nama_mk: selected.nama,
        kode_mk: selected.kode,
        sks_mk: selected.sks,
        semester_mk: String(selected.semester),
      }));
    }
  };

  // Handle changing item Ya/Tidak or Keterangan
  const handleItemChange = (index: number, field: 'is_sesuai' | 'keterangan', value: string) => {
    setFormData(prev => {
      const nextItems = [...prev.items];
      nextItems[index] = {
        ...nextItems[index],
        [field]: value,
      };
      return { ...prev, items: nextItems };
    });
  };

  // Quick select Dosen Pengampu
  const handleAddDosenPengampu = (dosenName: string) => {
    setFormData(prev => {
      const current = prev.dosen_pengampu.trim();
      if (!current) return { ...prev, dosen_pengampu: dosenName };
      if (current.includes(dosenName)) return prev;
      return { ...prev, dosen_pengampu: `${current}, ${dosenName}` };
    });
  };

  // Soal ujian this form belongs to: from ?soalId= for new forms, or the stored link when editing
  const targetSoalId = soalId || initialData?.linked_soal_id || null;
  const alreadyReviewed = initialData?.linked_soal_status === 'REVIEWED';
  const userIsMonev = isMonev(session?.user);

  // Creating a new form for a soal is blocked when the soal already has a form
  // (would create a duplicate) or is REVIEWED and the user is not Monev.
  const newFormBlockedReason = (() => {
    if (isEditMode || !linkedSoal) return null;
    if (linkedSoal.status === 'REVIEWED' && !userIsMonev) {
      return 'Soal ini sudah selesai direview. Hanya Tim Monev yang dapat mengubahnya.';
    }
    if (linkedSoal.review_soal_form_id) {
      return 'Soal ini sudah memiliki Form 047. Buka formulir yang ada untuk mengubahnya.';
    }
    return null;
  })();

  const toast = useToast();
  const [mode, setMode] = useState<'edit' | 'review'>('edit');

  // Autosave to this browser + unsaved-changes guard. Signatures are never stored locally.
  const draft = useFormDraft({
    storageKey: `reviewSoal:${initialData?.id ?? (soalId ? `soal-${soalId}` : 'new')}`,
    data: formData,
    omit: ['peninjau_signature_url', 'peninjau_signed_at', 'kaprodi_signature_url', 'kaprodi_signed_at'],
    serverUpdatedAt: initialData?.updated_at,
  });
  useUnsavedChangesGuard(draft.dirty);

  const { sections, blockingIssues, warningIssues } = useMemo(() => {
    const blocking: ChecklistIssue[] = [];
    const warnings: ChecklistIssue[] = [];
    if (newFormBlockedReason) blocking.push({ sectionId: 'rs-periode', message: newFormBlockedReason });

    const periodeComplete = Boolean(formData.prodi_id && formData.tahun_akademik_id && formData.semester_tipe);
    if (!formData.prodi_id) blocking.push({ sectionId: 'rs-periode', message: 'Pilih Program Studi.' });
    if (!formData.tahun_akademik_id) blocking.push({ sectionId: 'rs-periode', message: 'Pilih Tahun Akademik.' });

    const mkChosen = Boolean(formData.mata_kuliah_id && formData.nama_mk.trim() && formData.kode_mk.trim());
    const pengampuFilled = Boolean(formData.dosen_pengampu.trim());
    if (!mkChosen) blocking.push({ sectionId: 'rs-mk', message: 'Pilih Mata Kuliah dari daftar kurikulum.' });
    if (!pengampuFilled) blocking.push({ sectionId: 'rs-mk', message: 'Isi Dosen Pengampu.' });

    // Point 8 ("Catatan lain-lain") is free text and may stay empty.
    const unanswered = formData.items.filter(i => i.nomor !== 8 && i.is_sesuai !== 'YA' && i.is_sesuai !== 'TIDAK');
    if (unanswered.length > 0) {
      warnings.push({ sectionId: 'rs-poin', message: `${unanswered.length} poin peninjauan belum dijawab YA/TIDAK.` });
    }

    const signed = Boolean(formData.peninjau_signature_url);
    if (!signed) warnings.push({ sectionId: 'rs-ttd', message: 'Formulir belum ditandatangani dosen peninjau.' });

    const list: FormSection[] = [
      { id: 'rs-periode', label: 'Periode & prodi', state: periodeComplete && !newFormBlockedReason ? 'complete' : 'incomplete' },
      { id: 'rs-mk', label: 'Mata kuliah & pengampu', state: mkChosen && pengampuFilled ? 'complete' : 'incomplete' },
      { id: 'rs-poin', label: 'Poin peninjauan', state: unanswered.length === 0 ? 'complete' : 'incomplete' },
      { id: 'rs-ttd', label: 'Pengesahan', state: signed ? 'complete' : 'incomplete' },
      { id: 'rs-catatan', label: 'Catatan & status', state: formData.catatan_umum?.trim() ? 'complete' : 'optional' },
    ];
    return { sections: list, blockingIssues: blocking, warningIssues: warnings };
  }, [formData, newFormBlockedReason]);

  const progress = {
    done: sections.filter(x => x.state === 'complete').length,
    total: sections.filter(x => x.state !== 'na').length,
  };

  // Save. 'draft' keeps a new form as DRAFT (or saves changes to a submitted one) and stays here;
  // 'final' submits and leaves the editor.
  const handleSave = async (saveMode: 'draft' | 'final') => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetStatus =
      saveMode === 'final'
        ? formData.status === 'VERIFIED' ? 'VERIFIED' : 'SUBMITTED'
        : isEditMode && formData.status !== 'DRAFT' ? formData.status : 'DRAFT';

    // The server needs prodi, period, course and dosen pengampu even for a draft.
    if (blockingIssues.length > 0) {
      toast.error('Formulir belum lengkap', blockingIssues[0].message);
      if (saveMode === 'final') setMode('review');
      return;
    }

    const currentUserName = session?.user?.name || session?.user?.nama || formData.peninjau_nama;
    const currentUserNik = session?.user?.nik || formData.peninjau_nik;
    const currentUserDosenId = session?.user?.dosen_id || session?.user?.id || formData.peninjau_dosen_id;

    try {
      setSubmitting(true);
      const payload: ReviewSoalFormData = {
        ...formData,
        // Always enforce active user as peninjau for new forms, or retain existing for edits
        peninjau_nama: !isEditMode ? currentUserName : (formData.peninjau_nama || currentUserName),
        peninjau_nik: !isEditMode ? currentUserNik : (formData.peninjau_nik || currentUserNik),
        peninjau_dosen_id: !isEditMode ? currentUserDosenId : (formData.peninjau_dosen_id || currentUserDosenId),
        created_by_dosen_id: formData.created_by_dosen_id || currentUserDosenId,
        created_by_nik: formData.created_by_nik || currentUserNik,
        created_by_nama: formData.created_by_nama || currentUserName,
        status: targetStatus,
      };

      const url = formData.id ? `/api/review-soal/${formData.id}` : '/api/review-soal';
      const method = formData.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Gagal menyimpan formulir Review Soal.');
      }

      // Link the form to its soal ujian. A draft keeps the soal PENDING (still editable by
      // the reviewer); a submitted form marks it REVIEWED, which locks it to Monev only.
      const isFinal = payload.status !== 'DRAFT';
      const shouldPatchSoal =
        targetSoalId && json.data?.id && (!isEditMode || (isFinal && !alreadyReviewed));
      if (shouldPatchSoal) {
        await fetch(`/api/soal-ujian/${targetSoalId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            review_soal_form_id: json.data.id,
            ...(isFinal ? { status: 'REVIEWED', review_catatan: formData.catatan_umum || undefined } : {}),
          }),
        }).catch(err => console.warn('Gagal menautkan form ke soal ujian:', err));
      }

      const saved: ReviewSoalFormData = { ...payload, id: json.data.id };
      draft.markSaved(saved);

      if (saveMode === 'final') {
        toast.success('Formulir Review Soal terkirim');
        // Linked to a soal ujian: return to the soal list (pending items shown on top)
        router.push(targetSoalId ? '/soal-ujian' : `/review-soal/${json.data.id}`);
        return;
      }

      setFormData(saved);
      toast.success(targetStatus === 'DRAFT' ? 'Draf disimpan' : 'Perubahan disimpan', 'Anda dapat melanjutkannya kapan saja.');
      if (!isEditMode) {
        router.replace(`/review-soal/${json.data.id}/edit`);
      }
    } catch (err) {
      toast.error('Gagal menyimpan formulir', getErrorMessage(err) || 'Terjadi kesalahan saat menyimpan.');
    } finally {
      setSubmitting(false);
    }
  };

  const openReview = () => {
    setMode('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fixSection = (sectionId: string) => {
    setMode('edit');
    window.setTimeout(() => scrollToSection(sectionId), 50);
  };

  const restoreDraft = () => {
    const restored = draft.restore();
    if (restored) {
      setFormData(prev => ({ ...prev, ...restored }));
      toast.info('Draf dipulihkan', 'Periksa kembali isinya, lalu simpan atau kirim.');
    }
  };

  return (
    <div className="app-container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-36 sm:pb-28" onChangeCapture={draft.markInteraction} onClickCapture={draft.markInteraction}>
      {/* Header Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={targetSoalId ? '/soal-ujian' : '/review-soal'}
            className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
                047/FORM/PDK/FT/2023
              </span>
              <span className="text-xs text-slate-500">Monev Peninjauan RPKPS</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
              {isEditMode ? 'Edit Formulir Review Soal & BAP' : 'Buat Formulir Peninjauan Soal & BAP'}
            </h1>
          </div>
        </div>
      </div>

      {/* Alert Notices */}
      {newFormBlockedReason && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-sm text-amber-800 dark:text-amber-300 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{newFormBlockedReason}</span>
          </div>
          {linkedSoal?.review_soal_form_id && (
            <Link
              href={`/review-soal/${linkedSoal.review_soal_form_id}`}
              className="font-semibold underline hover:no-underline"
            >
              Lihat Form 047
            </Link>
          )}
        </div>
      )}

      {linkedSoal && (
        <div className="mb-6 rounded-2xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-950 shadow-xs overflow-hidden">
          <div className="p-4 bg-blue-50/80 dark:bg-blue-950/40 flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 dark:border-blue-900">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-blue-900 dark:text-blue-200">
                  Berkas Soal Terkait: {linkedSoal.file_name}
                </div>
                <div className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
                  Pembuat Soal: <span className="font-semibold">{linkedSoal.pembuat_soal}</span>
                  {linkedSoal.nama_mk ? ` • MK: ${linkedSoal.nama_mk}` : ''}
                  {linkedSoal.kode_mk ? ` (${linkedSoal.kode_mk})` : ''}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPdfPreview(prev => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-700 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer"
              >
                {showPdfPreview ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                {showPdfPreview ? 'Sembunyikan PDF' : 'Tampilkan PDF'}
              </button>
              <a
                href={`/api/soal-ujian/${linkedSoal.id}/pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <Eye className="w-3.5 h-3.5" /> Buka Tab Baru
              </a>
            </div>
          </div>

          {showPdfPreview && (
            <div className="h-115 bg-slate-100 dark:bg-slate-900">
              <iframe
                src={`/api/soal-ujian/${linkedSoal.id}/pdf`}
                title={linkedSoal.file_name}
                className="w-full h-full border-0"
              />
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-3 text-red-800 dark:text-red-200 text-sm">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Perhatian</p>
            <p className="mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-start gap-3 text-emerald-800 dark:text-emerald-200 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="font-semibold">{successMessage}</p>
        </div>
      )}

      {/* Main Form Body */}
      {mode === 'edit' ? (
      <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      <FormSectionNav sections={sections} className="mb-4 lg:mb-0" />
      <div className="space-y-6 min-w-0">
        {draft.restorable && (
          <DraftRestoreBanner savedAt={draft.restorable.savedAt} onRestore={restoreDraft} onDiscard={draft.discard} />
        )}

        {/* Section 1: Periode & Program Studi */}
        <div id="rs-periode" data-form-section className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Building2 className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              1. Identitas Program Studi & Periode Peninjauan
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Program Studi */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Program Studi *
              </label>
              <select
                value={formData.prodi_id}
                onChange={(e) => {
                  const newProdiId = e.target.value;
                  setFormData(prev => {
                    const currentMk = mataKuliahList.find(m => m.id === prev.mata_kuliah_id);
                    const isStillValid = currentMk && currentMk.prodi_id === newProdiId;
                    return {
                      ...prev,
                      prodi_id: newProdiId,
                      mata_kuliah_id: isStillValid ? prev.mata_kuliah_id : null,
                      nama_mk: isStillValid ? prev.nama_mk : '',
                      kode_mk: isStillValid ? prev.kode_mk : '',
                      semester_mk: isStillValid ? prev.semester_mk : '1',
                      sks_mk: isStillValid ? prev.sks_mk : 3,
                    };
                  });
                }}
                className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Pilih Program Studi --</option>
                {prodis.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} ({p.kode})
                  </option>
                ))}
              </select>
            </div>

            {/* Tahun Akademik */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tahun Akademik *
              </label>
              <select
                value={formData.tahun_akademik_id}
                onChange={(e) => setFormData({ ...formData, tahun_akademik_id: e.target.value })}
                className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Pilih Tahun Akademik --</option>
                {tahunAkademiks.map((ta) => (
                  <option key={ta.id} value={ta.id}>
                    {ta.tahun_ajaran} ({ta.semester}) {ta.is_active ? '— Aktif' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Semester Tipe */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Semester *
              </label>
              <select
                value={formData.semester_tipe}
                onChange={(e) => setFormData({ ...formData, semester_tipe: e.target.value })}
                className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="GASAL">GASAL</option>
                <option value="GENAP">GENAP</option>
                <option value="SISIPAN">SISIPAN</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Mata Kuliah & Dosen Pengampu */}
        <div id="rs-mk" data-form-section className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-blue-600" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                2. Mata Kuliah & Dosen Pengampu
              </h2>
            </div>
          </div>

          <div className="space-y-4">
            {/* Searchable Selector Mata Kuliah */}
            <div>
              <label className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <span>Pilih Mata Kuliah * (Ketik untuk mencari dari kurikulum prodi)</span>
                {filteredMataKuliah.length > 0 && (
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    {filteredMataKuliah.length} mata kuliah
                  </span>
                )}
              </label>
              <MataKuliahSearchSelect
                mataKuliahList={filteredMataKuliah}
                selectedId={formData.mata_kuliah_id}
                onSelect={(mk) => handleSelectMataKuliah(mk ? mk.id : '')}
                fallbackNama={formData.nama_mk}
                fallbackKode={formData.kode_mk}
                disabled={submitting}
              />
              {filteredMataKuliah.length === 0 && (
                <p className="text-sm text-amber-600 dark:text-amber-400 mt-1">
                  Belum ada daftar mata kuliah untuk Program Studi ini atau silakan pilih Program Studi terlebih dahulu.
                </p>
              )}
            </div>

            {/* Read-Only Details: Nama, Kode, SKS, Semester */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-6">
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Nama Mata Kuliah (Otomatis)
                </label>
                <input
                  type="text"
                  readOnly
                  disabled
                  placeholder="Pilih mata kuliah dari pencarian di atas"
                  value={formData.nama_mk}
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-medium cursor-not-allowed select-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Kode MK (Otomatis)
                </label>
                <input
                  type="text"
                  readOnly
                  disabled
                  placeholder="Kode MK"
                  value={formData.kode_mk}
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-mono font-semibold cursor-not-allowed select-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Semester & SKS (Otomatis)
                </label>
                <input
                  type="text"
                  readOnly
                  disabled
                  placeholder="Semester & SKS"
                  value={formData.nama_mk ? `Semester ${formData.semester_mk || '-'} • ${formData.sks_mk || 3} SKS` : ''}
                  className="w-full text-sm rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-medium cursor-not-allowed select-none"
                />
              </div>
            </div>

            {/* Dosen Pengampu with quick chips */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Dosen Pengampu * (Bisa multi dosen, dipisahkan tanda koma)
              </label>
              <input
                type="text"
                placeholder="Contoh: Philipus Suryo Subandoro, S.Kom., M.Kom."
                value={formData.dosen_pengampu}
                onChange={(e) => setFormData({ ...formData, dosen_pengampu: e.target.value })}
                className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />

              {dosens.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-sm text-slate-400 font-semibold uppercase">Klik cepat dosen:</span>
                  {dosens.slice(0, 5).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleAddDosenPengampu(d.nama)}
                      className="text-sm px-2 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                    >
                      + {d.nama.split(',')[0]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Waktu Peninjauan *
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {[
                    'UJIAN TENGAH SEMESTER (UTS)',
                    'UJIAN AKHIR SEMESTER (UAS)',
                    'EVALUASI PERKULIAHAN AWAL',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormData({ ...formData, waktu_peninjauan: preset })}
                      className={`text-sm px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                        formData.waktu_peninjauan === preset
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {preset.split('(')[1]?.replace(')', '') || preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={formData.waktu_peninjauan}
                  onChange={(e) => setFormData({ ...formData, waktu_peninjauan: e.target.value })}
                  className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Peninjauan *
                </label>
                <input
                  type="date"
                  value={formData.tanggal_peninjauan}
                  onChange={(e) => setFormData({ ...formData, tanggal_peninjauan: e.target.value })}
                  className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Tabel 8 Poin Peninjauan */}
        <div id="rs-poin" data-form-section className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <FileCheck2 className="w-5 h-5 text-emerald-600" />
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  3. Poin-Poin Peninjauan Kesesuaian BAP & Soal Ujian (8 Poin Standar)
                </h2>
                <p className="text-sm text-slate-500">
                  Formulir ISO No. 047/FORM/PDK/FT/2023
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {formData.items.map((item, idx) => {
              const isYa = item.is_sesuai?.toUpperCase() === 'YA';
              const isTidak = item.is_sesuai?.toUpperCase() === 'TIDAK';

              return (
                <div
                  key={item.nomor || idx}
                  className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 hover:border-blue-300 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Number & Question Title */}
                    <div className="flex items-start gap-3 grow">
                      <span className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                        {item.nomor}
                      </span>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.poin_peninjauan}
                      </div>
                    </div>

                    {/* YA / TIDAK Toggle Buttons */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleItemChange(idx, 'is_sesuai', isYa ? '' : 'YA')}
                        className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-all flex items-center gap-1 cursor-pointer ${
                          isYa
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-emerald-50'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" /> YA
                      </button>

                      <button
                        type="button"
                        onClick={() => handleItemChange(idx, 'is_sesuai', isTidak ? '' : 'TIDAK')}
                        className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-all flex items-center gap-1 cursor-pointer ${
                          isTidak
                            ? 'bg-red-600 text-white shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-red-50'
                        }`}
                      >
                        <X className="w-3.5 h-3.5" /> TIDAK
                      </button>
                    </div>
                  </div>

                  {/* Keterangan field */}
                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <input
                      type="text"
                      placeholder={item.nomor === 8 ? "Tulis catatan lain-lain / rekomendasi peninjau..." : "Keterangan tambahan (opsional)..."}
                      value={item.keterangan || ''}
                      onChange={(e) => handleItemChange(idx, 'keterangan', e.target.value)}
                      className="w-full text-sm rounded-lg border border-slate-200 dark:border-slate-700 p-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 4: Pengesahan & Tanda Tangan */}
        <div id="rs-ttd" data-form-section className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <UserCheck className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                4. Pengesahan & Tanda Tangan Digital Dosen Peninjau
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Peninjauan soal secara otomatis terikat dengan akun dosen yang aktif login dan tidak dapat dialihkan ke pengguna lain.
              </p>
            </div>
          </div>

          <div className="max-w-2xl">
            {/* Dosen Peninjau */}
            <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Dosen Peninjau (User Aktif)
                  </h3>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    <Lock className="w-3 h-3" /> Akun Login Aktif
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Nama Lengkap Peninjau (Terkunci)
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={formData.peninjau_nama || session?.user?.name || session?.user?.nama || 'Memuat...'}
                    className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 font-medium cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    NIK Peninjau (Terkunci)
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={formData.peninjau_nik || session?.user?.nik || '-'}
                    className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 font-medium cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-sm text-blue-700 dark:text-blue-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>
                  Peninjauan soal hanya dapat dilakukan oleh dosen yang sedang login. Identitas peninjau terkunci otomatis sesuai sesi akun Anda.
                </span>
              </div>

              <div className="pt-2">
                <label className="block text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Bubuhkan Tanda Tangan Digital Peninjau:
                </label>
                <SignatureCanvas
                  initialSignature={formData.peninjau_signature_url}
                  signerName={formData.peninjau_nama || session?.user?.name || session?.user?.nama || 'Peninjau'}
                  onSave={(signatureData) => setFormData(prev => ({
                    ...prev,
                    peninjau_signature_url: signatureData,
                    peninjau_signed_at: signatureData ? new Date().toISOString() : null
                  }))}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: Catatan Tambahan & Status */}
        <div id="rs-catatan" data-form-section className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Catatan Umum / Rekomendasi Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                placeholder="Tulis catatan atau saran tindak lanjut perkuliahan / soal ujian..."
                value={formData.catatan_umum || ''}
                onChange={(e) => setFormData({ ...formData, catatan_umum: e.target.value })}
                className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Status Dokumen
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as ReviewSoalFormData['status'] })}
                className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
              >
                <option value="DRAFT">DRAFT (Dalam Pengerjaan)</option>
                <option value="SUBMITTED">SUBMITTED (Diajukan)</option>
                <option value="VERIFIED">VERIFIED (Terverifikasi)</option>
              </select>
            </div>
          </div>
        </div>

      </div>
      </div>
      ) : (
        <div className="flex flex-col items-center">
          <ReviewChecklist
            blocking={blockingIssues}
            warnings={warningIssues}
            onBack={() => setMode('edit')}
            onFix={fixSection}
            onSubmit={() => handleSave('final')}
            submitting={submitting}
            submitLabel={formData.status === 'DRAFT' || !isEditMode ? 'Kirim formulir' : 'Simpan & kirim'}
            extraActions={
              <Button variant="ghost" onClick={() => window.print()}>
                <Printer className="w-4 h-4" aria-hidden /> Cetak
              </Button>
            }
          />
          <div className="w-full flex justify-center overflow-x-auto py-4 bg-slate-200 dark:bg-slate-950 rounded-xl p-4 shadow-inner">
            <div className="shadow-2xl bg-white">
              <ReviewSoalPrintLayout data={formData} />
            </div>
          </div>
        </div>
      )}

      {mode === 'edit' && (
        <FormSaveBar
          dirty={draft.dirty}
          saving={submitting}
          autosavedAt={draft.autosavedAt}
          progress={progress}
          secondaryLabel={isEditMode && formData.status !== 'DRAFT' ? 'Simpan perubahan' : 'Simpan draf'}
          onSecondary={() => handleSave('draft')}
          primaryLabel="Tinjau & kirim"
          onPrimary={openReview}
        />
      )}
    </div>
  );
}
