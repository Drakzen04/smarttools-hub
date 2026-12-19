'use client';

import {ThemeProvider as NextThemesProvider} from 'next-themes';
import type {ReactNode} from 'react';

/** Light / Dark / System themes, memorized locally (cahier des charges §6). */
export function ThemeProvider({children}: {children: ReactNode}) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="sth-theme"
    >
      {children}
    </NextThemesProvider>
  );
}
