import type { Messages } from '../messages.ts';
import { demoPt } from './demo-pt.ts';
import { sampleSchoolPt } from './sample-school-pt.ts';
import { schoolNewsPt } from './school-news-pt.ts';
import { lunchMenuPt } from './lunch-menu-pt.ts';
import { homeworkPt } from './homework-pt.ts';
import { coursesPt } from './courses-pt.ts';
import { homeLearningPt } from './home-learning-pt.ts';
import { morningPt } from './morning-pt.ts';
import { positioningPt } from './positioning-pt.ts';
import { pricingGuidePt } from './pricing-guide-pt.ts';
import { readingPt } from './reading-pt.ts';
import { schoolLeadersPt } from './school-leaders-pt.ts';
import { gamesGuidePt } from './games-guide-pt.ts';
import { documentsPt } from './documents-pt.ts';
import { consentPt } from './consent-pt.ts';
import { progressPt } from './progress-pt.ts';
import { lessonsPt } from './lessons-pt.ts';
import { aboutPt } from './about-pt.ts';
import { nameSchoolPt } from './name-school-pt.ts';
import { familyMessagesPt } from './family-messages-pt.ts';
import { admissionsPt } from './admissions-pt.ts';
import { contactsPt } from './contacts-pt.ts';
import { businessPt } from './business-pt.ts';
import { observePt } from './observe-pt.ts';
import { familySupportsPt } from './family-supports-pt.ts';
import { followUpsPt } from './follow-ups-pt.ts';
import { blogPt } from './blog-pt.ts';
import { marketingPt } from './marketing-pt.ts';
import { ptAppA } from './pt-app-a.ts';
import { ptAppB } from './pt-app-b.ts';

export const pt: Messages = {
  ...marketingPt,
  ...demoPt,
  ...sampleSchoolPt,
  ...schoolNewsPt,
  ...documentsPt,
  ...consentPt,
  ...progressPt,
  ...lessonsPt,
  ...aboutPt,
  ...nameSchoolPt,
  ...familyMessagesPt,
  ...admissionsPt,
  ...contactsPt,
  ...businessPt,
  ...observePt,
  ...familySupportsPt,
  ...followUpsPt,
  ...blogPt,
  ...lunchMenuPt,
  ...homeworkPt,
  ...coursesPt,
  ...homeLearningPt,
  ...morningPt,
  ...positioningPt,
  ...pricingGuidePt,
  ...readingPt,
  ...schoolLeadersPt,
  ...gamesGuidePt,
  ...ptAppA,
  ...ptAppB,
};
