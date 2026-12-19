'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/routing';
import {siteConfig} from '@/config/site';
import {toolCategories, categorySlugs} from '@/config/tools';
import {ToolSearch} from '@/components/navigation/ToolSearch';
import {ThemeToggle} from './ThemeToggle';
import {LanguageSwitcher} from './LanguageSwitcher';
import {Menu, X, Wrench} from 'lucide-react';
import {cn} from '@/lib/utils';

/**
 * Main navigation (cahier des charges §6): Home, All Tools and the five
 * categories, plus search, theme switcher and language switcher. The
 * mobile menu is a proper accessible disclosure.
 */
export function Header() {
  const tNav = useTranslations('nav');
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    {href: '/' as const, label: tNav('home')},
    {href: '/tools' as const, label: tNav('allTools')},
    ...toolCategories.map((category) => ({
      href: `/tools/${categorySlugs[category].en}` as never,
      label: tNav(category === 'text' ? 'textTools' : category === 'pdf' ? 'pdfTools' : category === 'images' ? 'imageTools' : category === 'study' ? 'studyTools' : 'productivity')
    }))
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-lg px-1 py-1 text-lg font-bold tracking-tight"
        >
          <span className="grid size-8 place-items-center rounded-lg bg-primary-600 text-white">
            <Wrench aria-hidden className="size-4.5" />
          </span>
          <span className="hidden sm:inline">{siteConfig.name}</span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label={tNav('home')} className="hidden lg:block">
          <ul className="flex items-center gap-0.5">
            {links.map((link) => (
              <li key={link.href as string}>
                <Link
                  href={link.href}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Search */}
        <div className="ms-auto hidden w-56 md:block xl:w-72">
          <ToolSearch />
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 ps-1">
          <LanguageSwitcher />
          <ThemeToggle />
          <button
            className="btn-ghost grid size-9 place-items-center p-0 lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? tNav('closeMenu') : tNav('openMenu')}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        hidden={!menuOpen}
        className="border-t border-border-subtle bg-background lg:hidden"
      >
        <div className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:px-6">
          <ToolSearch onNavigate={() => setMenuOpen(false)} />
          <nav aria-label={tNav('allTools')}>
            <ul className="grid grid-cols-2 gap-1">
              {links.map((link) => (
                <li key={link.href as string}>
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      'block rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-hover'
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
