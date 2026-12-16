import type { StandardInfo } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { saveQuestionTagsAction } from '../app/_lib/assignment-standards-actions.ts';
import type { QuestionTagsProblem } from '../server/assignment-standards-form.ts';
import { SuggestStandardsForm } from './suggest-standards-form.tsx';

interface TaggedQuestion {
  readonly id: string;
  readonly prompt: string;
  readonly standards: readonly string[];
}

interface Props {
  readonly locale: Locale;
  readonly classId: string;
  readonly assignmentId: string;
  readonly questions: readonly TaggedQuestion[];
  /** The assignment's standards: the boxes each question can tick. */
  readonly standards: readonly StandardInfo[];
  readonly saved: boolean;
  readonly problem: QuestionTagsProblem | null;
}

const problemKeys = {
  tooMany: 'standards.questionTagsTooMany',
  invalid: 'standards.questionTagsInvalid',
} as const;

/** TeacherHubPro 2.0: the standards each question tests, ticked from the assignment's own. */
export function QuestionStandards(props: Props) {
  const t = createTranslator(props.locale);
  return (
    <section className="card stack" aria-labelledby="question-standards-heading">
      <p className="muted">{t('superAdmin.previewHeading')}</p>
      <h2 id="question-standards-heading">{t('standards.questionTagsTitle')}</h2>
      <p>{t('standards.questionTagsHint')}</p>
      {props.saved ? <p role="status">{t('standards.questionTagsSaved')}</p> : null}
      {props.problem === null ? null : (
        <p role="alert" className="notice">
          {t(problemKeys[props.problem])}
        </p>
      )}
      {props.standards.length === 0 ? (
        <p className="muted">{t('standards.questionTagsNoStandards')}</p>
      ) : (
        <SuggestStandardsForm
          locale={props.locale}
          classId={props.classId}
          assignmentId={props.assignmentId}
        />
      )}
      <form action={saveQuestionTagsAction} className="stack">
        <input type="hidden" name="locale" value={props.locale} />
        <input type="hidden" name="classId" value={props.classId} />
        <input type="hidden" name="assignmentId" value={props.assignmentId} />
        {props.questions.map((question, index) => {
          const ticked = new Set(question.standards);
          return (
            <fieldset key={question.id} className="stack">
              <legend>{t('questions.question', { number: index + 1 })}</legend>
              <p className="muted">{question.prompt}</p>
              <input type="hidden" name="question" value={question.id} />
              {props.standards.map((info) => (
                <label key={info.code} className="checkbox">
                  <input
                    type="checkbox"
                    name={`tag.${question.id}`}
                    value={info.code}
                    defaultChecked={ticked.has(info.code)}
                  />{' '}
                  {info.code}
                  {info.description === null ? null : (
                    <span className="muted"> · {info.description}</span>
                  )}
                </label>
              ))}
              <div className="field">
                <label htmlFor={`typed-${question.id}`}>
                  {t('standards.questionTagsTyped', { number: index + 1 })}
                </label>
                <input
                  id={`typed-${question.id}`}
                  name={`typed.${question.id}`}
                  autoComplete="off"
                />
              </div>
            </fieldset>
          );
        })}
        <p>
          <button type="submit" className="button">
            {t('standards.questionTagsSave')}
          </button>
        </p>
      </form>
    </section>
  );
}
