import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';

/** What an empty page says: why it is empty, and the buttons that fill it. Never a dead end. */
export function NextStep(props: {
  readonly text: string;
  readonly actions: readonly { readonly href: string; readonly label: string }[];
}) {
  return (
    <div className="card next-step" data-testid="next-step">
      <p>{props.text}</p>
      {props.actions.length === 0 ? null : (
        <p className="actions">
          {props.actions.map(({ href, label }, i) => (
            <Link key={href} href={href} className={i === 0 ? 'button' : 'button secondary'}>
              {label}
            </Link>
          ))}
        </p>
      )}
    </div>
  );
}

/** For a page that needs a class first. `text` says what the class is for there. */
export function CreateClassStep(props: { readonly locale: Locale; readonly text?: string }) {
  const t = createTranslator(props.locale);
  return (
    <NextStep
      text={props.text ?? t('nextStep.noClasses')}
      actions={[
        { href: `/${props.locale}/app/classes#new-class`, label: t('onboarding.firstClass') },
      ]}
    />
  );
}

/** For a class's page that needs students first; an archived class cannot take any. */
export function AddStudentsStep(props: {
  readonly locale: Locale;
  readonly classId: string;
  readonly archived?: boolean;
  readonly text?: string;
}) {
  const t = createTranslator(props.locale);
  return (
    <NextStep
      text={props.text ?? t('nextStep.noStudents')}
      actions={
        props.archived === true
          ? []
          : [
              {
                href: `/${props.locale}/app/classes/${props.classId}#add-students`,
                label: t('classes.addStudents'),
              },
            ]
      }
    />
  );
}
