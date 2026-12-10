'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useConfirm } from '@/components/ui';

/**
 * Warns before leaving a form with unsaved changes: on reload/close (browser
 * prompt) and on in-app link clicks (our own dialog). Programmatic navigation
 * should go through `navigate()`.
 */
export function useUnsavedChangesGuard(dirty: boolean) {
  const router = useRouter();
  const confirm = useConfirm();
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const confirmLeave = useCallback(async () => {
    if (!dirtyRef.current) return true;
    return confirm({
      title: 'Tinggalkan formulir?',
      description:
        'Perubahan belum disimpan ke server. Salinan draf tetap tersimpan di perangkat ini dan dapat dipulihkan saat Anda membuka formulir ini lagi.',
      confirmLabel: 'Tinggalkan',
      cancelLabel: 'Tetap di sini',
      destructive: true,
    });
  }, [confirm]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    // Capture phase on document runs before React's own handlers, so Next's
    // <Link> never starts the navigation when we cancel it here.
    const onClick = (e: MouseEvent) => {
      if (!dirtyRef.current || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopPropagation();
      confirmLeave().then(ok => {
        if (ok) {
          dirtyRef.current = false;
          router.push(url.pathname + url.search + url.hash);
        }
      });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [confirmLeave, router]);

  const navigate = useCallback(
    async (href: string) => {
      if (await confirmLeave()) {
        dirtyRef.current = false;
        router.push(href);
      }
    },
    [confirmLeave, router],
  );

  return { navigate, confirmLeave };
}
