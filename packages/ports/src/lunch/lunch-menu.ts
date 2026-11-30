import type { LocalDate, LunchDay, LunchMenuPdf, SchoolId } from '@thp/domain';

/** A school's lunch menu: its days, and the one menu PDF it may have uploaded. */
export interface LunchMenuRepository {
  /** Replaces Monday to Friday of the week starting `monday` with these days, all or none. */
  saveWeek(schoolId: SchoolId, monday: LocalDate, days: readonly LunchDay[]): Promise<void>;
  /** The days from `from` to `to` (both included), in date order. */
  listBetween(schoolId: SchoolId, from: LocalDate, to: LocalDate): Promise<readonly LunchDay[]>;
  /** Every day the school has saved, in date order. */
  listBySchool(schoolId: SchoolId): Promise<readonly LunchDay[]>;
  findPdf(schoolId: SchoolId): Promise<LunchMenuPdf | null>;
  /** Adds the school's PDF or replaces the one it had. */
  savePdf(pdf: LunchMenuPdf): Promise<void>;
  removePdf(schoolId: SchoolId): Promise<void>;
}
