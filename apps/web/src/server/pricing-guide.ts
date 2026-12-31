import {
  picturesMonthlyAllowance,
  planCatalog,
  prepWeekTrialUses,
  sourcesMonthlyAllowance,
  trialAiUses,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { planName } from './plan-display.ts';

// What the Pricing page says beside the prices. Every number comes from the rules the app follows.

/** What changes between the plans: one text for each column. */
export function planDifferences(locale: Locale): readonly {
  readonly title: string;
  readonly cells: readonly string[];
}[] {
  const t = createTranslator(locale);
  const from = (id: 'school' | 'district') =>
    t('pricingGuide.teachersFrom', { count: planCatalog[id].minimumSeats });
  const schools = (one: string, many: string) => [one, many, many];
  return [
    {
      title: t('pricingGuide.teachers'),
      cells: [t('pricingGuide.teachersOne'), from('school'), from('district')],
    },
    {
      title: t('pricingGuide.pay'),
      cells: schools(t('pricingGuide.payEither'), t('pricingGuide.payYearly')),
    },
    {
      title: t('pricingGuide.manage'),
      cells: schools(t('pricingGuide.manageOne'), t('pricingGuide.manageMany')),
    },
    {
      title: t('pricingGuide.begin'),
      cells: schools(t('pricingGuide.beginOne'), t('pricingGuide.beginMany')),
    },
  ];
}

/** The comparison's columns. */
export const planColumns = (locale: Locale): readonly string[] => [
  createTranslator(locale)('pricingGuide.individual'),
  planName('school', locale),
  planName('district', locale),
];

const featureNumbers = ['1', '2', '3', '4', '5', '6', '7', '8'] as const;

/** The features every plan has. */
export const sharedFeatures = (locale: Locale): readonly string[] => {
  const t = createTranslator(locale);
  return featureNumbers.map((n) => t(`pricingGuide.f${n}`));
};

/** How much AI a trial, a paid plan and each month include. */
export function aiLimits(locale: Locale): readonly {
  readonly name: string;
  readonly values: readonly string[];
  readonly text: string;
}[] {
  const t = createTranslator(locale);
  return [
    {
      name: t('pricingGuide.aiTrialName'),
      values: [t('pricingGuide.aiTrialValue', { count: trialAiUses })],
      text: t('pricingGuide.aiTrialText', { week: prepWeekTrialUses }),
    },
    {
      name: t('pricingGuide.aiPaidName'),
      values: [t('pricingGuide.aiPaidValue')],
      text: t('pricingGuide.aiPaidText'),
    },
    {
      name: t('pricingGuide.aiMonthName'),
      values: [
        t('pricingGuide.aiPictures', { count: picturesMonthlyAllowance }),
        t('pricingGuide.aiSources', { count: sourcesMonthlyAllowance }),
      ],
      text: t('pricingGuide.aiMonthText'),
    },
  ];
}
