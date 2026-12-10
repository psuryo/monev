import React from 'react';
import { StatusBadge } from '@/components/ui';
import { formStatusInfo, soalStatusInfo } from '@/lib/workflow-status';

/** Status of a Monev (051) or Review Soal (047) form. */
export function FormStatusBadge({ status, className }: { status?: string | null; className?: string }) {
  const { label, tone } = formStatusInfo(status);
  return <StatusBadge tone={tone} className={className}>{label}</StatusBadge>;
}

/** Status of an uploaded exam file. */
export function SoalStatusBadge({ status, className }: { status?: string | null; className?: string }) {
  const { label, tone } = soalStatusInfo(status);
  return <StatusBadge tone={tone} className={className}>{label}</StatusBadge>;
}
