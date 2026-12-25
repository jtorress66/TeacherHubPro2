/** The standard a code is a part of ("….3a" and "….3.a" of "….3"), or the code itself. */
export function wholeOf(code: string, codes: ReadonlySet<string>): string {
  const lettered = /^(.*\d)[a-z]$/u.exec(code)?.[1];
  let whole = lettered !== undefined && codes.has(lettered) ? lettered : code;
  for (let cut = code.lastIndexOf('.'); cut > 0; cut = code.lastIndexOf('.', cut - 1)) {
    const shorter = code.slice(0, cut);
    if (codes.has(shorter)) whole = shorter;
  }
  return whole;
}
