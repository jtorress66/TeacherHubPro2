import { sql, type Kysely } from 'kysely';
import { inject } from 'vitest';
import type {
  AssignmentId,
  ClassId,
  GameId,
  GradeCategoryId,
  PresentationId,
  SchoolId,
  SemesterId,
  StudentId,
  UserId,
} from '@thp/domain';
import {
  aClass,
  aGame,
  aGradeCategory,
  aLessonPlan,
  anAssignment,
  aPresentation,
  aSchool,
  aSemester,
  aStudent,
  aUser,
} from '@thp/testing';
import { createDatabase, type Database } from '../../src/postgres/index.ts';
import { presentationMapper } from '../../src/postgres/mappers/assistant-mappers.ts';
import { gameMapper } from '../../src/postgres/mappers/game-mappers.ts';
import {
  assignmentMapper,
  gradeCategoryMapper,
} from '../../src/postgres/mappers/gradebook-mappers.ts';
import {
  classMapper,
  lessonPlanMapper,
  schoolMapper,
  semesterMapper,
  studentMapper,
  userMapper,
} from '../../src/postgres/mappers/school-mappers.ts';

export const connect = (): Kysely<Database> => createDatabase(inject('databaseUrl'));

const tables = [
  'blog_translations',
  'blog_posts',
  'blog_plan',
  'business_briefs',
  'seo_reports',
  'site_audits',
  'ai_spend',
  'student_contacts',
  'applications',
  'admission_settings',
  'family_messages',
  'consent_answers',
  'consent_requests',
  'returned_forms',
  'school_documents',
  'lti_student_links',
  'lti_courses',
  'tool_keys',
  'lti_nonces',
  'lti_user_links',
  'lti_platforms',
  'calendar_feeds',
  'blocked_domains',
  'email_confirmations',
  'microsoft_connections',
  'canva_connections',
  'rubrics',
  'curriculum_guides',
  'school_standards',
  'announcements',
  'school_events',
  'lunch_days',
  'lunch_menu_pdfs',
  'rate_limits',
  'audit_events',
  'chat_turns',
  'chat_sessions',
  'outreach_letters',
  'lead_follow_ups',
  'snippet_fixes',
  'snippet_fix_runs',
  'inbox_messages',
  'social_posts',
  'social_post_runs',
  'email_opt_outs',
  'follow_up_settings',
  'leads',
  'password_tokens',
  'prep_batches',
  'student_insights',
  'student_notes',
  'observations',
  'class_taught_standards',
  'class_reviews',
  'class_maps',
  'standards_schedules',
  'forms_exports',
  'sent_mail',
  'trial_reminders',
  'portal_links',
  'lesson_attempts',
  'learning_paths',
  'lesson_responses',
  'lesson_participants',
  'lesson_sessions',
  'live_answers',
  'live_players',
  'live_sessions',
  'record_views',
  'shared_resource_reports',
  'shared_resources',
  'impact_reports',
  'pilots',
  'support_plans',
  'material_reviews',
  'reflections',
  'growth_goals',
  'projects',
  'course_attempts',
  'course_classes',
  'course_lessons',
  'courses',
  'course_ai_uses',
  'study_helper_turns',
  'study_helper_settings',
  'family_cards',
  'student_profiles',
  'game_homework',
  'game_plays',
  'game_versions',
  'student_links',
  'assignment_attachments',
  'assignment_versions',
  'classroom_connections',
  'generation_sources',
  'source_cache',
  'ai_generations',
  'presentation_classes',
  'presentations',
  'sub_packets',
  'jobs',
  'plan_templates',
  'stored_files',
  'report_card_comments',
  'sessions',
  'password_credentials',
  'school_deletions',
  'attendance_entries',
  'attendance_sessions',
  'submissions',
  'grades',
  'assignments',
  'grade_categories',
  'lesson_plans',
  'plan_folders',
  'games',
  'subscriptions',
  'students',
  'classes',
  'semesters',
  'users',
  'schools',
] as const;

export const truncateAll = async (db: Kysely<Database>): Promise<void> => {
  await sql`TRUNCATE ${sql.join(tables.map((t) => sql.table(t)))} CASCADE`.execute(db);
};

export const schoolA = 'school-a' as SchoolId;
export const schoolB = 'school-b' as SchoolId;

/**
 * Parent rows that the shared contract fixtures reference, so foreign keys stay enforced.
 * Each repository's tests seed only the parents it needs, never rows of its own table.
 */
