import type { StudentAssignmentView } from '@thp/application';
import {
  readingParts,
  type AnswerMark,
  type QuestionId,
  type StudentQuestion,
  type StudentTools,
} from '@thp/domain';
import { BoldText } from './bold-text.tsx';
import { createTranslator, type Locale, type Translate } from '@thp/i18n';
import { BreakReminder } from './break-reminder.tsx';
import { MathTools } from './math-tools.tsx';
import { ReadAloud } from './read-aloud.tsx';
import { StudentAnswerForm } from './student-forms.tsx';

const symbols: Readonly<Record<AnswerMark, string>> = { correct: '✓', incorrect: '✗' };

/** ✓ or ✗ beside each auto-scored question, once the teacher has confirmed the grade. */
function AnswerMarks(props: {
  readonly questions: readonly StudentQuestion[];
  readonly marks: Readonly<Record<QuestionId, AnswerMark>>;
  readonly t: Translate;
}) {
  const marked = props.questions.flatMap((question) => {
    const mark = props.marks[question.id];
    return mark === undefined ? [] : [{ question, mark }];
  });
  if (marked.length === 0) return null;
  return (
    <section className="stack" aria-labelledby="marks-heading">
      <h2 id="marks-heading">{props.t('student.yourAnswers')}</h2>
      <ol className="list" data-testid="answer-marks">
        {marked.map(({ question, mark }) => (
          <li key={question.id}>
            <BoldText text={question.prompt} />{' '}
            <span className={`mark mark-${mark}`}>
              <span aria-hidden="true">{symbols[mark]}</span> {props.t(`grading.${mark}`)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * One assignment as a student sees it: instructions, files, the questions to answer (without
 * answers) or, once handed in, when, and the grade, comment and ✓/✗ marks the teacher confirmed.
 */
export function StudentAssignment(props: {
  readonly locale: Locale;
  readonly view: StudentAssignmentView;
  /** The student's link token; null for a student let in by a pass. */
  readonly token: string | null;
  /** Where each file opens. */
  readonly fileHref: (fileId: string) => string;
  /** Shown after the instructions: a real-world project's steps, materials and rubric. */
  readonly brief?: React.ReactNode;
  /** The tools the student's supports open; none outside the 2.0 preview. */
  readonly tools?: StudentTools | null;
}) {
  const { locale, view, token } = props;
  const t = createTranslator(locale);
  const { assignment, questions, attachments, submission } = view;
  const tools = props.tools ?? null;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  return (
    <>
      <h1>{assignment.title}</h1>
      {assignment.instructions === null ? null : (
        <div className="stack">
          <p id="assignment-instructions">
            {readingParts(assignment.instructions).map((sentence, index) => (
              <span key={index} data-read-part={`s${String(index)}`}>
                <BoldText text={sentence} />{' '}
              </span>
            ))}
          </p>
          <p>
            <ReadAloud
              locale={locale}
              language={locale}
              text={assignment.instructions}
              parts={readingParts(assignment.instructions).map((sentence, index) => ({
                key: `s${String(index)}`,
                text: sentence,
              }))}
              scopeId="assignment-instructions"
              context={t('student.listenInstructions')}
            />
          </p>
        </div>
      )}
      {props.brief}
      {tools !== null && (tools.calculator || tools.numberLine || tools.timesTable) ? (
        <MathTools
          locale={locale}
          calculator={tools.calculator}
          numberLine={tools.numberLine}
          timesTable={tools.timesTable}
        />
      ) : null}
      {tools?.breaks === true && submission === null ? <BreakReminder locale={locale} /> : null}
      {attachments.length === 0 ? null : (
        <section className="stack" aria-labelledby="files-heading">
          <h2 id="files-heading">{t('student.files')}</h2>
          <ul className="list">
            {attachments.map((file) => (
              <li key={file.id}>
                <a href={props.fileHref(file.id)}>{file.name}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {submission === null ? (
        questions.length === 0 ? null : (
          <StudentAnswerForm
            locale={locale}
            token={token}
            assignmentId={assignment.id}
            questions={questions}
            tools={
              tools === null
                ? undefined
                : { oneAtATime: tools.oneAtATime, spokenAnswers: tools.spokenAnswers }
            }
          />
        )
      ) : (
        <div className="stack">
          <p role="status" className="notice">
            {t('student.submitted', { date: day.format(submission.submittedAt) })}
          </p>
          {submission.late ? <p className="muted">{t('student.late')}</p> : null}
          {submission.finalScore === null ? null : (
            <p>
              <strong>
                {t('student.grade', { score: submission.finalScore, max: submission.maxPoints })}
              </strong>
            </p>
          )}
          {submission.comment === null ? null : (
            <section className="card stack" aria-labelledby="comment-heading">
              <h2 id="comment-heading">{t('student.teacherComment')}</h2>
              <p className="pre-line" data-testid="teacher-comment">
                {submission.comment}
              </p>
            </section>
          )}
          <AnswerMarks questions={questions} marks={submission.marks} t={t} />
        </div>
      )}
    </>
  );
}
