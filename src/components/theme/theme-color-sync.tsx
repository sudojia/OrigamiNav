'use client';

import { useTheme } from 'next-themes';
import { useEffect } from 'react';

import { ADMIN_MODE_EVENT } from '@/components/admin/admin-mode';
import type { SkinId } from '@/types/nav';

/** Hex values mirror the skins' --background tokens. */
export function ThemeColorSync({ skin }: { skin: SkinId }) {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const update = () => {
      // The admin shell carries its own mode.
      const shell = document.querySelector<HTMLElement>('.admin-shell');
      const dark = shell
        ? shell.classList.contains('dark')
        : skin === 'geek' || resolvedTheme === 'dark';
      const meta = document.querySelector<HTMLMetaElement>(
        'meta[name="theme-color"]',
      );
      if (meta) {
        meta.content = dark ? (skin === 'geek' ? '#14171c' : '#0e1319') : '#f9fafc';
      }
    };

    update();
    window.addEventListener(ADMIN_MODE_EVENT, update);
    return () => window.removeEventListener(ADMIN_MODE_EVENT, update);
  }, [resolvedTheme, skin]);

  return null;
}
