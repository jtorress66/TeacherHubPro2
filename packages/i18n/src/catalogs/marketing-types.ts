import type { demoEn } from './demo-en.ts';
import type { marketingEn } from './marketing-en.ts';
import type { sampleSchoolEn } from './sample-school-en.ts';
import type { schoolNewsEn } from './school-news-en.ts';
import type { documentsEn } from './documents-en.ts';
import type { familyMessagesEn } from './family-messages-en.ts';
import type { admissionsEn } from './admissions-en.ts';
import type { contactsEn } from './contacts-en.ts';
import type { businessEn } from './business-en.ts';
import type { observeEn } from './observe-en.ts';
import type { familySupportsEn } from './family-supports-en.ts';
import type { blogEn } from './blog-en.ts';
import type { lunchMenuEn } from './lunch-menu-en.ts';
import type { followUpsEn } from './follow-ups-en.ts';
import type { homeworkEn } from './homework-en.ts';
import type { coursesEn } from './courses-en.ts';
import type { homeLearningEn } from './home-learning-en.ts';
import type { morningEn } from './morning-en.ts';
import type { positioningEn } from './positioning-en.ts';
import type { pricingGuideEn } from './pricing-guide-en.ts';
import type { readingEn } from './reading-en.ts';
import type { schoolLeadersEn } from './school-leaders-en.ts';
import type { gamesGuideEn } from './games-guide-en.ts';

type Strings<T> = { readonly [K in keyof T]: T[K] extends string ? string : Strings<T[K]> };

/** The website copy's shape; English defines it, Spanish must match. */
export type MarketingMessages = Strings<typeof marketingEn>;

/** The product tour's shape; English defines it, every language must match. */
export type DemoMessages = Strings<typeof demoEn>;

/** The sample school's page, bar and notices; English defines it, every language must match. */
export type SampleSchoolMessages = Strings<typeof sampleSchoolEn>;

/** Announcements and the school calendar; English defines it, every language must match. */
export type SchoolNewsMessages = Strings<typeof schoolNewsEn>;

/** The lunch menu; English defines it, every language must match. */
export type LunchMenuMessages = Strings<typeof lunchMenuEn>;

/** Documents and forms; English defines it, every language must match. */
export type DocumentsMessages = Strings<typeof documentsEn>;

/** Messages between families and teachers; English defines it, every language must match. */
export type FamilyMessagesMessages = Strings<typeof familyMessagesEn>;

/** Online applications; English defines it, every language must match. */
export type AdmissionsMessages = Strings<typeof admissionsEn>;

/** Students' contacts and the pickup list; English defines it, every language must match. */
export type ContactsMessages = Strings<typeof contactsEn>;

/** The business assistant; English defines it, every language must match. */
export type BusinessMessages = Strings<typeof businessEn>;

/** The observation log; English defines it, every language must match. */
export type ObserveMessages = Strings<typeof observeEn>;

/** What helps a child, as their family reads it; English defines it, every language must match. */
export type FamilySupportsMessages = Strings<typeof familySupportsEn>;

/** The blog and its editor; English defines it, every language must match. */
export type BlogMessages = Strings<typeof blogEn>;

/** The automatic emails to leads and new accounts; English defines it, every language must match. */
export type FollowUpsMessages = Strings<typeof followUpsEn>;

/** Homework games; English defines it, every language must match. */
export type HomeworkMessages = Strings<typeof homeworkEn>;
export type CoursesMessages = Strings<typeof coursesEn>;

/** The games guide; English defines it, every language must match. */
export type GamesGuideMessages = Strings<typeof gamesGuideEn>;

/** How the site presents TeacherHubPro; English defines it, every language must match. */
export type HomeLearningMessages = Strings<typeof homeLearningEn>;
export type MorningMessages = Strings<typeof morningEn>;
export type ReadingMessages = Strings<typeof readingEn>;
export type PricingGuideMessages = Strings<typeof pricingGuideEn>;

/** The school and district pages; English defines it, every language must match. */
export type SchoolLeadersMessages = Strings<typeof schoolLeadersEn>;
export type PositioningMessages = Strings<typeof positioningEn>;
