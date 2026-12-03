import type { MessageKey } from '@thp/i18n';
import type { FreeToolSlug } from '../../../../server/marketing-pages.ts';

/** Each free tool's words: its name, summary, introduction, closing invitation and search text. */
export const freeToolText: Readonly<
  Record<
    FreeToolSlug,
    {
      readonly name: MessageKey;
      readonly summary: MessageKey;
      readonly intro: MessageKey;
      readonly cta: MessageKey;
      readonly metaTitle: MessageKey;
      readonly metaDescription: MessageKey;
      /** Questions teachers ask, each with its answer, shown below the tool. */
      readonly faq: readonly (readonly [question: MessageKey, answer: MessageKey])[];
    }
  >
> = {
  'grade-calculator': {
    name: 'marketing.freeTools.gradeName',
    summary: 'marketing.freeTools.gradeSummary',
    intro: 'marketing.freeTools.gradeIntro',
    cta: 'marketing.freeTools.gradeCta',
    metaTitle: 'marketing.freeTools.gradeMetaTitle',
    metaDescription: 'marketing.freeTools.gradeMetaDescription',
    faq: [
      ['marketing.freeTools.gradeFaq1Q', 'marketing.freeTools.gradeFaq1A'],
      ['marketing.freeTools.gradeFaq2Q', 'marketing.freeTools.gradeFaq2A'],
      ['marketing.freeTools.gradeFaq3Q', 'marketing.freeTools.gradeFaq3A'],
    ],
  },
  'group-maker': {
    name: 'marketing.freeTools.groupName',
    summary: 'marketing.freeTools.groupSummary',
    intro: 'marketing.freeTools.groupIntro',
    cta: 'marketing.freeTools.groupCta',
    metaTitle: 'marketing.freeTools.groupMetaTitle',
    metaDescription: 'marketing.freeTools.groupMetaDescription',
    faq: [
      ['marketing.freeTools.groupFaq1Q', 'marketing.freeTools.groupFaq1A'],
      ['marketing.freeTools.groupFaq2Q', 'marketing.freeTools.groupFaq2A'],
      ['marketing.freeTools.groupFaq3Q', 'marketing.freeTools.groupFaq3A'],
    ],
  },
  'rubric-maker': {
    name: 'marketing.freeTools.rubricName',
    summary: 'marketing.freeTools.rubricSummary',
    intro: 'marketing.freeTools.rubricIntro',
    cta: 'marketing.freeTools.rubricCta',
    metaTitle: 'marketing.freeTools.rubricMetaTitle',
    metaDescription: 'marketing.freeTools.rubricMetaDescription',
    faq: [
      ['marketing.freeTools.rubricFaq1Q', 'marketing.freeTools.rubricFaq1A'],
      ['marketing.freeTools.rubricFaq2Q', 'marketing.freeTools.rubricFaq2A'],
      ['marketing.freeTools.rubricFaq3Q', 'marketing.freeTools.rubricFaq3A'],
    ],
  },
};
