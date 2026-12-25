import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { CreateClassStep, NextStep } from '../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('familyMessages.title') };
}

/** The conversations with families this person may read, newest first, with new messages. */
export default async function MessagesPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const rows = await app.listFamilyConversations.execute({ actor: user });
  const classes = rows.length === 0 ? await app.listClasses.execute({ actor: user }) : [];
  const when = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <section className="stack">
      <h1>{t('familyMessages.title')}</h1>
      <p>{t('familyMessages.intro')}</p>
      <p className="muted">{t('familyMessages.oversight')}</p>
      {rows.length === 0 ? (
        classes.length === 0 ? (
          <CreateClassStep locale={locale} />
        ) : (
          <NextStep
            text={`${t('familyMessages.noConversations')} ${t('nextStep.messages')}`}
            actions={classes.map((cls) => ({
              href: `/${locale}/app/classes/${cls.id}/portal-links`,
              label: t('nextStep.familyLinks', { name: cls.name }),
            }))}
          />
        )
      ) : (
        <ul className="list" aria-label={t('familyMessages.title')}>
          {rows.map(({ student, className, last, unread }) => (
            <li key={student.id} data-testid="conversation">
              <Link href={`/${locale}/app/messages/${student.id}`}>
                {student.firstName} {student.lastName}
              </Link>{' '}
              <span className="hint">
                {className} · {when.format(last.sentAt)}
              </span>{' '}
              {unread === 0 ? null : (
                <span className="badge priority-high">
                  {t('familyMessages.newCount', { count: unread })}
                </span>
              )}
              <br />
              <span className="hint">{last.body.slice(0, 120)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
