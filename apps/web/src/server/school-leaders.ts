import { createTranslator, type Locale } from '@thp/i18n';
import { tourImage, type TourStepId } from './demo-tour.ts';
import { caseStudyPath, whitePaperPath } from './marketing-pages.ts';

// What the school and district pages show leaders: their priorities, each on a real screen of the
// product tour, and the documents their school needs before it signs.

const priorities = [
  { id: 'consistency', screen: 'sharedLibrary' },
  { id: 'alignment', screen: 'curriculumMap' },
  { id: 'progress', screen: 'schoolLearning' },
  { id: 'productivity', screen: 'prepReview' },
  { id: 'evidence', screen: 'impactReport' },
  { id: 'return', screen: 'pilot' },
  { id: 'privacy', screen: 'privacyCenter' },
] as const satisfies readonly { readonly id: string; readonly screen: TourStepId }[];

export function leaderPriorities(locale: Locale) {
  const t = createTranslator(locale);
  return priorities.map(({ id, screen }) => ({
    id,
    title: t(`schoolLeaders.${id}Title`),
    text: t(`schoolLeaders.${id}Text`),
    src: tourImage(locale, screen),
    alt: t(`demo.steps.${screen}.alt`),
  }));
}

export type LeaderPriority = ReturnType<typeof leaderPriorities>[number];

/** The paperwork a school reviews: pages in the visitor's language, and two papers in English. */
export function schoolDocuments(locale: Locale) {
  const t = createTranslator(locale);
  const page = (path: string, title: string, text: string) => ({
    href: `/${locale}/${path}`,
    title,
    text,
    pdf: false,
  });
  return [
    page('privacy', t('legal.privacy.title'), t('schoolLeaders.docPrivacy')),
    page('trust', t('legal.trust.title'), t('schoolLeaders.docTrust')),
    page('ferpa', t('legal.ferpa.title'), t('schoolLeaders.docFerpa')),
    page('coppa', t('legal.coppa.title'), t('schoolLeaders.docCoppa')),
    page('ai-governance', t('legal.aiGovernance.title'), t('schoolLeaders.docAi')),
    page(
      'accessibility-report',
      t('legal.accessibility.reportShort'),
      t('schoolLeaders.docAccess'),
    ),
    {
      href: whitePaperPath,
      title: t('schoolLeaders.paperTitle'),
      text: t('schoolLeaders.paperText'),
      pdf: true,
    },
    {
      href: caseStudyPath,
      title: t('schoolLeaders.caseTitle'),
      text: t('schoolLeaders.caseText'),
      pdf: true,
    },
  ];
}
