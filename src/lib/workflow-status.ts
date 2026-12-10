import type { StatusTone } from '@/components/ui';
import type { MonevFormData, ReviewSoalFormData, SoalUjianAssignment } from '@/types/monev';

/** One vocabulary for statuses, used by every list, badge and timeline. */
export const FORM_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  DRAFT: { label: 'Draf', tone: 'warning' },
  SUBMITTED: { label: 'Dikirim', tone: 'info' },
  VERIFIED: { label: 'Terverifikasi', tone: 'success' },
};

export const SOAL_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  UNASSIGNED: { label: 'Belum ada peninjau', tone: 'neutral' },
  PENDING: { label: 'Menunggu tinjauan', tone: 'warning' },
  REVIEWED: { label: 'Sudah ditinjau', tone: 'success' },
};

export function formStatusInfo(status?: string | null) {
  return FORM_STATUS[String(status || 'SUBMITTED').toUpperCase()] ?? { label: String(status), tone: 'neutral' as StatusTone };
}

export function soalStatusInfo(status?: string | null) {
  return SOAL_STATUS[String(status || 'UNASSIGNED').toUpperCase()] ?? { label: String(status), tone: 'neutral' as StatusTone };
}

export type StepState = 'done' | 'current' | 'upcoming';

export interface TimelineStep {
  key: string;
  label: string;
  detail?: string;
  /** ISO time, shown only when the event really has a recorded time. */
  at?: string | null;
  state: StepState;
}

/** Marks the first unfinished step as current. */
function withStates(steps: (Omit<TimelineStep, 'state'> & { done: boolean })[]): TimelineStep[] {
  let currentSet = false;
  return steps.map(({ done, ...s }) => {
    if (done) return { ...s, state: 'done' };
    if (!currentSet) {
      currentSet = true;
      return { ...s, state: 'current' };
    }
    return { ...s, state: 'upcoming' };
  });
}

/**
 * Review Soal (047) lifecycle. With a linked exam file it starts at the upload;
 * otherwise at the form itself. Only events the database records are shown.
 */
export function reviewSoalTimeline(form: ReviewSoalFormData, soal: SoalUjianAssignment | null): TimelineStep[] {
  const status = String(form.status || 'SUBMITTED').toUpperCase();
  const submitted = status === 'SUBMITTED' || status === 'VERIFIED';
  const steps: (Omit<TimelineStep, 'state'> & { done: boolean })[] = [];

  if (soal) {
    steps.push({
      key: 'uploaded',
      label: 'Soal diunggah',
      detail: soal.uploaded_by_nama || soal.pembuat_soal || undefined,
      at: soal.created_at,
      done: true,
    });
    steps.push({
      key: 'assigned',
      label: 'Peninjau ditugaskan',
      detail: soal.reviewer_nama || undefined,
      done: soal.status !== 'UNASSIGNED' || Boolean(soal.reviewer_dosen_id),
    });
  }

  steps.push({
    key: 'created',
    label: 'Formulir review dibuat',
    detail: form.peninjau_nama || form.created_by_nama || undefined,
    at: form.created_at,
    done: true,
  });
  steps.push({
    key: 'submitted',
    label: 'Review dikirim',
    detail: submitted ? (form.peninjau_signature_url ? 'Ditandatangani peninjau' : 'Belum ditandatangani') : undefined,
    at: submitted ? soal?.reviewed_at || form.peninjau_signed_at : null,
    done: submitted,
  });
  steps.push({
    key: 'verified',
    label: 'Diverifikasi',
    done: status === 'VERIFIED',
  });
  return withStates(steps);
}

/** Monev perwalian (051) lifecycle. */
export function monevTimeline(form: MonevFormData): TimelineStep[] {
  const status = String(form.status || 'SUBMITTED').toUpperCase();
  const submitted = status === 'SUBMITTED' || status === 'VERIFIED';
  return withStates([
    { key: 'created', label: 'Formulir dibuat', detail: form.dosen_nama || undefined, at: form.created_at, done: true },
    {
      key: 'signed',
      label: 'Ditandatangani wali studi',
      at: form.signed_at,
      done: Boolean(form.signature_url),
    },
    { key: 'submitted', label: 'Dikirim', done: submitted },
    { key: 'verified', label: 'Diverifikasi', done: status === 'VERIFIED' },
  ]);
}
