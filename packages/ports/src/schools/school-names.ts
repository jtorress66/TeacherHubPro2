import type { SchoolId } from '@thp/domain';

/** Whether a school name is free: no two schools may share one (sample schools aside). */
export interface SchoolNames {
  /**
   * Whether a school other than `except` already uses the name, compared the way
   * `schoolNameKey` compares names (capitals, accents and punctuation do not count).
   */
  isTaken(name: string, except: SchoolId): Promise<boolean>;
}
