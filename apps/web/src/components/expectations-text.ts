/**
 * The Expectations box after the chosen codes change: what each newly chosen code says joins it,
 * one per line in the codes' order, and the text of a code no longer chosen leaves it. Everything
 * the teacher wrote or changed stays, and a text they deleted does not come back.
 */
export function withCodeTexts(
  box: string,
  before: readonly string[],
  now: readonly string[],
): string {
  const dropped = new Set(before.filter((text) => !now.includes(text)));
  const lines = (box.trim() === '' ? [] : box.split(/\r?\n/u)).filter(
    (line) => !dropped.has(line.trim()),
  );
  const placeOf = (text: string) => lines.findIndex((line) => line.trim() === text);
  now.forEach((text, i) => {
    if (before.includes(text) || placeOf(text) >= 0) return;
    const after = Math.max(-1, ...now.slice(0, i).map(placeOf));
    const next = now
      .slice(i + 1)
      .map(placeOf)
      .find((place) => place >= 0);
    lines.splice(after >= 0 ? after + 1 : (next ?? lines.length), 0, text);
  });
  return lines.join('\n').trim();
}
