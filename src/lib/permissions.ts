/**
 * RBAC Helper utilities for checking user roles and permissions
 */

/** Anything carrying role info, e.g. `session.user` or a Dosen record. */
export type RoleUser =
  | { role?: string | null; roles?: readonly unknown[] | null }
  | null
  | undefined;

export function getUserRoles(user: RoleUser): string[] {
  if (!user) return [];
  if (Array.isArray(user.roles) && user.roles.length > 0) {
    return user.roles.map((r: unknown) => String(r).toUpperCase());
  }
  if (user.role) {
    return [String(user.role).toUpperCase()];
  }
  return ['DOSEN'];
}

export function hasRole(user: RoleUser, role: string): boolean {
  const roles = getUserRoles(user);
  return roles.includes(role.toUpperCase());
}

export function isAdmin(user: RoleUser): boolean {
  return hasRole(user, 'ADMIN');
}

export function isMonev(user: RoleUser): boolean {
  return hasRole(user, 'MONEV') || isAdmin(user);
}

/** Resolve the dosen id of a session user (falls back to the user id). */
export function getSessionDosenId(
  user: { id?: string | null; dosen_id?: string | null } | null | undefined
): string | null {
  if (!user) return null;
  return user.dosen_id || user.id || null;
}

/**
 * Soal ujian access: MONEV/ADMIN can access any exam; other users only
 * exams they uploaded or are assigned to review.
 */
export function canAccessSoalUjian(
  user: (RoleUser & { id?: string | null; dosen_id?: string | null }) | null | undefined,
  soal: { uploaded_by_dosen_id?: string | null; reviewer_dosen_id?: string | null }
): boolean {
  if (!user) return false;
  if (isMonev(user)) return true;
  const dosenId = getSessionDosenId(user);
  if (!dosenId) return false;
  return soal.uploaded_by_dosen_id === dosenId || soal.reviewer_dosen_id === dosenId;
}

export function isKaprodi(user: RoleUser): boolean {
  return hasRole(user, 'KAPRODI') || isAdmin(user);
}

export function isDosen(user: RoleUser): boolean {
  return (
    hasRole(user, 'DOSEN') ||
    hasRole(user, 'KAPRODI') ||
    hasRole(user, 'MONEV') ||
    isAdmin(user)
  );
}

/** Course (mata kuliah) create/edit/delete is limited to KAPRODI and ADMIN. */
export function canManageMataKuliah(user: RoleUser): boolean {
  return isKaprodi(user);
}
