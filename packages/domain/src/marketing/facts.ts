import { planCatalog, planIds, trialDays, type PlanId } from '../billing/plan-catalog.ts';

/**
 * What TeacherHubPro really does today. The marketing chatbot and pages state only these; a
 * feature is added here when it ships, never before.
 */
export const productFeatures = [
  'lesson_planner',
  'ai_assistant',
  'presentations',
  'read_aloud',
  'substitute_packets',
  'classes_and_rosters',
  'attendance',
  'gradebook_and_report_cards',
  'assignments_and_online_tests',
  'pdf_to_online_test',
  'ai_grading',
  'google_classroom',
  'educational_games',
  'live_games',
  'learning_paths',
  'family_portal',
  'command_center',
  'student_360',
  'prep_agent',
  /** One click backs up a worksheet with links to trusted, child-safe websites. */
  'trusted_sources',
  'courses',
  'student_support_and_interventions',
  'learning_supports',
  'curriculum_map',
  'state_and_school_standards',
  'rubrics',
  'homework_games',
  'study_helper',
  'real_world_projects',
  'family_learning_cards',
  'growth_coach',
  'shared_library',
  'school_learning_dashboard',
  'impact_reports',
  'school_admin',
  'languages',
] as const;

export type ProductFeature = (typeof productFeatures)[number];

/**
 * What a feature's name alone does not say. The writers may state no more than this, so they have
 * no gap to fill with guesses.
 */
export const featureDetails: Readonly<Partial<Record<ProductFeature, string>>> = {
  courses:
    'Whole courses from one title: AI suggests units and lessons that follow the chosen standards, and drafts readings, pictures and practice questions. The teacher checks each lesson before students see it. Students open the course from a private link; the teacher sees who finished. Practice never counts as a grade.',
  student_support_and_interventions:
    'Grades the teacher confirms show each student’s level on each standard, by fixed rules, not AI. The class is grouped by who needs help, practice or enrichment. AI drafts a support plan for a group, without student names; the teacher edits and approves it, then compares scores before and after with a follow-up check.',
  learning_supports:
    'Tools a teacher turns on for a student, such as easy-to-read letters, one question at a time and read-aloud, and adapted versions of assignments and games. Never a diagnosis or a label.',
  curriculum_map:
    'The whole year of standards on one map: planned, taught, tested and learned. School leaders can choose the month for each standard.',
  state_and_school_standards:
    'Common Core, Puerto Rico and Texas; English, math and social studies for Washington; English and math for New Jersey; social studies and computer science for Montana; and a school’s own list. In any other state: Common Core or the school’s own list.',
  homework_games: 'Class games set as homework with a due date, played from the student’s link.',
  study_helper:
    'An AI helper students can ask about their class’s topics, only when the teacher turns it on. The teacher can read every conversation.',
  real_world_projects: 'AI-drafted projects with a rubric that the teacher edits and assigns.',
  family_learning_cards:
    'Cards that explain a skill in the family’s language, shared only after the teacher checks them.',
  growth_coach: 'A private place for a teacher’s goals and reflections; only that teacher sees it.',
  shared_library:
    'Teachers share plans, games, rubrics and projects with their school or, after review, with every teacher.',
  school_learning_dashboard:
    'Skill levels across a school’s classes from confirmed grades, with no student names, for school leaders.',
  impact_reports:
    'Reports a school makes from its own confirmed records, comparing two periods. TeacherHubPro never promises better grades or results.',
};

export interface PlanFact {
  readonly id: PlanId;
  /** US dollars for one unit per `per`. */
  readonly price: number;
  readonly unit: 'account' | 'teacher';
  readonly per: 'month' | 'year';
  readonly billedYearly: boolean;
  readonly minimumTeachers: number;
}

export interface ChatFacts {
  readonly trialDays: number;
  /** The trial needs no payment card. */
  readonly trialNeedsCard: false;
  readonly plans: readonly PlanFact[];
  readonly features: readonly ProductFeature[];
  /** What the newer features do, in the only words anything may state about them. */
  readonly featureDetails: Readonly<Partial<Record<ProductFeature, string>>>;
  /** Interface languages, every one fully translated. */
  readonly languages: readonly string[];
}

/** The product facts, from the plan catalog: the only prices anything may state. */
export const chatFacts = (): ChatFacts => ({
  trialDays,
  trialNeedsCard: false,
  plans: planIds.map((id) => {
    const plan = planCatalog[id];
    return {
      id,
      price: plan.priceCents / 100,
      unit: plan.unit,
      per: plan.pricePer,
      billedYearly: plan.billedEvery === 'year',
      minimumTeachers: plan.minimumSeats,
    };
  }),
  features: productFeatures,
  featureDetails,
  languages: ['English', 'Spanish', 'French', 'Portuguese', 'German', 'Italian', 'Chinese'],
});
