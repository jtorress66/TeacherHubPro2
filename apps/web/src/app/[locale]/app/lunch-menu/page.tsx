import type { Metadata } from 'next';
import Link from 'next/link';
import { addDays, localDateIn, parseLocalDate, schoolWeek } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { LunchDayItems } from '../../../../components/lunch-menu.tsx';
import { lunchDayName } from '../../../../server/lunch-display.ts';
import { LunchPdfForm, LunchWeekForm } from '../../../../components/lunch-forms.tsx';
import { formatDay } from '../../../../components/school-news.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { copyLastLunchWeekAction, removeLunchPdfAction } from '../../../_lib/lunch-actions.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('lunchMenu.title') };
}

type SearchParams = Promise<{ week?: string; copied?: string; removed?: string }>;

/**
 * The school's lunch menu, a week at a time. Everyone in the school sees it; whoever runs the
 * school types the week (or copies last week's) and uploads a menu PDF. Families see this week
 * and next week in their portal.
 */
export default async function LunchMenuPage(
  props: LocaleParams & { readonly searchParams: SearchParams },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const { week, copied, removed } = await props.searchParams;
  const today = localDateIn(new Date(), await teacherTimeZone());
  const asked = parseLocalDate('week', week ?? '');
  const found = await app.getLunchWeek.execute({
    actor: user,
    week: asked.ok ? asked.value : today,
  });
  if (!found.ok) return null;
  const { monday, days, pdf, canManage } = found.value;
  const dates = schoolWeek(monday);
  const base = `/${locale}/app/lunch-menu?week=`;

  return (
    <section className="stack">
      <h1>{t('lunchMenu.title')}</h1>
      <p>{t('lunchMenu.intro')}</p>
      {canManage ? null : <p className="muted">{t('lunchMenu.readOnly')}</p>}
      {copied === undefined ? null : (
        <p role="status" className="notice">
          {t(copied === '0' ? 'lunchMenu.copiedNone' : 'lunchMenu.copied')}
        </p>
      )}
      {removed === '1' ? (
        <p role="status" className="notice">
          {t('lunchMenu.pdfRemoved')}
        </p>
      ) : null}

      <section className="card stack" aria-labelledby="lunch-week-heading">
        <h2 id="lunch-week-heading">
          {t('lunchMenu.weekOf', { date: formatDay(monday, locale) })}
        </h2>
        <p className="lunch-weeks">
          <Link href={`${base}${addDays(monday, -7)}`}>{t('lunchMenu.previousWeek')}</Link> ·{' '}
          <Link href={`${base}${today}`}>{t('lunchMenu.thisWeek')}</Link> ·{' '}
          <Link href={`${base}${addDays(monday, 7)}`}>{t('lunchMenu.nextWeek')}</Link>
        </p>
        {canManage ? (
          <>
            <form action={copyLastLunchWeekAction}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="monday" value={monday} />
              <button type="submit" className="button secondary">
                {t('lunchMenu.copyLast')}
              </button>
            </form>
            {/* Another week, or a week just copied, starts the form again from its own lunches. */}
            <LunchWeekForm
              key={`${monday}-${copied ?? ''}`}
              locale={locale}
              monday={monday}
              dates={dates}
              dayNames={dates.map((date) => lunchDayName(date, locale))}
              days={days}
            />
          </>
        ) : days.length === 0 ? (
          <p className="muted">{t('lunchMenu.noLunch')}</p>
        ) : (
          <LunchDayItems days={days} locale={locale} label={t('lunchMenu.title')} />
        )}
      </section>

      <section className="card stack" aria-labelledby="lunch-pdf-heading">
        <h2 id="lunch-pdf-heading">{t('lunchMenu.pdfHeading')}</h2>
        {pdf === null ? (
          <p className="muted">{t('lunchMenu.noPdf')}</p>
        ) : (
          <p>
            {t('lunchMenu.pdfCurrent', { name: pdf.fileName })}{' '}
            <a href="/api/lunch-menu" target="_blank" rel="noopener">
              {t('lunchMenu.pdfOpen')}
            </a>
          </p>
        )}
        {canManage ? (
          <>
            <p className="hint">{t('lunchMenu.pdfHint')}</p>
            <LunchPdfForm locale={locale} />
            {pdf === null ? null : (
              <form action={removeLunchPdfAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="monday" value={monday} />
                <button type="submit" className="button secondary">
                  {t('lunchMenu.pdfRemove')}
                </button>
              </form>
            )}
          </>
        ) : null}
      </section>
    </section>
  );
}
