import { pilotGoalKinds, type PilotClass, type PilotMeasure } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { pilotChange, pilotValue } from '../server/pilot-view.ts';
import { TableScroll } from './table-scroll.tsx';

/** Each goal before and after (or so far), the change and the target. Counts only. */
export function PilotMeasures(props: {
  readonly locale: Locale;
  readonly measures: readonly PilotMeasure[];
  /** "So far" while the pilot runs; "After" once it has finished. */
  readonly finished: boolean;
  readonly labelledBy: string;
}) {
  const { locale, measures, finished } = props;
  const t = createTranslator(locale);
  return (
    <>
      <TableScroll>
        <table className="roster pilot-measures" aria-labelledby={props.labelledBy}>
          <thead>
            <tr>
              <th scope="col">{t('skills.pilotGoal')}</th>
              <th scope="col">{t('skills.pilotBefore')}</th>
              <th scope="col">{finished ? t('skills.pilotAfter') : t('skills.pilotSoFar')}</th>
              <th scope="col">{t('skills.pilotChange')}</th>
              <th scope="col">{t('skills.pilotTarget')}</th>
              <th scope="col">{t('skills.pilotMet')}</th>
            </tr>
          </thead>
          <tbody>
            {measures.map((m) => (
              <tr key={m.kind} data-testid={`pilot-measure-${m.kind}`}>
                <th scope="row">{t(`skills.pilotGoal_${m.kind}`)}</th>
                <td>{pilotValue(m.kind, m.before, locale, t)}</td>
                <td>
                  <strong>{pilotValue(m.kind, m.after, locale, t)}</strong>
                </td>
                <td
                  className={
                    m.change === null || m.change === 0
                      ? undefined
                      : m.change > 0
                        ? 'pilot-up'
                        : 'pilot-down'
                  }
                >
                  {pilotChange(m.kind, m.change, locale, t)}
                </td>
                <td>{pilotValue(m.kind, m.target, locale, t)}</td>
                <td>
                  {m.met === null ? (
                    '—'
                  ) : (
                    <span className={m.met ? 'badge pilot-met' : 'badge pilot-not-met'}>
                      {m.met ? t('skills.pilotMet_yes') : t('skills.pilotMet_no')}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <p className="hint">{t('skills.pilotDash')}</p>
    </>
  );
}

/** The classes taking part and their teachers. */
export function PilotClasses(props: {
  readonly locale: Locale;
  readonly classes: readonly PilotClass[];
  readonly all: boolean;
}) {
  const t = createTranslator(props.locale);
  return (
    <section className="stack" aria-labelledby="pilot-classes-heading">
      <h3 id="pilot-classes-heading">
        {t('skills.pilotClassesTitle')}
        {props.all ? ` · ${t('skills.pilotClassesAll')}` : ''}
      </h3>
      <TableScroll>
        <table className="roster" aria-labelledby="pilot-classes-heading">
          <thead>
            <tr>
              <th scope="col">{t('skills.pilotClassName')}</th>
              <th scope="col">{t('skills.pilotClassTeacher')}</th>
            </tr>
          </thead>
          <tbody>
            {props.classes.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.teacher}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}

/** How each goal is measured, so nobody has to guess what a number means. */
export function PilotGoalGuide(props: { readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  return (
    <section className="card stack" aria-labelledby="pilot-how-heading">
      <h2 id="pilot-how-heading">{t('skills.pilotHowTitle')}</h2>
      <dl className="pilot-how">
        {pilotGoalKinds.map((kind) => (
          <div key={kind}>
            <dt>{t(`skills.pilotGoal_${kind}`)}</dt>
            <dd>{t(`skills.pilotGoalHow_${kind}`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
