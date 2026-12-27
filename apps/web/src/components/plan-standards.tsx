'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  isGradeLevel,
  standardDomains,
  type PlanWeekInput,
  type AssistantSubject,
  type PrSubject,
  type StandardDomain,
  type StandardSubject,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { StandardsOptions } from '../server/plan-standards-options.ts';
import { CategoryCodesPicker } from './category-codes-picker.tsx';
import { CcCodesPicker } from './cc-codes-picker.tsx';
import { CodesBox } from './codes-box.tsx';
import { TextArea, type Errors } from './form-fields.tsx';
import { Field } from './forms.tsx';
import {
  chooseGrade,
  chooseList,
  chosenOf,
  chooseSubject,
  domainsOf,
  gradesOf,
  listsOf,
  subjectsOf,
  type StandardsSelection,
} from './standards-selection.ts';

export interface PlanStandardsProps {
  readonly locale: Locale;
  /** The week's fields start with it, and it keeps the two weeks' controls apart. */
  readonly prefix: string;
  readonly week: PlanWeekInput;
  readonly errors: Errors;
  readonly options: StandardsOptions;
  /** Both weeks share one list, subject and grade. */
  readonly selection: StandardsSelection;
  readonly onSelect: (selection: StandardsSelection) => void;
  /** Hears what each box's codes say (see CodesBox). */
  readonly onTexts?: ComponentProps<typeof CodesBox>['onTexts'];
  /** The categories the chosen list has codes for; null offers every category's button. */
  readonly withCodes: ReadonlySet<StandardDomain> | null;
}

/** A grade, school level or course by name. Courses keep the name the state gives them. */
const gradeName = (
  t: ReturnType<typeof createTranslator>,
  choice: string,
  courses: Readonly<Record<string, string>> | undefined,
) => {
  const course = courses?.[choice];
  if (course !== undefined) return course;
  if (choice === 'intermediate' || choice === 'high') return t(`standards.level_${choice}`);
  return choice === 'K' ? t('drafts.grade_K') : choice;
};

/** A subject as its list calls it. */
export function nameOfSubject(
  t: ReturnType<typeof createTranslator>,
  list: StandardsSelection['list'],
  subject: string,
): string {
  if (list === 'pr') return t(`standards.pr_${subject as PrSubject}`);
  if (list === 'cc') return t(`planner.ccSubject_${subject as StandardSubject}`);
  return t(`assistant.subject_${subject as AssistantSubject}`);
}

