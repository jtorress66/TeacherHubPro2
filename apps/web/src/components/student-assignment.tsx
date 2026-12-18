import type { StudentAssignmentView } from '@thp/application';
import type { AnswerMark, QuestionId, StudentQuestion } from '@thp/domain';
import { createTranslator, type Locale, type Translate } from '@thp/i18n';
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
            {question.prompt}{' '}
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
}) {
  const { locale, view, token } = props;
  const t = createTranslator(locale);
  const { assignment, questions, attachments, submission } = view;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  return (
    <>
      <h1>{assignment.title}</h1>
      {assignment.instructions === null ? null : (
        <div className="stack">
          <p>{assignment.instructions}</p>
          <p>
            <ReadAloud
              locale={locale}
              language={locale}
              text={assignment.instructions}
              context={t('student.listenInstructions')}
            />
          </p>
        </div>
      )}
      {props.brief}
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