const seeds = {
  schools: (db: Kysely<Database>) =>
    db
      .insertInto('schools')
      .values([schoolA, schoolB].map((id) => schoolMapper.toRow(aSchool({ id }))))
      .execute(),
  teacher: (db: Kysely<Database>) =>
    db
      .insertInto('users')
      .values(userMapper.toRow(aUser({ id: 'teacher-1' as UserId, schoolId: schoolA })))
      .execute(),
  secondTeacher: (db: Kysely<Database>) =>
    db
      .insertInto('users')
      .values(
        userMapper.toRow(
          aUser({ id: 'teacher-2' as UserId, schoolId: schoolA, email: 'ben@school.edu' }),
        ),
      )
      .execute(),
  otherTeacher: (db: Kysely<Database>) =>
    db
      .insertInto('users')
      .values(
        userMapper.toRow(
          aUser({ id: 'teacher-3' as UserId, schoolId: schoolB, email: 'cy@other.edu' }),
        ),
      )
      .execute(),
  class: (db: Kysely<Database>) =>
    db
      .insertInto('classes')
      .values(classMapper.toRow(aClass({ id: 'class-1' as ClassId, schoolId: schoolA })))
      .execute(),
  semester: (db: Kysely<Database>) =>
    db
      .insertInto('semesters')
      .values(
        semesterMapper.toRow(aSemester({ id: 'semester-1' as SemesterId, schoolId: schoolA })),
      )
      .execute(),
  secondClass: (db: Kysely<Database>) =>
    db
      .insertInto('classes')
      .values(classMapper.toRow(aClass({ id: 'class-2' as ClassId, schoolId: schoolA })))
      .execute(),
  category: (db: Kysely<Database>) =>
    db
      .insertInto('grade_categories')
      .values(
        gradeCategoryMapper.toRow(
          aGradeCategory({ id: 'category-1' as GradeCategoryId, schoolId: schoolA }),
        ),
      )
      .execute(),
  students: (db: Kysely<Database>) =>
    db
      .insertInto('students')
      .values(
        ['student-1', 'student-one', 'student-two'].map((id) =>
          studentMapper.toRow(aStudent({ id: id as StudentId, schoolId: schoolA })),
        ),
      )
      .execute(),
  assignments: (db: Kysely<Database>) =>
    db
      .insertInto('assignments')
      .values(
        ['assignment-1', 'a1'].map((id) =>
          assignmentMapper.toRow(anAssignment({ id: id as AssignmentId, schoolId: schoolA })),
        ),
      )
      .execute(),
  presentation: (db: Kysely<Database>) =>
    db
      .insertInto('presentations')
      .values(
        presentationMapper.toRow(
          aPresentation({ id: 'presentation-1' as PresentationId, schoolId: schoolA }),
        ),
      )
      .execute(),
  lessonPlan: (db: Kysely<Database>) =>
    db
      .insertInto('lesson_plans')
      .values(
        lessonPlanMapper.toRow(
          aLessonPlan({ schoolId: schoolA, teacherId: 'teacher-1' as UserId }),
        ),
      )
      .execute(),
  game: (db: Kysely<Database>) =>
    db
      .insertInto('games')
      .values(
        gameMapper.toRow(
          aGame({ id: 'game-1' as GameId, schoolId: schoolA, classId: 'class-1' as ClassId }),
        ),
      )
      .execute(),
};

export type Parent = keyof typeof seeds;

/** The parents each level of the ownership chain needs, in insert order. */
export const parentsFor = {
  none: [],
  school: ['schools'],
  teacher: ['schools', 'teacher'],
  accounts: ['schools', 'teacher', 'secondTeacher'],
  classes: ['schools', 'teacher', 'secondTeacher', 'semester'],
  rosters: ['schools', 'teacher', 'class', 'secondClass'],
  class: ['schools', 'teacher', 'class'],
  assistant: ['schools', 'teacher', 'secondTeacher', 'class'],
  category: ['schools', 'teacher', 'class', 'category'],
  roster: ['schools', 'teacher', 'class', 'students'],
  /** A roster with a colleague: private notes and insights belong to one teacher. */
  rosterTeam: ['schools', 'teacher', 'secondTeacher', 'class', 'students'],
  /** Prep batches by a teacher and a colleague, with a quiz category. */
  prep: ['schools', 'teacher', 'secondTeacher', 'class', 'category'],
  attendance: ['schools', 'teacher', 'class', 'secondClass', 'students'],
  grading: ['schools', 'teacher', 'class', 'category', 'students', 'assignments'],
  games: ['schools', 'teacher', 'class', 'students', 'game'],
  /** A roster and a presentation to show it live. */
  lessons: ['schools', 'teacher', 'class', 'students', 'presentation'],
  /** Two teachers, two classes, and students in the first class. */
  ltiRosters: ['schools', 'teacher', 'secondTeacher', 'class', 'secondClass', 'students'],
  /** Two teachers and a lesson plan to review: the growth coach's stores. */
  growth: ['schools', 'teacher', 'secondTeacher', 'lessonPlan'],
  /** Two teachers in school-a and one in school-b: the shared library. */
  sharing: ['schools', 'teacher', 'secondTeacher', 'otherTeacher'],
} as const satisfies Record<string, readonly Parent[]>;

/** A clean database with the given parents, for one test. */
export async function resetWith(db: Kysely<Database>, parents: readonly Parent[]): Promise<void> {
  await truncateAll(db);
  for (const parent of parents) await seeds[parent](db);
}
