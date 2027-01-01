import type { Messages } from '../messages.ts';
import { itAppA } from './it-app-a.ts';
import { itAppB } from './it-app-b.ts';
import { demoIt } from './demo-it.ts';
import { sampleSchoolIt } from './sample-school-it.ts';
import { schoolNewsIt } from './school-news-it.ts';
import { lunchMenuIt } from './lunch-menu-it.ts';
import { homeworkIt } from './homework-it.ts';
import { coursesIt } from './courses-it.ts';
import { homeLearningIt } from './home-learning-it.ts';
import { morningIt } from './morning-it.ts';
import { positioningIt } from './positioning-it.ts';
import { pricingGuideIt } from './pricing-guide-it.ts';
import { readingIt } from './reading-it.ts';
import { schoolLeadersIt } from './school-leaders-it.ts';
import { gamesGuideIt } from './games-guide-it.ts';
import { documentsIt } from './documents-it.ts';
import { consentIt } from './consent-it.ts';
import { progressIt } from './progress-it.ts';
import { lessonsIt } from './lessons-it.ts';
import { aboutIt } from './about-it.ts';
import { nameSchoolIt } from './name-school-it.ts';
import { familyMessagesIt } from './family-messages-it.ts';
import { admissionsIt } from './admissions-it.ts';
import { contactsIt } from './contacts-it.ts';
import { businessIt } from './business-it.ts';
import { observeIt } from './observe-it.ts';
import { familySupportsIt } from './family-supports-it.ts';
import { followUpsIt } from './follow-ups-it.ts';
import { blogIt } from './blog-it.ts';
import { marketingIt } from './marketing-it.ts';

export const it: Messages = {
  ...marketingIt,
  ...demoIt,
  ...sampleSchoolIt,
  ...schoolNewsIt,
  ...documentsIt,
  ...consentIt,
  ...progressIt,
  ...lessonsIt,
  ...aboutIt,
  ...nameSchoolIt,
  ...familyMessagesIt,
  ...admissionsIt,
  ...contactsIt,
  ...businessIt,
  ...observeIt,
  ...familySupportsIt,
  ...followUpsIt,
  ...blogIt,
  ...lunchMenuIt,
  ...homeworkIt,
  ...coursesIt,
  ...homeLearningIt,
  ...morningIt,
  ...positioningIt,
  ...pricingGuideIt,
  ...readingIt,
  ...schoolLeadersIt,
  ...gamesGuideIt,
  ...itAppA,
  ...itAppB,
};
