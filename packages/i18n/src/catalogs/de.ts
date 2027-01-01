import type { Messages } from '../messages.ts';
import { deAppA } from './de-app-a.ts';
import { deAppB } from './de-app-b.ts';
import { demoDe } from './demo-de.ts';
import { sampleSchoolDe } from './sample-school-de.ts';
import { schoolNewsDe } from './school-news-de.ts';
import { lunchMenuDe } from './lunch-menu-de.ts';
import { homeworkDe } from './homework-de.ts';
import { coursesDe } from './courses-de.ts';
import { homeLearningDe } from './home-learning-de.ts';
import { morningDe } from './morning-de.ts';
import { positioningDe } from './positioning-de.ts';
import { pricingGuideDe } from './pricing-guide-de.ts';
import { readingDe } from './reading-de.ts';
import { schoolLeadersDe } from './school-leaders-de.ts';
import { gamesGuideDe } from './games-guide-de.ts';
import { documentsDe } from './documents-de.ts';
import { consentDe } from './consent-de.ts';
import { progressDe } from './progress-de.ts';
import { lessonsDe } from './lessons-de.ts';
import { aboutDe } from './about-de.ts';
import { nameSchoolDe } from './name-school-de.ts';
import { familyMessagesDe } from './family-messages-de.ts';
import { admissionsDe } from './admissions-de.ts';
import { contactsDe } from './contacts-de.ts';
import { businessDe } from './business-de.ts';
import { observeDe } from './observe-de.ts';
import { familySupportsDe } from './family-supports-de.ts';
import { followUpsDe } from './follow-ups-de.ts';
import { blogDe } from './blog-de.ts';
import { marketingDe } from './marketing-de.ts';

export const de: Messages = {
  ...marketingDe,
  ...demoDe,
  ...sampleSchoolDe,
  ...schoolNewsDe,
  ...documentsDe,
  ...consentDe,
  ...progressDe,
  ...lessonsDe,
  ...aboutDe,
  ...nameSchoolDe,
  ...familyMessagesDe,
  ...admissionsDe,
  ...contactsDe,
  ...businessDe,
  ...observeDe,
  ...familySupportsDe,
  ...followUpsDe,
  ...blogDe,
  ...lunchMenuDe,
  ...homeworkDe,
  ...coursesDe,
  ...homeLearningDe,
  ...morningDe,
  ...positioningDe,
  ...pricingGuideDe,
  ...readingDe,
  ...schoolLeadersDe,
  ...gamesGuideDe,
  ...deAppA,
  ...deAppB,
};
