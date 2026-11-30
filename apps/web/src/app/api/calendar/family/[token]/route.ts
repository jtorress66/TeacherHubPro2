import { isLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../../container.ts';
import {
  calendarHeaders,
  calendarToken,
  familyCalendarLabels,
} from '../../../../../server/calendar-feed.ts';

export const dynamic = 'force-dynamic';

const notFound = () =>
  new Response(null, { status: 404, headers: { 'X-Robots-Tag': 'noindex, nofollow' } });

/**
 * A family's school calendar (days with no school and events) behind their portal link, for
 * the calendar app on their phone. `?lang=` names the language of its entries.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const token = calendarToken((await params).token);
  if (token === null) return notFound();
  const lang = new URL(request.url).searchParams.get('lang');
  const calendar = await getAppContainer().readFamilyCalendar.execute({
    token,
    labels: familyCalendarLabels(isLocale(lang) ? lang : 'en'),
  });
  if (!calendar.ok) return notFound();
  return new Response(calendar.value.text, { headers: calendarHeaders });
}
