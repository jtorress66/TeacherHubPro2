import type { ColumnType, Generated } from 'kysely';

/** jsonb: read back already parsed; written as JSON text. */
export type Json = ColumnType<unknown, string, string>;
/** jsonb with a default: may be left out when inserting. */
type JsonWithDefault = ColumnType<unknown, string | undefined, string>;

/** `date` columns are read as YYYY-MM-DD strings (see database.ts). */
type DateText = string;

type CreatedAt = Generated<Date>;

export interface SchoolsTable {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo_key: string | null;
  plan_format: string;
  standards_list: string;
  ai_enabled: boolean;
  student_flags_enabled: boolean;
  student_links_need_consent: boolean;
  ai_use_rule: string;
  /** Whether the school sees the 2.0 screens first (a pilot school). */
  preview_enabled: boolean;
  spoken_answers_enabled: boolean;
  /** The name as names are compared (see `schoolNameKey`). */
  name_key: string;
  created_at: CreatedAt;
}

export interface UsersTable {
  id: string;
  school_id: string;
  email: string;
  name: string;
  role: string;
  language: string;
  picture: string | null;
  onboarding_status: string;
  email_confirmed_at: Date | null;
  suspended_at: Date | null;
  created_at: CreatedAt;
}

export interface ClassesTable {
  id: string;
  school_id: string;
  teacher_id: string;
  name: string;
  subject: string | null;
  grade: string | null;
  section: string | null;
  school_year: string | null;
  semester_id: string | null;
  /** Null when the class has no schedule; otherwise the schedule's days. */
  schedule_days: Json | null;
  period: number | null;
  start_time: string | null;
  end_time: string | null;
  archived_at: Date | null;
  sample: boolean;
  created_at: CreatedAt;
}

export interface StudentsTable {
  id: string;
  school_id: string;
  class_id: string;
  first_name: string;
  last_name: string;
  student_number: string | null;
  parent_email: string | null;
  accommodations: string | null;
  family_language: string | null;
  created_at: CreatedAt;
}

export interface SemestersTable {
  id: string;
  school_id: string;
  name: string;
  start_date: DateText;
  end_date: DateText;
  school_year: string | null;
  is_active: boolean;
  created_at: CreatedAt;
}

export interface LessonPlansTable {
  id: string;
  school_id: string;
  teacher_id: string;
  kind: string;
  title: string | null;
  class_id: string | null;
  folder_id: string | null;
  body: Json;
  language: string | null;
  created_at: CreatedAt;
}

export interface PlanFoldersTable {
  id: string;
  school_id: string;
  teacher_id: string;
  name: string;
  color: string;
  created_at: CreatedAt;
}

export interface PlanTemplatesTable {
  id: string;
  school_id: string;
  teacher_id: string;
  name: string;
  kind: string;
  title: string | null;
  body: Json;
  created_at: CreatedAt;
}

/** created_at is set from the domain, so it is written like any other column. */
export interface AiGenerationsTable {
  id: string;
  school_id: string;
  teacher_id: string;
  type: string;
  subject: string;
  grade: string;
  topic: string;
  language: string;
  content: string;
  created_at: Date;
}

