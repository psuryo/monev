import {
  Mahasiswa,
  MonevFormData,
  ReviewSoalFormData,
  SoalUjianAssignment,
  TahunAkademik,
} from '@/types/monev';
import {
  PERWALIAN_STAGES,
  PerwalianStageKey,
  getStudentStageStatus,
  stageDone,
} from '@/lib/perwalian-stages';

export type ActionKind = 'draft' | 'consult' | 'review' | 'assign' | 'setup';

export interface ActionItem {
  id: string;
  kind: ActionKind;
  /** warning = waiting on you; info = worth a look. */
  tone: 'warning' | 'info';
  title: string;
  description?: string;
  href: string;
  cta: string;
}

export interface StageProgress {
  key: PerwalianStageKey;
  label: string;
  done: number;
  total: number;
  missingIds: string[];
}

const JENIS_LABEL: Record<string, string> = {
  PRA_KRS: 'Pra-KRS',
  SEBELUM_UTS: 'Sebelum UTS',
  SEBELUM_UAS: 'Sebelum UAS',
  KHS: 'KHS',
  SEBELUM_UTS_UAS: 'Sebelum UTS/UAS',
};

const MAX_INDIVIDUAL = 3;

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Per-stage perwalian progress of one lecturer's advisees in one period. */
export function getStageProgress(
  advisees: Mahasiswa[],
  monevForms: MonevFormData[],
  dosenId: string | null,
  periodId: string,
): StageProgress[] {
  const periodForms = monevForms.filter(f => f.dosen_id === dosenId && f.tahun_akademik_id === periodId);
  const statuses = advisees.map(m => ({ id: m.id, s: getStudentStageStatus(m, periodForms) }));
  return PERWALIAN_STAGES.map(stage => {
    const missingIds = statuses.filter(x => !stageDone(x.s, stage.key)).map(x => x.id);
    return {
      key: stage.key,
      label: stage.label,
      total: advisees.length,
      done: advisees.length - missingIds.length,
      missingIds,
    };
  });
}

/**
 * The stage to nudge about: the furthest stage already started that some
 * advisees still miss, else the first stage nobody has done yet.
 */
export function stageToNudge(progress: StageProgress[]): StageProgress | null {
  const started = progress.filter(p => p.done > 0 && p.missingIds.length > 0);
  if (started.length > 0) return started[started.length - 1];
  const untouched = progress.find(p => p.done === 0 && p.total > 0);
  return untouched ?? null;
}

export interface ActionInput {
  dosenId: string | null;
  isMonev: boolean;
  isAdmin: boolean;
  period: TahunAkademik | null;
  periods: TahunAkademik[];
  monevForms: MonevFormData[];
  reviewSoalForms: ReviewSoalFormData[];
  soalUjian: SoalUjianAssignment[];
  stageProgress: StageProgress[];
}

/** What the signed-in user should do next in the selected period, most urgent first. */
export function buildActionItems(input: ActionInput): ActionItem[] {
  const { dosenId, period, stageProgress } = input;
  const items: ActionItem[] = [];

  if (input.isAdmin && input.periods.length > 0 && !input.periods.some(p => p.is_active)) {
    items.push({
      id: 'setup-active-period',
      kind: 'setup',
      tone: 'warning',
      title: 'Belum ada periode akademik aktif',
      description: 'Tetapkan periode aktif agar semua dosen bekerja di semester yang sama.',
      href: '/admin/tahun-akademik',
      cta: 'Atur periode',
    });
  }

  // Exams waiting for this lecturer's review (not tied to a period in the data).
  if (dosenId) {
    const toReview = input.soalUjian.filter(s => s.reviewer_dosen_id === dosenId && s.status === 'PENDING');
    if (toReview.length > 0) {
      items.push({
        id: 'soal-to-review',
        kind: 'review',
        tone: 'warning',
        title: `${toReview.length} berkas soal menunggu tinjauan Anda`,
        description: toReview
          .slice(0, MAX_INDIVIDUAL)
          .map(s => s.nama_mk || s.file_name)
          .join(', ') + (toReview.length > MAX_INDIVIDUAL ? `, +${toReview.length - MAX_INDIVIDUAL} lainnya` : ''),
        href: '/soal-ujian',
        cta: 'Tinjau soal',
      });
    }
  }

  if (period && dosenId) {
    // Unfinished perwalian forms
    const monevDrafts = input.monevForms.filter(
      f => f.dosen_id === dosenId && f.status === 'DRAFT' && f.tahun_akademik_id === period.id && f.id,
    );
    monevDrafts.slice(0, MAX_INDIVIDUAL).forEach(f => {
      items.push({
        id: `monev-draft-${f.id}`,
        kind: 'draft',
        tone: 'warning',
        title: `Lanjutkan formulir perwalian ${JENIS_LABEL[f.jenis_pertemuan] ?? ''}`.trim(),
        description: f.tanggal_pertemuan
          ? `Draf pertemuan ${formatDate(f.tanggal_pertemuan)}`
          : 'Masih berstatus draf',
        href: `/monev/${f.id}/edit`,
        cta: 'Lanjutkan',
      });
    });
    if (monevDrafts.length > MAX_INDIVIDUAL) {
      items.push({
        id: 'monev-draft-more',
        kind: 'draft',
        tone: 'warning',
        title: `${monevDrafts.length - MAX_INDIVIDUAL} draf formulir perwalian lainnya`,
        href: '/monev',
        cta: 'Lihat semua',
      });
    }

    // Unfinished review soal forms this lecturer created
    input.reviewSoalForms
      .filter(f => f.created_by_dosen_id === dosenId && f.status === 'DRAFT' && f.tahun_akademik_id === period.id && f.id)
      .slice(0, MAX_INDIVIDUAL)
      .forEach(f => {
        items.push({
          id: `review-draft-${f.id}`,
          kind: 'draft',
          tone: 'warning',
          title: 'Lanjutkan formulir Review Soal',
          description: f.nama_mk || 'Masih berstatus draf',
          href: `/review-soal/${f.id}/edit`,
          cta: 'Lanjutkan',
        });
      });

    // Advisees who still need a perwalian session
    const nudge = stageToNudge(stageProgress);
    if (nudge) {
      const params = new URLSearchParams({
        students: nudge.missingIds.join(','),
        stage: nudge.key,
        ta: period.id,
      });
      items.push({
        id: `consult-${nudge.key}`,
        kind: 'consult',
        tone: 'warning',
        title: `${nudge.missingIds.length} mahasiswa bimbingan belum perwalian ${nudge.label}`,
        description: `${nudge.done} dari ${nudge.total} sudah tercatat untuk tahap ini.`,
        href: `/monev/new?${params.toString()}`,
        cta: 'Buat formulir',
      });
    }
  }

  // MONEV staff: uploaded exams that still need a reviewer assigned
  if (input.isMonev) {
    const unassigned = input.soalUjian.filter(s => s.status === 'UNASSIGNED');
    if (unassigned.length > 0) {
      items.push({
        id: 'soal-unassigned',
        kind: 'assign',
        tone: 'info',
        title: `${unassigned.length} berkas soal belum memiliki peninjau`,
        description: 'Tetapkan dosen peninjau agar soal dapat ditinjau sebelum ujian.',
        href: '/soal-ujian',
        cta: 'Tetapkan peninjau',
      });
    }
  }

  return items;
}
