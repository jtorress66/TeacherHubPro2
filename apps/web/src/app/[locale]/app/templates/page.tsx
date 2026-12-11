import type { Metadata } from 'next';
import {
  filterStarters,
  gradeBands,
  starterGrades,
  starterSubjects,
  starterText,
  type GradeBand,
  type StarterSubject,
  type StarterTemplate,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../../../container.ts';
import { nextMonday } from '../../../../server/lesson-plan-display.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { deleteTemplateAction } from '../../../_lib/planner-actions.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<{ band?: string; subject?: string }>;
};

const isBand = (value: string | undefined): value is GradeBand =>
  (gradeBands as readonly (string | undefined)[]).includes(value);
const isSubject = (value: string | undefined): value is StarterSubject =>
  (starterSubjects as readonly (string | undefined)[]).includes(value);
const bandKeys = {
  'k-2': 'templates.band_k_2',
  '3-5': 'templates.band_3_5',
  '6-8': 'templates.band_6_8',
  '9-12': 'templates.band_9_12',
} as const satisfies Record<GradeBand, string>;

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** "Use template": opens a new plan from it, starting on the chosen date. */
function UseForm(props: {
  readonly locale: Locale;
  readonly source: 'starter' | 'template';
  readonly id: string;
  readonly start: string;
  readonly label: string;
}) {
  const t = createTranslator(props.locale);
  const inputId = `start-${props.source}-${props.id}`;
  return (
    <form action={`/${props.locale}/app/plans/new`} method="get" className="field-row">
      <input type="hidden" name={props.source} value={props.id} />
      <div className="field">
        <label htmlFor={inputId}>{t('templates.startOn')}</label>
        <input id={inputId} name="start" type="date" defaultValue={props.start} />
      </div>
      <button type="submit" className="button" aria-label={`${t('templates.use')}: ${props.label}`}>
        {t('templates.use')}
      </button>
    </form>
  );
}

function StarterCard(props: {
  readonly locale: Locale;
  readonly starter: StarterTemplate;
  readonly start: string;
}) {
  const t = createTranslator(props.locale);
  const text = starterText(props.starter, props.locale);
  return (
    <li className="card stack">
      <strong>{text.name}</strong>
      <span className="muted small">
        {t(`assistant.subject_${props.starter.subject}`)} ·{' '}
        {t('templates.grades', {
          grades:
            props.starter.grades[0] === 'K' && props.starter.grades.length === 1
              ? t('drafts.grade_K')
              : starterGrades(props.starter),
        })}
      </span>
      <p>{text.description}</p>
      <UseForm
        locale={props.locale}
        source="starter"
        id={props.starter.id}
        start={props.start}
        label={text.name}
      />
    </li>
  );
}

/** Filters for the starter list: grade band and subject, sent as a plain GET form. */
function StarterFilters(props: {
  readonly locale: Locale;
  readonly band: GradeBand | undefined;
  readonly subject: StarterSubject | undefined;
}) {
  const t = createTranslator(props.locale);
  return (
    <form method="get" className="field-row" aria-label={t('templates.filterTitle')}>
      <div className="field">
        <label htmlFor="band">{t('templates.filterGrades')}</label>
        <select id="band" name="band" defaultValue={props.band ?? ''}>
          <option value="">{t('templates.filterAll')}</option>
          {gradeBands.map((band) => (
            <option key={band} value={band}>
              {t(bandKeys[band])}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="subject">{t('templates.filterSubject')}</label>
        <select id="subject" name="subject" defaultValue={props.subject ?? ''}>
          <option value="">{t('templates.filterAll')}</option>
          {starterSubjects.map((subject) => (
            <option key={subject} value={subject}>
              {t(`assistant.subject_${subject}`)}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="button secondary">
        {t('templates.filterShow')}
      </button>
    </form>
  );
}

export default async function TemplatesPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const list = await app.listTemplates.execute({ actor: user });
  const start = nextMonday(app.today(await teacherTimeZone()));
  const search = await props.searchParams;
  const band = isBand(search.band) ? search.band : undefined;
  const subject = isSubject(search.subject) ? search.subject : undefined;
  const starters = filterStarters(list.starters, {
    ...(band === undefined ? {} : { band }),
    ...(subject === undefined ? {} : { subject }),
  });

  return (
    <section className="stack">
      <h1>{t('templates.title')}</h1>
      <p className="muted">{t('templates.intro')}</p>

      <h2>{t('templates.featured')}</h2>
      <ul className="card-list" data-testid="featured-template">
        <StarterCard locale={locale} starter={list.featured} start={start} />
      </ul>

      <h2>{t('templates.mine')}</h2>
      {list.own.length === 0 ? (
        <p className="muted">{t('templates.noneMine')}</p>
      ) : (
        <ul className="card-list">
          {list.own.map((template) => (
            <li key={template.id} className="card stack">
              <strong>{template.name}</strong>
              <span className="muted small">{t(`planner.kind_${template.body.kind}`)}</span>
              <UseForm
                locale={locale}
                source="template"
                id={template.id}
                start={start}
                label={template.name}
              />
              <form action={deleteTemplateAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="templateId" value={template.id} />
                <button type="submit" className="button secondary">
                  {t('templates.delete')}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <h2 id="starters-heading">{t('templates.starters')}</h2>
      <p className="muted">{t('templates.startersIntro')}</p>
      <StarterFilters locale={locale} band={band} subject={subject} />
      {starters.length === 0 ? (
        <p role="status">{t('templates.noneMatch')}</p>
      ) : (
        <ul
          className="card-list"
          data-testid="starter-templates"
          aria-labelledby="starters-heading"
        >
          {starters.map((starter) => (
            <StarterCard key={starter.id} locale={locale} starter={starter} start={start} />
          ))}
        </ul>
      )}
    </section>
  );
}
