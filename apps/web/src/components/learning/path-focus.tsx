import type { PathFocus } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/** Each kind of path wears the colour of the level it comes from. */
export const focusTone: Readonly<Record<PathFocus, string>> = {
  reteach: 'skill-reteach',
  practice: 'skill-practice',
  stretch: 'skill-demonstrated',
};

/**
 * TeacherHubPro 2.0: a skill path's kind (reteach, practice, stretch) and its standards, for
 * the teacher. Nothing for a path drafted the usual way.
 */
export function PathFocusChips(props: {
  readonly locale: Locale;
  readonly focus: PathFocus | null;
  readonly standards: readonly string[];
}) {
  if (props.focus === null) return null;
  const t = createTranslator(props.locale);
  return (
    <span className={`path-focus ${focusTone[props.focus]}`} data-testid="path-focus">
      <span className="level-badge">
        <span className="skill-swatch" aria-hidden="true" />
        {t(`skills.focus_${props.focus}`)}
      </span>
      {props.standards.map((code) => (
        <span key={code} className="standard-chip">
          {code}
        </span>
      ))}
    </span>
  );
}

/** The same for the student: a friendly name for the kind, and that it is practice only. */
export function StudentPathFocus(props: {
  readonly locale: Locale;
  readonly focus: PathFocus | null;
}) {
  const t = createTranslator(props.locale);
  return (
    <p className="path-focus-student">
      {props.focus === null ? null : (
        <span className={`level-badge ${focusTone[props.focus]}`} data-testid="path-focus">
          <span className="skill-swatch" aria-hidden="true" />
          {t(`skills.studentFocus_${props.focus}`)}
        </span>
      )}{' '}
      <span className="muted">{t('skills.practiceOnly')}</span>
    </p>
  );
}
