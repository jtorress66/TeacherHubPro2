/** The smallest text a page shrinks to: about the size of the plan's own daily table. */
const smallest = 0.7;
const step = 0.025;

/**
 * How much smaller a page's text must be to fit the sheet: 1 when it already fits, and null when
 * even the smallest readable text does not, so the page has to go on to the next sheet.
 */
export function sheetScale(heightAt: (scale: number) => number, room: number): number | null {
  const steps = Math.round((1 - smallest) / step);
  for (let i = 0; i <= steps; i += 1) {
    const scale = 1 - i * step;
    if (heightAt(scale) <= room) return scale;
  }
  return null;
}
