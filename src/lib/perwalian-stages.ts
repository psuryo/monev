import { Mahasiswa, MonevFormData } from '@/types/monev';

export const PERWALIAN_STAGES = [
  { key: 'PRA_KRS', label: 'Pra-KRS' },
  { key: 'SEBELUM_UTS', label: 'Sebelum UTS' },
  { key: 'SEBELUM_UAS', label: 'Sebelum UAS' },
  { key: 'KHS', label: 'KHS' },
] as const;

export type PerwalianStageKey = (typeof PERWALIAN_STAGES)[number]['key'];

export interface StudentStageStatus {
  hasPraKrs: boolean;
  hasSebelumUts: boolean;
  hasSebelumUas: boolean;
  hasKhs: boolean;
  completedCount: number;
  status: 'BELUM' | 'PARSIAL' | 'SUDAH';
}

/** Whether a student appears in a form: as attendee, in the Pra-KRS table, or in a temuan. */
export function formIncludesStudent(form: MonevFormData, student: Pick<Mahasiswa, 'id' | 'nrp'>): boolean {
  const nrp = student.nrp?.trim();
  return Boolean(
    form.attendees?.some(a => a.mahasiswa_id === student.id || (nrp && a.nrp?.trim() === nrp)) ||
      form.pra_krs?.some(pk => pk.mahasiswa_id === student.id || (nrp && pk.nrp?.trim() === nrp)) ||
      form.temuan?.some(t => t.mahasiswa_id === student.id || (nrp && t.mahasiswa_nrp?.trim() === nrp)),
  );
}

/**
 * Which of the four perwalian stages a student has completed, given the forms of
 * ONE period (stages repeat every semester and are never counted across periods).
 */
export function getStudentStageStatus(
  student: Pick<Mahasiswa, 'id' | 'nrp'>,
  periodForms: MonevFormData[],
): StudentStageStatus {
  // A draft is not a held session yet.
  const attended = periodForms.filter(f => f.status !== 'DRAFT' && formIncludesStudent(f, student));
  const hasPraKrs = attended.some(f => f.jenis_pertemuan === 'PRA_KRS');
  const hasSebelumUts = attended.some(f => f.jenis_pertemuan === 'SEBELUM_UTS' || f.jenis_pertemuan === 'SEBELUM_UTS_UAS');
  const hasSebelumUas = attended.some(f => f.jenis_pertemuan === 'SEBELUM_UAS' || f.jenis_pertemuan === 'SEBELUM_UTS_UAS');
  const hasKhs = attended.some(f => f.jenis_pertemuan === 'KHS');
  const completedCount = [hasPraKrs, hasSebelumUts, hasSebelumUas, hasKhs].filter(Boolean).length;
  const status = completedCount === 0 ? 'BELUM' : completedCount === 4 ? 'SUDAH' : 'PARSIAL';
  return { hasPraKrs, hasSebelumUts, hasSebelumUas, hasKhs, completedCount, status };
}

export function stageDone(s: StudentStageStatus, stage: PerwalianStageKey): boolean {
  switch (stage) {
    case 'PRA_KRS': return s.hasPraKrs;
    case 'SEBELUM_UTS': return s.hasSebelumUts;
    case 'SEBELUM_UAS': return s.hasSebelumUas;
    case 'KHS': return s.hasKhs;
  }
}
