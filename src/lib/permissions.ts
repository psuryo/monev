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
