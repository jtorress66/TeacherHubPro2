import Link from 'next/link';
import type { PathFocus } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { PathFocusChips } from './path-focus.tsx';

export interface PracticePath {
  readonly id: string;
  readonly title: string;
  readonly focus: PathFocus | null;
  readonly standards: readonly string[];
  readonly done: number;
  readonly total: number;
  readonly average: number | null;
}

/**
 * TeacherHubPro 2.0, on the learning profile: the student's learning paths with their progress,
 * kept apart from the levels because paths are practice and never change one.
 */
export function PracticePaths(props: {
  readonly locale: Locale;
  readonly paths: readonly PracticePath[];
}) {
  const { locale, paths } = props;
  const t = createTranslator(locale);
  return (
    <section className="card stack profile-card" aria-labelledby="practice-heading">
      <h2 id="practice-heading">{t('skills.practiceTitle')}</h2>
      <p className="hint">{t('skills.practiceHint')}</p>
      {paths.length === 0 ? (
        <p className="muted">{t('skills.practiceNone')}</p>
      ) : (
        <ul className="practice-paths" aria-label={t('skills.practiceTitle')}>
          {paths.map((path) => (
            <li key={path.id} className="practice-path" data-testid="practice-path">
              <span className="practice-path-head">
                <Link href={`/${locale}/app/learning/${path.id}`}>{path.title}</Link>
                <PathFocusChips locale={locale} focus={path.focus} standards={path.standards} />
              </span>
              <span className="practice-path-bar">
                <progress
                  max={path.total}
                  value={path.done}
                  aria-label={t('learning.lessonsOf', { done: path.done, total: path.total })}
                />
                <span className="muted">
                  {t('learning.lessonsOf', { done: path.done, total: path.total })}
                  {path.average === null ? null : ` · ${String(path.average)}%`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