/** The list, subject and grade the "Choose codes" buttons below show. */
export function ListChoice(
  props: Pick<PlanStandardsProps, 'locale' | 'prefix' | 'options' | 'selection' | 'onSelect'>,
) {
  const t = createTranslator(props.locale);
  const { selection, options, prefix, onSelect } = props;
  const allCourses: Readonly<Record<string, Readonly<Record<string, string>> | undefined>> =
    options.courses;
  const courses = allCourses[selection.list];
  const subjectName = (subject: string) => nameOfSubject(t, selection.list, subject);
  return (
    <div className="field-row">
      <div className="field">
        <label htmlFor={`${prefix}-list`}>{t('planner.standardsList')}</label>
        <select
          id={`${prefix}-list`}
          value={selection.list}
          onChange={(event) => {
            const list = listsOf(options).find((l) => l === event.target.value) ?? 'none';
            onSelect(chooseList(list, options));
          }}
        >
          {listsOf(options).map((list) => (
            <option key={list} value={list}>
              {list === 'own' ? options.ownName : t(`planner.list_${list}`)}
            </option>
          ))}
        </select>
      </div>
      {selection.list === 'none' ? null : (
        <>
          <div className="field">
            <label htmlFor={`${prefix}-subject`}>{t('planner.listSubject')}</label>
            <select
              id={`${prefix}-subject`}
              value={selection.subject ?? ''}
              onChange={(event) => {
                onSelect(chooseSubject(selection, event.target.value, options));
              }}
            >
              {selection.subject === null ? (
                <option value="">{t('planner.pickSubject')}</option>
              ) : null}
              {subjectsOf(selection, options).map((subject) => (
                <option key={subject} value={subject}>
                  {subjectName(subject)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${prefix}-grade`}>
              {t(courses === undefined ? 'planner.listGrade' : 'planner.listGradeOrCourse')}
            </label>
            <select
              id={`${prefix}-grade`}
              value={selection.grade ?? ''}
              onChange={(event) => {
                onSelect(chooseGrade(selection, event.target.value, options));
              }}
            >
              {selection.grade === null ? (
                <option value="">
                  {t(courses === undefined ? 'planner.pickGrade' : 'planner.pickGradeOrCourse')}
                </option>
              ) : null}
              {gradesOf(selection, options).map((choice) => (
                <option key={choice} value={choice}>
                  {gradeName(t, choice, courses)}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
    </div>
  );
}

/** Codes from another list: one closed line until the teacher wants it or it holds codes. */
function Extra(props: {
  readonly foldable: boolean;
  readonly summary: string;
  readonly inUse: boolean;
  readonly children: ReactNode;
}) {
  return (
    <details
      className={props.foldable ? 'plan-extra' : undefined}
      open={!props.foldable || props.inUse}
    >
      <summary hidden={!props.foldable}>{props.summary}</summary>
      <div className="stack">{props.children}</div>
    </details>
  );
}

function CategoryBoxes(props: PlanStandardsProps & { readonly onUsed: () => void }) {
  const t = createTranslator(props.locale);
  const { week, errors, selection, prefix } = props;
  const [used, setUsed] = useState<ReadonlySet<StandardDomain>>(
    new Set(standardDomains.filter((d) => (week.domainStandards?.[d] ?? []).length > 0)),
  );
  const domains = domainsOf(selection, props.options);
  // Math, Science and Social Studies have no categories, and a school's own list need not name
  // them: their box is named after the subject, and comes first.
  const general =
    selection.list === 'own' ||
    (selection.list !== 'none' && selection.list !== 'cc' && domains?.length === 1)
      ? selection.subject
      : null;
  const chosen = chosenOf(selection);
  const ordered =
    general === null
      ? standardDomains
      : (['other', ...standardDomains.filter((domain) => domain !== 'other')] as const);
  return ordered.map((domain) => {
    const id = `${prefix}.domain.${domain}`;
    const label =
      domain === 'other' && general !== null
        ? t('planner.subjectStandards', { subject: nameOfSubject(t, selection.list, general) })
        : t(`planner.domain_${domain}`);
    const error = errors?.[id];
    const initial = week.domainStandards?.[domain] ?? [];
    return (
      <CodesBox
        key={domain}
        initial={initial}
        described={props.options.described}
        onTexts={props.onTexts}
        // A subject shows only its own categories, and any other one that holds codes.
        hidden={
          domains !== null && !domains.includes(domain) && !used.has(domain) && error === undefined
        }
        onCodes={(codes) => {
          if (codes.length === 0) return;
          setUsed((before) => (before.has(domain) ? before : new Set([...before, domain])));
          props.onUsed();
        }}
      >
        <Field
          id={id}
          name={id}
          label={label}
          defaultValue={initial.join(', ')}
          error={error}
          code
        />
        {chosen === null ? null : (
          <CategoryCodesPicker
            locale={props.locale}
            selection={chosen}
            withCodes={props.withCodes}
            domain={domain}
            categoryLabel={
              domain === 'other' && general !== null
                ? nameOfSubject(t, selection.list, general)
                : label
            }
            inputId={id}
          />
        )}
      </CodesBox>
    );
  });
}

function CommonCoreBox(props: PlanStandardsProps & { readonly onUsed: () => void }) {
  const t = createTranslator(props.locale);
  const { selection, options, prefix } = props;
  const id = `${prefix}.standards`;
  const initial = props.week.standards ?? [];
  // A school level (Puerto Rico's middle and high school science) is not a Common Core grade.
  const picked = selection.list === 'none' ? null : selection.grade;
  const [startGrade] = [picked, options.places.cc?.grade, options.grade].flatMap((grade) =>
    typeof grade === 'string' && isGradeLevel(grade) ? [grade] : [],
  );
  return (
    <>
      <CodesBox
        className="stack"
        initial={initial}
        described={options.described}
        onTexts={props.onTexts}
        onCodes={(codes) => {
          if (codes.length > 0) props.onUsed();
        }}
      >
        <TextArea
          id={id}
          name={id}
          label={t('planner.standards')}
          hint={t('planner.standardsHint')}
          defaultValue={initial.join('\n')}
          error={props.errors?.[id]}
        />
        <CcCodesPicker
          locale={props.locale}
          inputId={id}
          // The Common Core list has its subject and grade above; as an extra it asks for its own.
          chosen={selection.list === 'cc' ? selection : null}
          startSubject={options.places.cc?.subject ?? null}
          startGrade={startGrade ?? null}
        />
      </CodesBox>
      <p>
        <a href={`/${props.locale}/app/standards?set=cc`} target="_blank" rel="noreferrer">
          {t('planner.browseStandards')}
        </a>
      </p>
    </>
  );
}

/**
 * A week's standards in one place: which list, subject and grade, then the codes with what each
 * one says. The plan's own list comes first; the other list's codes are one optional line.
 */
export function PlanStandards(props: PlanStandardsProps) {
  const t = createTranslator(props.locale);
  const { week, errors, selection, prefix } = props;
  const isCc = selection.list === 'cc';
  const [ccUsed, setCcUsed] = useState((week.standards ?? []).length > 0);
  const [typedUsed, setTypedUsed] = useState(
    Object.values(week.domainStandards ?? {}).some((codes) => codes.length > 0),
  );
  const hint =
    selection.list === 'none'
      ? t('planner.domainStandardsHint')
      : chosenOf(selection) === null
        ? t('planner.listPickFirst')
        : isCc
          ? null
          : t('planner.codesHint');
  const categories = (
    <Extra
      key="categories"
      foldable={isCc}
      summary={t('planner.categoriesAlso')}
      inUse={typedUsed || Object.keys(errors ?? {}).some((f) => f.startsWith(`${prefix}.domain.`))}
    >
      <CategoryBoxes
        {...props}
        onUsed={() => {
          setTypedUsed(true);
        }}
      />
    </Extra>
  );
  const commonCore = (
    <Extra
      key="common-core"
      foldable={!isCc}
      summary={t('planner.ccAlso')}
      inUse={ccUsed || errors?.[`${prefix}.standards`] !== undefined}
    >
      <CommonCoreBox
        {...props}
        onUsed={() => {
          setCcUsed(true);
        }}
      />
    </Extra>
  );
  return (
    <fieldset className="stack plan-standards">
      <legend>{t('planner.standardsHeading')}</legend>
      <ListChoice {...props} />
      {hint === null ? null : <p className="hint">{hint}</p>}
      {isCc ? [commonCore, categories] : [categories, commonCore]}
    </fieldset>
  );
}
