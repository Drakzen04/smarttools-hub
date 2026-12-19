'use client';

import {useCallback, useRef, useState, type DragEvent} from 'react';
import {useTranslations} from 'next-intl';
import {FileUp} from 'lucide-react';
import {cn} from '@/lib/utils';
import {validateFile, type FileKind, type ValidationResult} from '@/lib/validation/file';

/**
 * Accessible drag & drop zone with REAL validation: extension hint,
 * magic-byte check, size limit. Invalid files are rejected with a
 * translated message, valid ones are passed to the parent.
 */
export function DropZone({
  accept,
  family,
  onFile,
  allowMultiple = false,
  onFiles,
  className
}: {
  accept: string;
  family: 'pdf' | 'image';
  onFile?: (file: File, kind: FileKind) => void;
  onFiles?: (files: File[], kinds: FileKind[]) => void;
  allowMultiple?: boolean;
  className?: string;
}) {
  const t = useTranslations('common');
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<{key: string; params?: Record<string, string>} | null>(null);

  const handleError = useCallback((result: ValidationResult) => {
    if (!result.ok && result.error) {
      setError({key: result.error, params: result.errorParams});
    }
  }, []);

  const processFiles = useCallback(
    async (list: File[]) => {
      setError(null);
      if (list.length === 0) return;
      if (!allowMultiple) {
        const result = await validateFile(list[0], family);
        if (!result.ok) return handleError(result);
        onFile?.(list[0], result.kind!);
      } else {
        const valid: File[] = [];
        const kinds: FileKind[] = [];
        for (const file of list) {
          const result = await validateFile(file, family);
          if (!result.ok) return handleError(result);
          valid.push(file);
          kinds.push(result.kind!);
        }
        onFiles?.(valid, kinds);
      }
    },
    [allowMultiple, family, onFile, onFiles, handleError]
  );

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void processFiles(Array.from(e.dataTransfer.files));
  }

  return (
    <div className={className}>
      <div
        role="button"
        tabIndex={0}
        aria-label={t('chooseFile')}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors sm:p-10',
          dragging
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
            : 'border-border-subtle bg-card hover:border-primary-400 hover:bg-surface-hover/50'
        )}
      >
        <span className="grid size-12 place-items-center rounded-full bg-primary-100 text-primary-600 dark:bg-primary-900/40 dark:text-primary-400">
          <FileUp aria-hidden className="size-6" />
        </span>
        <span>
          <span className="block font-medium">{t('chooseFile')}</span>
          <span className="mt-1 block text-sm text-muted">{t('dragDropHint')}</span>
        </span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={allowMultiple}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          void processFiles(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
          {t(error.key as never, error.params as never)}
        </p>
      )}
    </div>
  );
}
