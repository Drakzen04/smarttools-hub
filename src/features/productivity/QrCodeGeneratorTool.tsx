'use client';

import {useEffect, useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {CopyButton} from '@/components/shared/CopyButton';
import {Alert} from '@/components/shared/Alert';
import {downloadBlob} from '@/lib/utils';
import {toolEvents} from '@/lib/analytics/analytics';
import {Download} from 'lucide-react';

const SIZES = [256, 512, 1024];
const LIGHT = '#0f172a';
const DARK = '#f8fafc';
const ACCENT = '#2563eb';

/** Tool 20 — QR Code Generator (text/URL, size, colors, PNG + SVG). */
export default function QrCodeGeneratorTool() {
  const t = useTranslations('qrCodeGenerator.ui');
  const tCommon = useTranslations('common');
  const [text, setText] = useState('');
  const [size, setSize] = useState(512);
  const [dark, setDark] = useState(ACCENT);
  const [light, setLight] = useState('#ffffff');
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tooLong = text.length > 2000;

  useEffect(() => {
    let cancelled = false;
    async function generate() {
      if (!text.trim() || tooLong) {
        setDataUrl(null);
        setSvg(null);
        return;
      }
      setBusy(true);
      try {
        const QRCode = (await import('qrcode')).default;
        const [png, svgString] = await Promise.all([
          QRCode.toDataURL(text, {
            width: size,
            margin: 2,
            color: {dark, light},
            errorCorrectionLevel: 'M'
          }),
          QRCode.toString(text, {
            type: 'svg',
            width: size,
            margin: 2,
            color: {dark, light},
            errorCorrectionLevel: 'M'
          })
        ]);
        if (cancelled) return;
        setDataUrl(png);
        setSvg(svgString);
        setError(null);
      } catch {
        if (!cancelled) setError(tCommon('processingError'));
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    const timer = setTimeout(generate, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, size, dark, light, tooLong, tCommon]);

  const isUrl = useMemo(() => /^https?:\/\/\S+$/i.test(text.trim()), [text]);

  async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
    const response = await fetch(dataUrl);
    return response.blob();
  }

  return (
    <div className="card p-4 sm:p-6">
      <label htmlFor="qr-input" className="label">{t('inputLabel')}</label>
      <input
        id="qr-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('inputPlaceholder')}
        className="field"
        autoComplete="off"
        maxLength={2100}
      />
      {tooLong && (
        <Alert kind="error" className="mt-3">{t('tooLong')}</Alert>
      )}
      {text.trim() && !isUrl && (
        <p className="mt-2 text-xs text-muted">{t('notUrlNote')}</p>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div>
          <p className="label">{t('sizeLabel')}</p>
          <div className="flex gap-1.5" role="group">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                aria-pressed={size === s}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  size === s
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-border-subtle bg-card text-muted hover:bg-surface-hover'
                }`}
              >
                {s}px
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="qr-dark" className="label">{t('colorLabel')}</label>
          <div className="flex items-center gap-3">
            <span className="flex cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-card px-3 py-1.5 text-sm">
              <input
                id="qr-dark"
                type="color"
                value={dark}
                onChange={(e) => setDark(e.target.value)}
                className="size-6 cursor-pointer border-0 bg-transparent p-0"
                aria-label={t('darkColor')}
              />
              {t('darkColor')}
            </span>
            <span className="flex cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-card px-3 py-1.5 text-sm">
              <input
                type="color"
                value={light}
                onChange={(e) => setLight(e.target.value)}
                className="size-6 cursor-pointer border-0 bg-transparent p-0"
                aria-label={t('lightColor')}
              />
              {t('lightColor')}
            </span>
          </div>
        </div>
        <div>
          <p className="label">{t('presetsLabel')}</p>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className="btn-secondary px-3 py-1.5 text-sm" onClick={() => {setDark(LIGHT); setLight('#ffffff');}}>Classique</button>
            <button type="button" className="btn-secondary px-3 py-1.5 text-sm" onClick={() => {setDark(DARK); setLight(LIGHT);}}>Inversé</button>
            <button type="button" className="btn-secondary px-3 py-1.5 text-sm" onClick={() => {setDark(ACCENT); setLight('#ffffff');}}>Bleu</button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center" aria-live="polite">
        {busy && <div className="grid size-52 place-items-center rounded-xl bg-surface-hover/50 text-sm text-muted">{tCommon('processing')}</div>}
        {!busy && dataUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- runtime-generated data:/blob: URL, not optimizable by next/image */}
            <img
              src={dataUrl}
              alt={t('qrAlt')}
              className="rounded-xl border border-border-subtle bg-white p-2 shadow-[var(--shadow-soft)]"
              style={{width: Math.min(size, 288)}}
            />
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={async () => {
                  const blob = await dataUrlToBlob(dataUrl);
                  downloadBlob(blob, 'qr-code.png');
                  toolEvents.download('qr-code-generator');
                }}
              >
                <Download aria-hidden className="size-4" />
                PNG
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={!svg}
                onClick={() => {
                  if (!svg) return;
                  downloadBlob(new Blob([svg], {type: 'image/svg+xml'}), 'qr-code.svg');
                  toolEvents.download('qr-code-generator');
                }}
              >
                <Download aria-hidden className="size-4" />
                SVG
              </button>
              <CopyButton getText={() => text} label={tCommon('copy')} />
            </div>
            <p className="mt-3 text-xs text-muted">{t('svgNote')}</p>
          </>
        )}
        {!busy && !dataUrl && !tooLong && (
          <div className="grid size-52 place-items-center rounded-xl border-2 border-dashed border-border-subtle text-sm text-muted">
            {t('emptyPreview')}
          </div>
        )}
      </div>

      {error && <Alert kind="error" className="mt-4">{error}</Alert>}
    </div>
  );
}
