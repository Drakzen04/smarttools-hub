/**
 * Case transformations (Case Converter tool).
 * JavaScript's toUpperCase/toLowerCase are Unicode-aware; the specific
 * modes are implemented on top with careful handling of accents,
 * apostrophes and sentence boundaries.
 */

export type CaseMode =
  | 'uppercase'
  | 'lowercase'
  | 'title'
  | 'sentence'
  | 'capitalize'
  | 'inverse';

export function toUppercase(text: string): string {
  return text.toUpperCase();
}

export function toLowercase(text: string): string {
  return text.toLowerCase();
}

/** Title Case: capitalizes principal words, minor words stay lower. */
export function toTitleCase(text: string): string {
  const minorWords = new Set([
    'a', 'an', 'and', 'as', 'at', 'but', 'by', 'en', 'for', 'if', 'in',
    'is', 'it', 'its', 'nor', 'of', 'on', 'or', 'per', 'the', 'to', 'v',
    'via', 'vs', 'with', 'from', 'into', 'onto', 'over', 'than', 'that',
    'when', 'while', 'with',
    // French
    'à', 'au', 'avec', 'car', 'ce', 'de', 'des', 'du', 'en', 'et', 'la',
    'le', 'les', 'ma', 'mes', 'ne', 'nos', 'ou', 'par', 'pas', 'pour',
    'qu', 'que', 'qui', 'sa', 'ses', 'son', 'sur', 'te', 'tu', 'un', 'une',
    'vos', 'votre', 'avec', 'dans', 'sous', 'vers'
  ]);

  return text
    .split(/(\s+)/u)
    .map((token, index, arr) => {
      if (/^\s+$/u.test(token)) return token;
      // Strip leading punctuation to find the actual word.
      const m = token.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/us);
      if (!m || !m[2]) return token;
      const [, pre, word, post] = m;
      const lower = word.toLowerCase();
      const isFirst = arr.slice(0, index).every((t) => /^\s*$/u.test(t) || /^[^\p{L}\p{N}]+$/u.test(t));
      const isLast =
        index === arr.length - 1 ||
        arr.slice(index + 1).every((t) => /^\s*$/u.test(t) || /^[^\p{L}\p{N}]+$/u.test(t));
      if (!isFirst && !isLast && minorWords.has(lower)) {
        return pre + lower + post;
      }
      return pre + capitalizeWord(lower) + post;
    })
    .join('');
}

/** Sentence case: capitalizes the first letter of each sentence. */
export function toSentenceCase(text: string): string {
  return text
    .split(/([.!?…]+(?:["'»”’)]*\s+))/u)
    .map((part) => {
      if (/^[.!?…]/u.test(part)) return part; // separators stay as-is
      const m = part.match(/^(\s*)([\p{L}\p{N}])(.*)$/us);
      if (!m) return part;
      return m[1] + m[2].toUpperCase() + m[3].toLowerCase();
    })
    .join('');
}

/** Capitalize Each Word. */
export function toCapitalizeEachWord(text: string): string {
  return text
    .split(/(\s+)/u)
    .map((token) => {
      if (/^\s+$/u.test(token)) return token;
      const m = token.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/us);
      if (!m || !m[2]) return token;
      return m[1] + capitalizeWord(m[2].toLowerCase()) + m[3];
    })
    .join('');
}

/** iNVERSE cASE: swaps the case of every character. */
export function toInverseCase(text: string): string {
  return [...text]
    .map((ch) => {
      const up = ch.toUpperCase();
      return ch === up ? ch.toLowerCase() : up;
    })
    .join('');
}

function capitalizeWord(word: string): string {
  if (!word) return word;
  // Capitalize the first letter and any letter that follows an
  // apostrophe or hyphen (l'été → L'Été, rendez-vous → Rendez-Vous).
  const chars = [...word];
  let capitalizeNext = true;
  const out: string[] = [];
  for (const ch of chars) {
    if (capitalizeNext && /\p{L}/u.test(ch)) {
      out.push(ch.toUpperCase());
      capitalizeNext = false;
    } else {
      out.push(ch);
      if (/['’\-]/u.test(ch)) capitalizeNext = true;
    }
  }
  return out.join('');
}

/** Applies the requested transformation. */
export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case 'uppercase':
      return toUppercase(text);
    case 'lowercase':
      return toLowercase(text);
    case 'title':
      return toTitleCase(text);
    case 'sentence':
      return toSentenceCase(text);
    case 'capitalize':
      return toCapitalizeEachWord(text);
    case 'inverse':
      return toInverseCase(text);
  }
}
