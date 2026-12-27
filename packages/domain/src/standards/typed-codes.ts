/** Where one code ends and the next begins, besides a space: which may also be inside a code. */
const separators = /[\r\n,;，；、]+/u;

/** The start of a whole code: a grade and a letter ("3.LS", "K.CC"), or a list's own name. */
const startsCode = /^(?:(?:\d{1,2}|K)\.\p{L}|CCSS\.|TEKS\.)/u;

/** A code cut before its numbers ("3.LS"), and the numbers it lost ("1.1a"). */
const endsInLetters = /^(?:\d{1,2}|K)\.\p{L}+$/u;
const onlyNumbers = /^\d+(?:\.\d+)*\p{L}?$/u;

/** What goes between two pieces of one code, or null when they are two codes. */
function joint(before: string, piece: string): '' | '.' | null {
  if (startsCode.test(piece) && /\.\p{L}+.*\d/u.test(before)) return null;
  if (/[.-]$/u.test(before) || /^[.-]/u.test(piece)) return '';
  if (/\d$/u.test(before) && /^\p{L}$/u.test(piece)) return '';
  return endsInLetters.test(before) && onlyNumbers.test(piece) ? '.' : null;
}

/**
 * The standards codes a teacher typed, pasted or picked, in order: between commas, semicolons,
 * lines or spaces. A space inside a code, as phones add after a period ("3.LS. 1.1"), is taken
 * out, so one code is never read as two.
 */
export function readTypedCodes(text: string): string[] {
  return text.split(separators).flatMap((part) => {
    const codes: string[] = [];
    for (const piece of part.split(/\s+/u).filter(Boolean)) {
      const before = codes.at(-1);
      const between = before === undefined ? null : joint(before, piece);
      if (before === undefined || between === null) codes.push(piece);
      else codes[codes.length - 1] = before + between + piece;
    }
    return codes.map((code) => code.replace(/\.+$/u, '')).filter(Boolean);
  });
}
