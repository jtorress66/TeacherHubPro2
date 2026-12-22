export const studentTabs = ['profile', 'work', 'observations', 'notes'] as const;
export type StudentTab = (typeof studentTabs)[number];

/** The Student 360 section a link asks for; the learning profile by default. */
export const studentTabOf = (value: string | undefined): StudentTab =>
  studentTabs.find((tab) => tab === value) ?? 'profile';
