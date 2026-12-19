'use client';

import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {Check, Copy} from 'lucide-react';
import {copyToClipboard} from '@/lib/utils';
import {cn} from '@/lib/utils';

/**
 * Copy button with real feedback: shows "Copied" only when the clipboard
 * write actually succeeded.
 */
export function CopyButton({
  getText,
  label,
  className,
  disabled
}: {
  getText: () => string;
  label?: string;
  className?: string;
  disabled?: boolean;
}) {
  const t = useTranslations('common');
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function onCopy() {
    const ok = await copyToClipboard(getText());
    if (ok) {
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      disabled={disabled}
      aria-label={label ?? t('copyLabel')}
      className={cn('btn-secondary', className)}
    >
      {copied ? (
        <>
          <Check aria-hidden className="size-4 text-emerald-500" />
          {t('copied')}
        </>
      ) : (
        <>
          <Copy aria-hidden className="size-4" />
          {label ?? t('copy')}
        </>
      )}
    </button>
  );
}
