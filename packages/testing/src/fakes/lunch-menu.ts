import {
  addDays,
  compareDates,
  type LocalDate,
  type LunchDay,
  type LunchMenuPdf,
  type SchoolId,
} from '@thp/domain';
import type { LunchMenuRepository } from '@thp/ports';

export class InMemoryLunchMenuRepository implements LunchMenuRepository {
  private days: LunchDay[] = [];
  private readonly pdfs = new Map<string, LunchMenuPdf>();

  saveWeek(schoolId: SchoolId, monday: LocalDate, days: readonly LunchDay[]): Promise<void> {
    const friday = addDays(monday, 4);
    this.days = [
      ...this.days.filter((d) => d.schoolId !== schoolId || d.date < monday || d.date > friday),
      ...days,
    ];
    return Promise.resolve();
  }

  listBetween(schoolId: SchoolId, from: LocalDate, to: LocalDate): Promise<readonly LunchDay[]> {
    return Promise.resolve(
      this.sorted().filter((d) => d.schoolId === schoolId && d.date >= from && d.date <= to),
    );
  }

  listBySchool(schoolId: SchoolId): Promise<readonly LunchDay[]> {
    return Promise.resolve(this.sorted().filter((d) => d.schoolId === schoolId));
  }

  findPdf(schoolId: SchoolId): Promise<LunchMenuPdf | null> {
    return Promise.resolve(this.pdfs.get(schoolId) ?? null);
  }

  savePdf(pdf: LunchMenuPdf): Promise<void> {
    this.pdfs.set(pdf.schoolId, pdf);
    return Promise.resolve();
  }

  removePdf(schoolId: SchoolId): Promise<void> {
    this.pdfs.delete(schoolId);
    return Promise.resolve();
  }

  private sorted(): LunchDay[] {
    return [...this.days].sort((a, b) => compareDates(a.date, b.date));
  }
}