export interface PresentationsTable {
  id: string;
  school_id: string;
  teacher_id: string;
  name: string;
  topic: string | null;
  subject: string | null;
  grade: string | null;
  theme: string;
  slides: Json;
  standards: Json;
  language: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface PresentationClassesTable {
  presentation_id: string;
  class_id: string;
  school_id: string;
}

export interface SubPacketsTable {
  class_id: string;
  school_id: string;
  main_office_ext: string | null;
  nurse_ext: string | null;
  daily_routines: string | null;
  emergency_procedures: string | null;
  additional_notes: string | null;
  include_accommodations: boolean;
  updated_at: Generated<Date>;
}

export interface JobsTable {
  id: string;
  school_id: string;
  owner_id: string;
  kind: string;
  payload: Json;
  status: Generated<string>;
  result: ColumnType<unknown, string | null, string | null>;
  error: string | null;
  attempts: Generated<number>;
  created_at: Generated<Date>;
  started_at: Date | null;
  finished_at: Date | null;
  progress_from: number | null;
  progress_to: number | null;
  progress_total: number | null;
}

export interface GradeCategoriesTable {
  id: string;
  school_id: string;
  class_id: string;
  name: string;
  weight_percent: number;
  created_at: CreatedAt;
}

export interface AssignmentsTable {
  id: string;
  school_id: string;
  class_id: string;
  category_id: string;
  title: string;
  points: number;
  due_date: DateText | null;
  instructions: string | null;
  questions: Json;
  standards: JsonWithDefault;
  created_at: CreatedAt;
}

export interface GradesTable {
  id: string;
  school_id: string;
  student_id: string;
  assignment_id: string;
  status: string;
  score: number | null;
  source: string;
  graded_by: string;
  comment: string | null;
  created_at: CreatedAt;
}

export interface ReportCardCommentsTable {
  id: string;
  school_id: string;
  class_id: string;
  student_id: string;
  text: string;
  written_by: string;
  created_at: CreatedAt;
}

export interface StoredFilesTable {
  key: string;
  content_type: string;
  bytes: Uint8Array;
  created_at: CreatedAt;
}

export interface SubmissionsTable {
  id: string;
  school_id: string;
  assignment_id: string;
  student_id: string;
  answers: Json;
  submitted_at: Date;
  max_points: number;
  status: string;
  ai_draft: Json | null;
  ai_failure: string | null;
  final_score: number | null;
  confirmed_by: string | null;
  late: boolean;
  question_scores: Json;
  created_at: CreatedAt;
}

export interface AssignmentAttachmentsTable {
  id: string;
  school_id: string;
  assignment_id: string;
  name: string;
  content_type: string;
  size: number;
  key: string;
  created_at: CreatedAt;
}

export interface PortalLinksTable {
  id: string;
  school_id: string;
  class_id: string;
  student_id: string;
  token_hash: string;
  sent_to: string | null;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: CreatedAt;
}

export interface TrialRemindersTable {
  subscription_id: string;
  school_id: string;
  kind: string;
  sent_at: Date;
}

export interface SentMailTable {
  id: string;
  to_address: string;
  subject: string;
  html: string;
  text_body: string;
  sent_at: Date;
}

export interface StudentLinksTable {
  id: string;
  school_id: string;
  class_id: string;
  student_id: string;
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: CreatedAt;
}

export interface ClassroomConnectionsTable {
  teacher_id: string;
  school_id: string;
  encrypted_refresh_token: string;
  connected_at: Date;
}

/** One calendar subscription link per teacher; only the hash of its secret. */
export interface CalendarFeedsTable {
  teacher_id: string;
  school_id: string;
  token_hash: string;
  created_at: Date;
}

/** A school's course system registered for LTI 1.3 launches. */
export interface LtiPlatformsTable {
  id: string;
  school_id: string;
  name: string;
  issuer: string;
  client_id: string;
  deployment_ids: string[];
  auth_login_url: string;
  auth_token_url: string;
  jwks_url: string;
  created_at: Date;
}

/** Launch nonces already used, until they expire. */
export interface LtiNoncesTable {
  nonce: string;
  expires_at: Date;
}

/** Which account a course system user linked. */
export interface LtiUserLinksTable {
  platform_id: string;
  subject: string;
  user_id: string;
  created_at: Date;
}

/** A course a teacher opened TeacherHubPro from. */
export interface LtiCoursesTable {
  platform_id: string;
  context_id: string;
  teacher_id: string;
  school_id: string;
  title: string;
  memberships_url: string | null;
  lineitems_url: string | null;
  grade_scopes: ColumnType<string[], string[] | undefined, string[]>;
  last_launched_at: Date;
}

/** Where a teacher placed an assignment or game in a course (deep linking). */
export interface LtiPlacementsTable {
  platform_id: string;
  context_id: string;
  kind: 'assignment' | 'game';
  item_id: string;
  school_id: string;
  teacher_id: string;
  placed_at: Date;
}

/** Which roster student a course system learner is (an id only, never an email). */
export interface LtiStudentLinksTable {
  platform_id: string;
  student_id: string;
  subject: string;
}

/** TeacherHubPro's own signing keys: the private half encrypted, the public half as a JWK. */
export interface ToolKeysTable {
  kid: string;
  private_key_encrypted: string;
  public_jwk: Json;
  created_at: Date;
}

export interface CanvaConnectionsTable {
  teacher_id: string;
  school_id: string;
  encrypted_refresh_token: string;
  connected_at: Date;
}

export interface MicrosoftConnectionsTable {
  teacher_id: string;
  school_id: string;
  encrypted_refresh_token: string;
  /** Whether the connection also allows Teams (school accounts only). */
  teams: Generated<boolean>;
  connected_at: Date;
}

export interface FormsExportsTable {
  assignment_id: string;
  school_id: string;
  form_id: string;
  edit_url: string;
  responder_url: string;
  made_at: Date;
}

export interface StudentNotesTable {
  id: string;
  school_id: string;
  student_id: string;
  author_id: string;
  text: string;
  written_at: Date;
}

export interface StudentInsightsTable {
  school_id: string;
  student_id: string;
  teacher_id: string;
  bullets: Json;
  generated_at: Date;
}

export interface RubricsTable {
  id: string;
  school_id: string;
  teacher_id: string;
  title: string;
  subject: string | null;
  grade: string | null;
  levels: Json;
  criteria: Json;
  language: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ReferralCodesTable {
  code: string;
  user_id: string;
  school_id: string;
}

export interface ReferralsTable {
  id: string;
  referrer_id: string;
  referrer_school_id: string;
  invited_school_id: string;
  joined_at: Date;
  status: string;
  decided_at: Date | null;
}

export interface SchoolStandardsTable {
  school_id: string;
  name: string;
  standards: Json;
  confirmed_by: string;
  confirmed_at: Date;
}

export interface CurriculumGuidesTable {
  id: string;
  school_id: string;
  subject: string;
  grade: string;
  title: string;
  source_name: string | null;
  status: string;
  failure: string | null;
  job_id: string | null;
  text: string;
  total_characters: number;
  updated_by: string;
  updated_at: Date;
}

export interface UsedTicketsTable {
  ticket_id: string;
  expires_at: Date;
}

export interface RateLimitsTable {
  key: string;
  window_start: Date;
  count: number;
}

export interface AuditEventsTable {
  id: string;
  school_id: string;
  actor_id: string;
  action: string;
  target_id: string | null;
  at: Date;
  review: string | null;
  count: number | null;
  class_id: string | null;
}

export interface LeadsTable {
  id: string;
  name: string;
  email: string;
  organization: string | null;
  role: string;
  phone: string | null;
  interest: string;
  source: string;
  message: string | null;
  locale: string;
  page: string | null;
  score: string;
  status: string;
  received_at: Date;
  arrival_channel: string | null;
  arrival_site: string | null;
  arrival_campaign: string | null;
  arrival_landing: string | null;
}

export interface ChatSessionsTable {
  id: string;
  token_hash: string;
  visitor_hash: string;
  role: string;
  interest: string;
  locale: string;
  page: string | null;
  turns: number;
  started_at: Date;
}

export interface ChatTurnsTable {
  id: string;
  session_id: string;
  message: string;
  reply: string | null;
  status: string;
  claimed: Generated<boolean>;
  sent_at: Date;
}

export interface PasswordTokensTable {
  id: string;
  user_id: string;
  school_id: string;
  token_hash: string;
  purpose: string;
  issued_at: Date;
  expires_at: Date;
  used_at: Date | null;
}

export interface EmailConfirmationsTable {
  token_hash: string;
  user_id: string;
  expires_at: Date;
  used_at: Date | null;
  created_at: Date;
}

export interface BlockedDomainsTable {
  domain: string;
  created_at: Date;
  created_by: string | null;
}

export interface PrepBatchesTable {
  id: string;
  school_id: string;
  teacher_id: string;
  class_id: string;
  request: Json;
  status: string;
  items: Json;
  parent_email: Json | null;
  email_translations: Json | null;
  job_id: string;
  started_at: Date;
  ready_at: Date | null;
  published_at: Date | null;
  published: Json | null;
}

export interface AttendanceSessionsTable {
  id: string;
  school_id: string;
  class_id: string;
  date: DateText;
  status: string;
  created_at: CreatedAt;
}

/** One row per rostered student; a null status means not marked yet. */
export interface AttendanceEntriesTable {
  session_id: string;
  student_id: string;
  position: number;
  status: string | null;
  minutes_late: number | null;
  note: string | null;
}

export interface GamesTable {
  id: string;
  school_id: string;
  teacher_id: string;
  title: string;
  mode: string;
  language: string;
  content: Json;
  class_id: string | null;
  count_as_grade: boolean;
  grade_method: string;
  grade_points: number;
  grade_category_id: string | null;
  grade_assignment_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface LessonSessionsTable {
  id: string;
  school_id: string;
  teacher_id: string;
  presentation_id: string | null;
  class_id: string;
  title: string;
  theme: string;
  language: string | null;
  slides: Json;
  pin: string;
  status: string;
  current: number;
  locked: boolean;
  show_results: boolean;
  show_names: boolean;
  created_at: Date;
  ended_at: Date | null;
}

export interface LessonParticipantsTable {
  id: string;
  school_id: string;
  session_id: string;
  student_id: string;
  first_name: string;
  token_hash: string;
  joined_at: Date;
  removed_at: Date | null;
}

export interface LessonResponsesTable {
  school_id: string;
  session_id: string;
  participant_id: string;
  slide: number;
  answer: Json;
  hidden: boolean;
  answered_at: Date;
}

export interface LiveSessionsTable {
  id: string;
  school_id: string;
  teacher_id: string;
  game_id: string;
  class_id: string;
  kind: string;
  mode: string;
  pin: string;
  seed: number;
  question_count: number;
  question_seconds: number;
  team_count: number | null;
  status: string;
  current: number;
  question_started_at: Date | null;
  created_at: Date;
  ended_at: Date | null;
}

export interface LivePlayersTable {
  id: string;
  school_id: string;
  session_id: string;
  student_id: string;
  first_name: string;
  token_hash: string;
  joined_at: Date;
  removed_at: Date | null;
  team: number | null;
}

export interface LiveAnswersTable {
  school_id: string;
  session_id: string;
  player_id: string;
  question: number;
  prompt: string;
  choice: number;
  text: string | null;
  value: number | null;
  correct: boolean;
  scored: boolean;
  ms: number;
  points: number;
}

export interface LearningPathsTable {
  id: string;
  school_id: string;
  teacher_id: string;
  student_id: string;
  class_id: string;
  subject: string;
  grade: string;
  language: string;
  level: number;
  title: string;
  description: string;
  lessons: Json;
  status: string;
  created_at: Date;
  assigned_at: Date | null;
  focus: string | null;
  standards: Json;
}

export interface LessonAttemptsTable {
  id: string;
  school_id: string;
  path_id: string;
  student_id: string;
  lesson: number;
  answers: Json;
  score: number;
  total: number;
  at: Date;
}

export interface GamePlaysTable {
  id: string;
  school_id: string;
  game_id: string;
  class_id: string;
  student_id: string;
  mode: string;
  seed: number;
  score: number;
  total: number;
  duration_ms: number;
  played_at: Date;
  missed: number[] | null;
}

export interface GameHomeworkTable {
  id: string;
  school_id: string;
  game_id: string;
  class_id: string;
  teacher_id: string;
  assigned_at: Date;
  due_at: Date;
  closed_at: Date | null;
}

export interface StudentProfilesTable {
  id: string;
  school_id: string;
  supports: Json;
  interests: Json;
  shared_supports: Json;
  updated_at: Date | null;
}

export interface FamilyCardsTable {
  id: string;
  school_id: string;
  class_id: string;
  standard: string;
  language: string;
  title: string;
  meaning: string;
  steps: Json;
  minutes: number;
  translations: Json | null;
  shared_at: Date | null;
  updated_at: Date;
}

export interface CoursesTable {
  id: string;
  school_id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  subject: string;
  grade: string;
  language: string;
  standards_list: string;
  standards_course: string | null;
  in_order: boolean;
  units: Json;
  created_at: Date;
  updated_at: Date;
}

export interface CourseLessonsTable {
  id: string;
  school_id: string;
  course_id: string;
  content: Json;
  ready: boolean;
  by_ai: boolean;
  writing: string;
  writing_since: Date | null;
  source_search: string;
  searched_at: Date | null;
  sources: Json;
}

export interface CourseClassesTable {
  course_id: string;
  class_id: string;
  school_id: string;
}

export interface CourseAttemptsTable {
  id: string;
  school_id: string;
  course_id: string;
  lesson_id: string;
  student_id: string;
  answers: Json;
  score: number;
  total: number;
  at: Date;
}

export interface CourseAiUsesTable {
  id: string;
  school_id: string;
  teacher_id: string;
  kind: string;
  at: Date;
}

export interface ProjectsTable {
  id: string;
  school_id: string;
  class_id: string;
  owner_id: string;
  standards: Json;
  angle: string | null;
  language: string;
  title: string;
  scenario: string;
  days: Json;
  materials: Json;
  deliverables: Json;
  criteria: Json;
  status: string;
  assignment_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ImpactReportsTable {
  id: string;
  school_id: string;
  content: Json;
  published_at: Date;
  fingerprint: string;
  summary: string | null;
  in_totals: boolean;
  share_token_hash: string | null;
  share_expires_at: Date | null;
  updated_at: Date;
}

export interface PilotsTable {
  id: string;
  school_id: string;
  name: string;
  start_date: DateText;
  end_date: DateText;
  class_ids: Json;
  goals: Json;
  lesson: string | null;
  report: Json | null;
  finished_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface SharedResourcesTable {
  id: string;
  school_id: string;
  teacher_id: string;
  author_name: string;
  source_id: string;
  kind: string;
  title: string;
  summary: string | null;
  search_text: string;
  subject: string | null;
  grade: string | null;
  language: string;
  standards: Json;
  audience: string;
  status: string;
  review_note: string | null;
  content: Json;
  copies: number;
  created_at: Date;
  updated_at: Date;
  reviewed_at: Date | null;
}

export interface SharedResourceReportsTable {
  id: string;
  resource_id: string;
  school_id: string;
  reporter_id: string;
  reason: string;
  note: string | null;
  created_at: Date;
}

export interface RecordViewsTable {
  school_id: string;
  viewer_id: string;
  student_id: string;
  class_id: string;
  kind: string;
  day: DateText;
  opened_at: Date;
}

export interface GrowthGoalsTable {
  id: string;
  school_id: string;
  owner_id: string;
  title: string;
  focus: string;
  target_date: DateText | null;
  status: string;
  created_at: Date;
  updated_at: Date;
}

export interface ReflectionsTable {
  id: string;
  school_id: string;
  owner_id: string;
  lesson_plan_id: string | null;
  goal_id: string | null;
  went_well: string;
  didnt: string;
  try_next: string;
  language: string;
  coaching_status: string;
  coaching: Json | null;
  ideas: Json;
  created_at: Date;
  updated_at: Date;
}

export interface MaterialReviewsTable {
  id: string;
  school_id: string;
  owner_id: string;
  lesson_plan_id: string;
  plan_title: string;
  language: string;
  content: Json;
  created_at: Date;
}

export interface StudyHelperSettingsTable {
  class_id: string;
  school_id: string;
  enabled: boolean;
  daily_limit: number;
  off_students: Json;
  time_zone: string;
  updated_at: Date;
}

export interface StudyHelperTurnsTable {
  id: string;
  school_id: string;
  class_id: string;
  student_id: string;
  standard: string;
  message: string;
  language: string;
  status: string;
  kind: string | null;
  reply: string | null;
  claimed: Generated<boolean>;
  created_at: Date;
}

export interface ClassMapsTable {
  class_id: string;
  school_id: string;
  standards_list: string;
  subject: string;
  grade: string;
  course: string | null;
}

export interface ClassTaughtStandardsTable {
  class_id: string;
  school_id: string;
  code: string;
  taught_on: DateText;
}

export interface ClassReviewsTable {
  class_id: string;
  school_id: string;
  code: string;
  earlier_code: string;
}

export interface StandardsSchedulesTable {
  school_id: string;
  map_key: string;
  standards_list: string;
  subject: string;
  grade: string;
  course: string | null;
  first_month: number;
  /** The month of each standard that has one, by code. */
  months: unknown;
}

export interface ObservationsTable {
  id: string;
  school_id: string;
  student_id: string;
  author_id: string;
  seen_on: DateText;
  sightings: Json;
  setting: string | null;
  detail: string | null;
  tried: string | null;
  helped: string | null;
  written_at: Date;
}

export interface GameVersionsTable {
  id: string;
  school_id: string;
  game_id: string;
  areas: Json;
  content: Json;
  student_ids: Json;
  source_key: string;
  approved_by: string;
  approved_at: Date;
}

export interface AssignmentVersionsTable {
  id: string;
  school_id: string;
  assignment_id: string;
  areas: Json;
  content: Json;
  student_ids: Json;
  source_key: string;
  approved_by: string;
  approved_at: Date;
}

export interface SupportPlansTable {
  id: string;
  school_id: string;
  class_id: string;
  teacher_id: string;
  standard: string;
  level: string;
  students: Json;
  goal: string;
  strategy: string;
  activities: Json;
  materials: Json;
  follow_up_check: string;
  review_date: DateText;
  approved_at: Date;
  baseline: Json | null;
  follow_up_assignment_id: string | null;
  outcome: string | null;
  outcome_note: string | null;
  outcome_at: Date | null;
  supports: Json;
}

type Cents = ColumnType<string, number, number>;

export interface BusinessHealthWeeksTable {
  week: ColumnType<string, string, string>;
  gross_cents: ColumnType<string | null, number | null, number | null>;
  fee_cents: ColumnType<string | null, number | null, number | null>;
  refund_cents: ColumnType<string | null, number | null, number | null>;
  claude_cents: ColumnType<string | null, number | null, number | null>;
  bunny_cents: ColumnType<string | null, number | null, number | null>;
  income_status: string;
  claude_status: string;
  bunny_status: string;
  updated_at: Date;
}

export interface BillReadingsTable {
  day: ColumnType<string, string, string>;
  month_cents: Cents;
}

export interface HealthReportsTable {
  week: ColumnType<string, string, string>;
  sent_at: Date;
}

export interface FixedCostsTable {
  id: string;
  name: string;
  monthly_cents: Cents;
  created_at: Date;
}

export interface SubscriptionsTable {
  id: string;
  school_id: string;
  owner_id: string;
  plan_id: string;
  quantity: number;
  status: string;
  trial_ends_at: Date;
  current_period_end: Date | null;
  external_id: string | null;
  trial_ai_used: number;
  created_at: CreatedAt;
}

export interface SessionsTable {
  token_hash: string;
  user_id: string;
  school_id: string;
  created_at: Date;
  expires_at: Date;
  last_seen_at: Date;
  device_browser: string | null;
  device_os: string | null;
  ended_at: Date | null;
  ended_reason: string | null;
}

export interface PasswordCredentialsTable {
  user_id: string;
  password_hash: string;
  updated_at: Generated<Date>;
}

export interface SchoolDeletionRequestsTable {
  school_id: string;
  requested_by: string;
  requested_at: Date;
  delete_after: Date;
}

export interface SchoolDeletionsTable {
  school_id: string;
  requested_by: string;
  requested_at: Date;
  deleted_at: Date;
}

export interface SampleSchoolsTable {
  school_id: string;
  started_at: Date;
  ends_at: Date;
  ai_tries_used: ColumnType<number, number | undefined, number>;
}

export interface AnnouncementsTable {
  id: string;
  school_id: string;
  class_id: string | null;
  author_id: string;
  title: string;
  body: string;
  email_families: boolean;
  posted_at: Date;
}

export interface SchoolEventsTable {
  id: string;
  school_id: string;
  kind: string;
  title: string;
  start_date: DateText;
  end_date: DateText;
  notes: string | null;
  created_by: string;
}

export interface LunchDaysTable {
  school_id: string;
  date: DateText;
  menu: string;
  allergy_notes: string | null;
}

export interface LunchMenuPdfsTable {
  school_id: string;
  file_name: string;
  size: number;
  uploaded_at: Date;
  key: string;
}

export interface SchoolDocumentsTable {
  id: string;
  school_id: string;
  class_id: string | null;
  author_id: string;
  title: string;
  file_name: string;
  content_type: string;
  size: number;
  key: string;
  must_return: boolean;
  posted_at: Date;
}

export interface ReturnedFormsTable {
  id: string;
  school_id: string;
  document_id: string;
  student_id: string;
  file_name: string;
  content_type: string;
  size: number;
  key: string;
  status: string;
  note: string | null;
  uploaded_at: Date;
  reviewed_at: Date | null;
  reviewed_by: string | null;
}

export interface ConsentRequestsTable {
  id: string;
  school_id: string;
  class_id: string | null;
  author_id: string;
  kind: string;
  title: string;
  details: string;
  due_date: DateText | null;
  posted_at: Date;
}

export interface ConsentAnswersTable {
  id: string;
  school_id: string;
  request_id: string;
  student_id: string;
  decision: string;
  signed_name: string;
  answered_at: Date;
}

export interface ProgressReportsTable {
  id: string;
  batch_id: string;
  school_id: string;
  class_id: string;
  student_id: string;
  author_id: string;
  title: string;
  snapshot: Json;
  sent_at: Date;
  signed_name: string | null;
  signed_at: Date | null;
}

export interface FamilyMessagesTable {
  id: string;
  school_id: string;
  student_id: string;
  class_id: string;
  sender: string;
  author_id: string | null;
  body: string;
  sent_at: Date;
  read_at: Date | null;
}

export interface StudentContactsTable {
  school_id: string;
  student_id: string;
  guardians: Json;
  emergency: Json;
  updated_at: Date;
}

export interface AdmissionSettingsTable {
  school_id: string;
  enabled: boolean;
  code: string;
  grades: Json;
  school_years: Json;
  welcome: string | null;
  welcome_es: string | null;
  updated_at: Date;
}

export interface ApplicationsTable {
  id: string;
  school_id: string;
  status: string;
  answers: Json;
  language: string;
  submitted_at: Date;
  decided_at: Date | null;
  staff_notes: string | null;
  enrolled_at: Date | null;
}

export interface BusinessBriefsTable {
  /** YYYY-MM-DD; Postgres returns a date column as text here (see database.ts). */
  day: ColumnType<string, string, string>;
  status: string;
  summary: string;
  actions: Json;
  cost_micros: ColumnType<string, number, number>;
  updated_at: Date;
}

export interface AiSpendTable {
  id: Generated<string>;
  month: string;
  feature: string;
  cost_micros: ColumnType<string, number, number>;
  at: Date;
}

export interface SeoReportsTable {
  source: string;
  /** YYYY-MM-DD; Postgres returns a date column as text here (see database.ts). */
  day: ColumnType<string, string, string>;
  fetched_at: Date;
  sample: boolean;
  result: Json;
}

export interface BlogPostsTable {
  id: string;
  category: string;
  cover_key: string | null;
  author: string;
  created_at: Date;
  origin: ColumnType<string, string | undefined, string>;
  scheduled_for: Date | null;
  kind: ColumnType<string, string | undefined, string>;
  image_credit: ColumnType<string, string | undefined, string>;
}

export interface BlogPlanTable {
  id: number;
  enabled: boolean;
  days: string[];
  hour: number;
  language: string;
  translate_to: string[];
  last_filled_day: string | null;
  fill_requested: ColumnType<boolean, boolean | undefined, boolean>;
  resource_days: ColumnType<string[], string[] | undefined, string[]>;
}

export interface BlogTranslationsTable {
  post_id: string;
  locale: string;
  slug: string;
  title: string;
  description: string;
  body: string;
  cover_alt: string;
  status: string;
  published_at: Date | null;
  updated_at: Date;
}

export interface SiteAuditsTable {
  /** YYYY-MM-DD; Postgres returns a date column as text here (see database.ts). */
  day: ColumnType<string, string, string>;
  fetched_at: Date;
  sample: boolean;
  pages: Json;
  speed: Json;
}

export interface LeadFollowUpsTable {
  lead_id: string;
  kind: string;
  sent_at: Date;
  unsubscribe_token_hash: string | null;
}

export interface EmailOptOutsTable {
  email: string;
  opted_out_at: Date;
}

export interface FollowUpSettingsTable {
  id: number;
  enabled: boolean;
}

export interface SnippetFixesTable {
  id: string;
  post_id: string;
  locale: string;
  path: string;
  current_title: string;
  current_description: string;
  title: string;
  description: string;
  why: string;
  reasons: string[];
  status: string;
  created_at: Date;
  decided_at: Date | null;
}

export interface GenerationSourcesTable {
  generation_id: string;
  school_id: string;
  teacher_id: string;
  status: string;
  sources: Json;
  unconfirmed: Json;
  fresh: boolean;
  created_at: Date;
}

export interface SourceCacheTable {
  key: string;
  sources: Json;
  found_at: Date;
}

export interface OutreachLettersTable {
  id: string;
  lead_id: string;
  status: string;
  language: string;
  subject: string;
  body: string;
  created_at: Date;
  closed_at: Date | null;
}

export interface SocialPostsTable {
  id: string;
  /** YYYY-MM-DD; Postgres returns a date column as text here (see database.ts). */
  week: ColumnType<string, string, string>;
  channel: string;
  locale: string;
  post_id: string;
  path: string;
  text: string;
  status: string;
  created_at: Date;
  decided_at: Date | null;
}

export interface SocialPostRunsTable {
  id: number;
  last_week: ColumnType<string, string, string>;
}

export interface InboxMessagesTable {
  id: string;
  provider_id: string;
  from_email: string;
  from_name: string;
  sender: string;
  subject: string;
  body: string;
  message_id: string | null;
  received_at: Date;
  status: string;
  draft_language: string | null;
  draft_subject: string | null;
  draft_body: string | null;
  reply_language: string | null;
  reply_subject: string | null;
  reply_body: string | null;
  replied_at: Date | null;
  closed_at: Date | null;
}

export interface SnippetFixRunsTable {
  id: number;
  /** YYYY-MM-DD; Postgres returns a date column as text here (see database.ts). */
  last_audit_day: ColumnType<string, string, string>;
}

export interface Database {
  snippet_fixes: SnippetFixesTable;
  snippet_fix_runs: SnippetFixRunsTable;
  inbox_messages: InboxMessagesTable;
  social_posts: SocialPostsTable;
  social_post_runs: SocialPostRunsTable;
  outreach_letters: OutreachLettersTable;
  generation_sources: GenerationSourcesTable;
  source_cache: SourceCacheTable;
  lead_follow_ups: LeadFollowUpsTable;
  email_opt_outs: EmailOptOutsTable;
  follow_up_settings: FollowUpSettingsTable;
  blog_posts: BlogPostsTable;
  blog_translations: BlogTranslationsTable;
  blog_plan: BlogPlanTable;
  business_briefs: BusinessBriefsTable;
  business_health_weeks: BusinessHealthWeeksTable;
  bill_readings: BillReadingsTable;
  fixed_costs: FixedCostsTable;
  health_reports: HealthReportsTable;
  ai_spend: AiSpendTable;
  seo_reports: SeoReportsTable;
  site_audits: SiteAuditsTable;
  schools: SchoolsTable;
  users: UsersTable;
  classes: ClassesTable;
  students: StudentsTable;
  semesters: SemestersTable;
  lesson_plans: LessonPlansTable;
  plan_folders: PlanFoldersTable;
  plan_templates: PlanTemplatesTable;
  jobs: JobsTable;
  ai_generations: AiGenerationsTable;
  presentations: PresentationsTable;
  presentation_classes: PresentationClassesTable;
  sub_packets: SubPacketsTable;
  grade_categories: GradeCategoriesTable;
  assignments: AssignmentsTable;
  grades: GradesTable;
  report_card_comments: ReportCardCommentsTable;
  stored_files: StoredFilesTable;
  submissions: SubmissionsTable;
  assignment_attachments: AssignmentAttachmentsTable;
  student_links: StudentLinksTable;
  classroom_connections: ClassroomConnectionsTable;
  canva_connections: CanvaConnectionsTable;
  calendar_feeds: CalendarFeedsTable;
  lti_platforms: LtiPlatformsTable;
  lti_nonces: LtiNoncesTable;
  lti_user_links: LtiUserLinksTable;
  tool_keys: ToolKeysTable;
  lti_courses: LtiCoursesTable;
  lti_student_links: LtiStudentLinksTable;
  lti_placements: LtiPlacementsTable;
  microsoft_connections: MicrosoftConnectionsTable;
  forms_exports: FormsExportsTable;
  student_notes: StudentNotesTable;
  observations: ObservationsTable;
  class_maps: ClassMapsTable;
  class_taught_standards: ClassTaughtStandardsTable;
  class_reviews: ClassReviewsTable;
  standards_schedules: StandardsSchedulesTable;
  student_insights: StudentInsightsTable;
  prep_batches: PrepBatchesTable;
  password_tokens: PasswordTokensTable;
  email_confirmations: EmailConfirmationsTable;
  blocked_domains: BlockedDomainsTable;
  leads: LeadsTable;
  rate_limits: RateLimitsTable;
  used_tickets: UsedTicketsTable;
  referral_codes: ReferralCodesTable;
  referrals: ReferralsTable;
  curriculum_guides: CurriculumGuidesTable;
  school_standards: SchoolStandardsTable;
  audit_events: AuditEventsTable;
  rubrics: RubricsTable;
  chat_sessions: ChatSessionsTable;
  chat_turns: ChatTurnsTable;
  attendance_sessions: AttendanceSessionsTable;
  attendance_entries: AttendanceEntriesTable;
  games: GamesTable;
  game_plays: GamePlaysTable;
  game_homework: GameHomeworkTable;
  support_plans: SupportPlansTable;
  assignment_versions: AssignmentVersionsTable;
  game_versions: GameVersionsTable;
  family_cards: FamilyCardsTable;
  study_helper_settings: StudyHelperSettingsTable;
  study_helper_turns: StudyHelperTurnsTable;
  projects: ProjectsTable;
  courses: CoursesTable;
  course_lessons: CourseLessonsTable;
  course_classes: CourseClassesTable;
  course_attempts: CourseAttemptsTable;
  course_ai_uses: CourseAiUsesTable;
  growth_goals: GrowthGoalsTable;
  record_views: RecordViewsTable;
  pilots: PilotsTable;
  shared_resources: SharedResourcesTable;
  impact_reports: ImpactReportsTable;
  shared_resource_reports: SharedResourceReportsTable;
  reflections: ReflectionsTable;
  material_reviews: MaterialReviewsTable;
  student_profiles: StudentProfilesTable;
  live_sessions: LiveSessionsTable;
  live_players: LivePlayersTable;
  live_answers: LiveAnswersTable;
  lesson_sessions: LessonSessionsTable;
  lesson_participants: LessonParticipantsTable;
  lesson_responses: LessonResponsesTable;
  learning_paths: LearningPathsTable;
  lesson_attempts: LessonAttemptsTable;
  portal_links: PortalLinksTable;
  trial_reminders: TrialRemindersTable;
  sent_mail: SentMailTable;
  subscriptions: SubscriptionsTable;
  sessions: SessionsTable;
  password_credentials: PasswordCredentialsTable;
  school_deletion_requests: SchoolDeletionRequestsTable;
  school_deletions: SchoolDeletionsTable;
  sample_schools: SampleSchoolsTable;
  announcements: AnnouncementsTable;
  school_events: SchoolEventsTable;
  lunch_days: LunchDaysTable;
  lunch_menu_pdfs: LunchMenuPdfsTable;
  school_documents: SchoolDocumentsTable;
  returned_forms: ReturnedFormsTable;
  consent_requests: ConsentRequestsTable;
  consent_answers: ConsentAnswersTable;
  progress_reports: ProgressReportsTable;
  family_messages: FamilyMessagesTable;
  admission_settings: AdmissionSettingsTable;
  applications: ApplicationsTable;
  student_contacts: StudentContactsTable;
}
