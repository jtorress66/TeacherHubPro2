import type { AssignmentVersion } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { deleteVersionAction } from '../app/_lib/assignment-version-actions.ts';
import { RequestAdaptationForm } from './adaptation-forms.tsx';
import { Hidden } from './form-fields.tsx';

/**
 * Learning differences: the assignment's adapted versions (who sees each, and whether it is
 * paused because the original changed), and the form that drafts a new one.
 */
export function AssignmentVersions(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly assignmentId: string;
  readonly editable: boolean;
  readonly versions: readonly { readonly version: AssignmentVersion; readonly current: boolean }[];
  readonly nameOf: ReadonlyMap<string, string>;
  readonly outcome: 'saved' | 'deleted' | null;
}) {
  const t = createTranslator(props.locale);
  return (
    <section className="card stack" aria-labelledby="versions-heading">
      <h2 id="versions-heading">{t('skills.versionsTitle')}</h2>
      <p className="hint">{t('skills.versionsIntro')}</p>
      {props.outcome === null ? null : (
        <p role="status" className="notice">
          {t(props.outcome === 'saved' ? 'skills.versionsSaved' : 'skills.versionsDeleted')}
        </p>
      )}
      {props.versions.length === 0 ? (
        <p className="muted">{t('skills.versionsNone')}</p>
      ) : (
        <ul className="version-list">
          {props.versions.map(({ version, current }) => {
            const areas = version.areas
              .map((area) => t(`skills.supportArea_${area}`))
              .join(', ');
            const names = version.studentIds
              .map((id) => props.nameOf.get(id))
              .filter((name) => name !== undefined);
            return (
              <li
                key={version.id}
                className="stack-tight"
                data-state={current ? 'current' : 'paused'}
              >
                <strong>{t('skills.versionsFor', { areas })}</strong>
                <span>
                  {names.length === 0
                    ? t('skills.versionsNoStudents')
                    : t('skills.versionsStudents', { names: names.join('; ') })}
                </span>
                {current ? (
                  <span className="chip support-page-chip">{t('skills.versionsInUse')}</span>
                ) : (
                  <p className="notice">{t('skills.versionsPaused')}</p>
                )}
                {props.editable ? (
                  <form action={deleteVersionAction}>
                    <Hidden
                      values={{
                        locale: props.locale,
                        classId: props.classId,
                        assignmentId: props.assignmentId,
                        versionId: version.id,
                      }}
                    />
                    <button type="submit" className="button secondary small">
                      {t('skills.versionsDelete')}
                    </button>
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {props.editable ? (
        <RequestAdaptationForm
          locale={props.locale}
          classId={props.classId}
          assignmentId={props.assignmentId}
        />
      ) : null}
    </section>
  );
}
