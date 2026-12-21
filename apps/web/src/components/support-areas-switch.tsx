import { materialSupportAreas } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/**
 * "Learning supports" next to the ESL switch: the AI also builds support for these areas of need
 * into the material. Needs, never conditions; nothing about a student is sent.
 */
export function SupportAreasSwitch(props: {
  readonly locale: Locale;
  readonly chosen: readonly string[];
}) {
  const t = createTranslator(props.locale);
  return (
    <fieldset className="support-switch stack-tight" aria-describedby="support-switch-help">
      <legend>{t('skills.materialSupports')}</legend>
      <p id="support-switch-help" className="hint">
        {t('skills.materialSupportsHelp')}
      </p>
      <div className="support-switch-options">
        {materialSupportAreas.map((area) => (
          <label key={area} className="support-option">
            <input
              type="checkbox"
              name="supports"
              value={area}
              defaultChecked={props.chosen.includes(area)}
              aria-labelledby={`support-switch-${area}`}
              aria-describedby={`support-switch-${area}-hint`}
            />
            <span className="stack-tight">
              <span id={`support-switch-${area}`} className="support-name">
                {t(`skills.supportArea_${area}`)}
              </span>
              <span id={`support-switch-${area}-hint`} className="hint small">
                {t(`skills.materialSupport_${area}`)}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * On AI work made for each student (learning paths): build in that student's own learning-support
 * areas. On by default; the teacher can turn it off. Only the areas reach the AI.
 */
export function StudentSupportsSwitch(props: {
  readonly locale: Locale;
  readonly defaultChecked: boolean;
}) {
  const t = createTranslator(props.locale);
  return (
    <div className="support-switch stack-tight">
      <label className="checkbox support-name">
        <input
          type="checkbox"
          name="studentSupports"
          defaultChecked={props.defaultChecked}
          aria-describedby="student-supports-help"
        />{' '}
        {t('learning.studentSupports')}
      </label>
      <p id="student-supports-help" className="hint">
        {t('learning.studentSupportsHelp')}
      </p>
    </div>
  );
}
