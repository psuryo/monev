import { TahunAkademik } from '@/types/monev';

// Chronological sort key: "2025/2026" GASAL comes before "2025/2026" GENAP.
const periodKey = (ta: TahunAkademik) => `${ta.tahun_ajaran}-${ta.semester === 'GENAP' ? 2 : 1}`;

/**
 * The period the perwalian stages (Pra-KRS → Sebelum UTS → Sebelum UAS → KHS)
 * are counted in: the active one, or, when none is marked active, the latest.
 * Stages are never counted across periods, since each semester repeats them.
 */
export function pickDefaultTahunAkademik(list: TahunAkademik[]): TahunAkademik | null {
  if (list.length === 0) return null;
  const active = list.find(t => t.is_active);
  if (active) return active;
  return [...list].sort((a, b) => periodKey(b).localeCompare(periodKey(a)))[0];
}
