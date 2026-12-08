/** How many tries an action allows in a window before it answers "too many tries". */
export interface RateRule {
  readonly limit: number;
  readonly windowMs: number;
}

const minute = 60_000;
const hour = 60 * minute;

export const rateRules = {
  /** Password guessing against one account. */
  logInEmail: { limit: 5, windowMs: 15 * minute },
  /** Many accounts tried from one address; teachers of one school share a network. */
  logInAddress: { limit: 50, windowMs: 15 * minute },
  signUp: { limit: 20, windowMs: hour },
  passwordReset: { limit: 5, windowMs: hour },
  /** "Confirm your email" resends, per account. */
  confirmEmailResend: { limit: 5, windowMs: 24 * hour },
  contact: { limit: 5, windowMs: hour },
  linkSubmit: { limit: 30, windowMs: hour },
  /** A whole class joins from one school network, so this is generous. */
  liveJoin: { limit: 300, windowMs: 15 * minute },
  /** Sample schools started across the whole site each day: each can spend a few AI tries. */
  sampleSchool: { limit: 40, windowMs: 24 * hour },
  /** Sample schools started from one address each day. */
  sampleSchoolAddress: { limit: 3, windowMs: 24 * hour },
  /** Files one family link may send back each day. */
  familyUpload: { limit: 20, windowMs: 24 * hour },
  /** Messages one family link may send each day. */
  familyMessage: { limit: 30, windowMs: 24 * hour },
  /** Consent answers one family link may give each day (they may change their mind). */
  familyConsent: { limit: 30, windowMs: 24 * hour },
  /** Applications sent from one address each day. */
  admissionAddress: { limit: 5, windowMs: 24 * hour },
  /** Applications one school takes each day, against floods. */
  admissionSchool: { limit: 100, windowMs: 24 * hour },
} as const satisfies Record<string, RateRule>;

export type RateRuleName = keyof typeof rateRules;
