'use client';

import {useState} from 'react';

/** Minimal state container shared by the file-based tools. */
export function useFileState() {
  const [file, setFile] = useState<File | null>(null);
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [loading, setLoading] = useState(false);

  async function accept(f: File): Promise<ArrayBuffer> {
    setLoading(true);
    try {
      const buf = await f.arrayBuffer();
      setFile(f);
      setBuffer(buf);
      return buf;
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setFile(null);
    setBuffer(null);
  }

  return {file, buffer, loading, accept, reset};
}

/** Formats a progress ratio 0..1 for display. */
export function progressPercent(ratio: number): number {
  return Math.min(100, Math.round(ratio * 100));
}
