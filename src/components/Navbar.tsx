'use client';

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import {
  BookOpen,
  CalendarRange,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Upload,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { DbStatusBadge } from './DbStatusBadge';
import { buttonClasses, useConfirm } from '@/components/ui';
import { PeriodSwitcher } from './PeriodSwitcher';
import { cn } from '@/lib/cn';

// ---------------------------------------------------------------------------
// Navigation model: named by task, with the ISO form number only as a hint.
// ---------------------------------------------------------------------------

interface NavItem {
  href: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  isActive: (path: string) => boolean;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

const isMonevSubPage = (p: string) => p.startsWith('/monev/monitoring') || p.startsWith('/monev/daily-log');

function buildNav(roles: string[]): NavGroup[] {
  const isAdmin = roles.includes('ADMIN');
  const canViewDailyLog = roles.includes('MONEV') || isAdmin;

  const groups: NavGroup[] = [
    {
      items: [{ href: '/', label: 'Beranda', icon: LayoutDashboard, isActive: p => p === '/' }],
    },
    {
      label: 'Perwalian',
      items: [
        { href: '/perwalian', label: 'Mahasiswa bimbingan', icon: Users, isActive: p => p === '/perwalian' },
        {
          href: '/monev',
          label: 'Formulir perwalian',
          hint: 'Form 051',
          icon: FileText,
          isActive: p => p.startsWith('/monev') && !isMonevSubPage(p),
        },
        {
          href: '/monev/monitoring',
          label: 'Monitoring konsultasi',
          icon: GraduationCap,
          isActive: p => p.startsWith('/monev/monitoring') || p.startsWith('/perwalian/monitoring'),
        },
      ],
    },
    {
      label: 'Soal ujian',
      items: [
        { href: '/soal-ujian', label: 'Unggah & tugaskan soal', icon: Upload, isActive: p => p.startsWith('/soal-ujian') },
        { href: '/review-soal', label: 'Review soal & BAP', hint: 'Form 047', icon: ClipboardCheck, isActive: p => p.startsWith('/review-soal') },
        { href: '/mata-kuliah', label: 'Mata kuliah', icon: BookOpen, isActive: p => p.startsWith('/mata-kuliah') },
      ],
    },
  ];

  if (canViewDailyLog) {
    groups.push({
      label: 'Tim Monev',
      items: [{ href: '/monev/daily-log', label: 'Log harian', icon: ClipboardList, isActive: p => p.startsWith('/monev/daily-log') }],
    });
  }
  if (isAdmin) {
    groups.push({
      label: 'Admin',
      items: [
        { href: '/admin/users', label: 'Pengguna & hak akses', icon: ShieldCheck, isActive: p => p.startsWith('/admin/users') },
        { href: '/admin/tahun-akademik', label: 'Periode akademik', icon: CalendarRange, isActive: p => p.startsWith('/admin/tahun-akademik') },
      ],
    });
  }
  return groups;
}

// ---------------------------------------------------------------------------
// Collapsed state, remembered per browser.
// ---------------------------------------------------------------------------

const COLLAPSE_KEY = 'simonev.sidebarCollapsed';
const COLLAPSE_EVENT = 'simonev-sidebar';

function subscribeCollapse(cb: () => void) {
  window.addEventListener(COLLAPSE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(COLLAPSE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

function setCollapsed(value: boolean) {
  try {
    window.localStorage.setItem(COLLAPSE_KEY, value ? '1' : '0');
  } catch {
    // ignore: falls back to expanded on next load
  }
  window.dispatchEvent(new Event(COLLAPSE_EVENT));
}

// ---------------------------------------------------------------------------

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="SIMONEV FT UKWMS, ke beranda">
      <Image src="/LogoWM.png" alt="" width={32} height={32} className="h-8 w-8 shrink-0 object-contain" priority />
      {!compact && (
        <span className="min-w-0">
          <span className="block text-sm font-bold leading-tight tracking-tight text-slate-900 dark:text-white">SIMONEV</span>
          <span className="block truncate text-xs leading-tight text-slate-500 dark:text-slate-400">FT UKWMS</span>
        </span>
      )}
    </Link>
  );
}

function NavLinks({ groups, pathname, collapsed = false }: { groups: NavGroup[]; pathname: string; collapsed?: boolean }) {
  return (
    <div className="space-y-5">
      {groups.map((group, gi) => (
        <div key={group.label ?? gi}>
          {group.label &&
            (collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-slate-200 dark:bg-slate-800" aria-hidden />
            ) : (
              <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
            ))}
          <ul className="space-y-0.5">
            {group.items.map(item => {
              const active = item.isActive(pathname);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors',
                      collapsed && 'justify-center px-0',
                      active
                        ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
                    )}
                  >
                    <Icon
                      className={cn('h-5 w-5 shrink-0', active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300')}
                      aria-hidden
                    />
                    {collapsed ? (
                      <span className="sr-only">{item.label}</span>
                    ) : (
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{item.label}</span>
                        {item.hint && (
                          <span className="block text-xs font-normal text-slate-400 dark:text-slate-500">{item.hint}</span>
                        )}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function RoleBadges({ roles }: { roles: string[] }) {
  const shown = (['ADMIN', 'MONEV', 'KAPRODI'] as const).filter(r => roles.includes(r));
  if (shown.length === 0) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {shown.map(r => (
        <span
          key={r}
          className={cn(
            'rounded px-1.5 py-0.5 text-xs font-semibold',
            r === 'ADMIN'
              ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
          )}
        >
          {r === 'MONEV' ? 'Tim Monev' : r === 'KAPRODI' ? 'Kaprodi' : 'Admin'}
        </span>
      ))}
    </span>
  );
}

export function Navbar({ isDbConnected }: { isDbConnected?: boolean }) {
  const confirm = useConfirm();
  const pathname = usePathname() || '/';
  const { data: session, status } = useSession();
  const collapsed = useSyncExternalStore(subscribeCollapse, readCollapsed, () => false);
  const [menuOpen, setMenuOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Close the mobile menu on navigation (adjusting state during render, not in an effect).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMenuOpen(false);
  }

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    sheetRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen, closeMenu]);

  const handleSignOut = async () => {
    const ok = await confirm({
      title: 'Keluar dari sistem?',
      description: 'Anda perlu masuk kembali untuk mengakses SIMONEV.',
      confirmLabel: 'Keluar',
    });
    if (ok) signOut({ callbackUrl: '/auth/signin' });
  };

  const authed = status === 'authenticated' && Boolean(session?.user);
  const userName = session?.user?.name || session?.user?.nama || 'Dosen Wali';
  const userSub = session?.user?.nik ? `NIK ${session.user.nik}` : session?.user?.prodi_nama || '';
  const userRole = session?.user?.role;
  const roles = (session?.user?.roles?.length ? session.user.roles : userRole ? [userRole] : ['DOSEN']).map(r => String(r).toUpperCase());
  const groups = buildNav(roles);

  const tabActive = {
    home: pathname === '/',
    perwalian: pathname.startsWith('/perwalian') || (pathname.startsWith('/monev') && !pathname.startsWith('/monev/daily-log')),
    soal: pathname.startsWith('/soal-ujian') || pathname.startsWith('/review-soal') || pathname.startsWith('/mata-kuliah'),
  };
  const menuActive = !tabActive.home && !tabActive.perwalian && !tabActive.soal;

  return (
    <>
      {/* ---------------- Desktop sidebar ---------------- */}
      {authed && (
        <aside
          id="app-sidebar"
          data-collapsed={collapsed ? 'true' : 'false'}
          aria-label="Navigasi utama"
          className={cn(
            'no-print fixed inset-y-0 left-0 z-50 hidden flex-col border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex dark:border-slate-800 dark:bg-slate-950',
            collapsed ? 'w-18' : 'w-64',
          )}
        >
          <div className={cn('flex h-16 shrink-0 items-center border-b border-slate-200 dark:border-slate-800', collapsed ? 'justify-center px-2' : 'px-4')}>
            <Brand compact={collapsed} />
          </div>

          <nav className={cn('flex-1 overflow-y-auto py-4', collapsed ? 'px-2' : 'px-3')}>
            <NavLinks groups={groups} pathname={pathname} collapsed={collapsed} />
          </nav>

          <div className={cn('shrink-0 border-t border-slate-200 p-3 dark:border-slate-800', collapsed && 'px-2')}>
            {!collapsed && (
              <div className="mb-2 px-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{userName}</p>
                {userSub && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{userSub}</p>}
                <RoleBadges roles={roles} />
              </div>
            )}
            <div className={cn('flex gap-1', collapsed ? 'flex-col items-center' : 'items-center')}>
              <button
                type="button"
                onClick={handleSignOut}
                title="Keluar"
                className={cn(
                  'flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-300 cursor-pointer',
                  collapsed ? 'justify-center px-2' : 'flex-1',
                )}
              >
                <LogOut className="h-4 w-4" aria-hidden />
                {collapsed ? <span className="sr-only">Keluar</span> : 'Keluar'}
              </button>
              <button
                type="button"
                onClick={() => setCollapsed(!collapsed)}
                aria-label={collapsed ? 'Perluas menu' : 'Ciutkan menu'}
                title={collapsed ? 'Perluas menu' : 'Ciutkan menu'}
                className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                {collapsed ? <ChevronsRight className="h-4 w-4" aria-hidden /> : <ChevronsLeft className="h-4 w-4" aria-hidden />}
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* ---------------- Top bar ---------------- */}
      <header className="no-print sticky top-0 z-50 border-b border-slate-200/90 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="app-container mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand lives in the sidebar on desktop */}
          <div className={cn('min-w-0', authed && 'lg:hidden')}>
            <Brand />
          </div>
          {authed && <div className="hidden lg:block" />}

          <div className="flex items-center gap-2 sm:gap-3">
            {authed && <PeriodSwitcher />}
            <div className="hidden sm:block">
              <DbStatusBadge isConnected={isDbConnected} />
            </div>
            {status === 'unauthenticated' && (
              <Link href="/auth/signin" className={buttonClasses({ size: 'sm' })}>
                <LogIn className="h-4 w-4" aria-hidden /> Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ---------------- Mobile bottom tab bar ---------------- */}
      {authed && (
        <nav
          id="app-tabbar"
          aria-label="Navigasi utama"
          className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)] lg:hidden dark:border-slate-800 dark:bg-slate-950/95"
        >
          <ul className="grid h-16 grid-cols-4">
            {[
              { key: 'home', href: '/', label: 'Beranda', icon: LayoutDashboard, active: tabActive.home },
              { key: 'perwalian', href: '/perwalian', label: 'Perwalian', icon: Users, active: tabActive.perwalian },
              { key: 'soal', href: '/soal-ujian', label: 'Soal', icon: ClipboardCheck, active: tabActive.soal },
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <li key={tab.key}>
                  <Link
                    href={tab.href}
                    aria-current={tab.active ? 'page' : undefined}
                    className={cn(
                      'flex h-full flex-col items-center justify-center gap-1 text-xs font-medium',
                      tab.active ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                    {tab.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-expanded={menuOpen}
                aria-controls="app-menu-sheet"
                className={cn(
                  'flex h-full w-full flex-col items-center justify-center gap-1 text-xs font-medium cursor-pointer',
                  menuActive ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400',
                )}
              >
                <Menu className="h-5 w-5" aria-hidden />
                Menu
              </button>
            </li>
          </ul>
        </nav>
      )}

      {/* ---------------- Mobile menu sheet ---------------- */}
      {authed && menuOpen && (
        <div className="no-print fixed inset-0 z-[60] lg:hidden">
          <div className="ui-fade-in absolute inset-0 bg-slate-900/50" onClick={closeMenu} aria-hidden />
          <div
            id="app-menu-sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="ui-toast-in absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl dark:bg-slate-950"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{userName}</p>
                {userSub && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{userSub}</p>}
                <RoleBadges roles={roles} />
              </div>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Tutup menu"
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <NavLinks groups={groups} pathname={pathname} />

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <DbStatusBadge isConnected={isDbConnected} />
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden /> Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
