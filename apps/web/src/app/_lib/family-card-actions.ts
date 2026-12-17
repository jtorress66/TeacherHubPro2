'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ClassId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import {
  familyCardEdits,
  familyCardIntent,
  translationEdits,
} from '../../server/family-card-form.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** The class and standard a family card form names, and the page that shows its card. */
function cardOf(data: FormData, locale: Locale) {
  const classId = text(data, 'classId') as ClassId;
  const standard = text(data, 'standard');
  const page = `/${locale}/app/classes/${classId}/skills/family?standard=${encodeURIComponent(standard)}`;
  return { classId, standard, page };
}

const localeOf = (data: FormData): Locale => {
  const raw = data.get('locale');
  return isLocale(raw) ? raw : 'en';
};

/** Asks the AI for a family card (or a new draft of one); opens the page that waits for it. */
export async function draftFamilyCardAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const { classId, standard, page } = cardOf(data, locale);
  const job = await getAppContainer().requestFamilyCard.execute({ actor: user, classId, standard });
  if (!job.ok) return rejectedForm(job.error, locale, data);
  redirect(`${page}&job=${job.value.id}`);
}

/**
 * Saves the card as the teacher edited it (and their checks of its translations), then does what
 * the pressed button asks: translate it, share it with families or stop sharing it.
 */
export async function familyCardAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const { classId, standard, page } = cardOf(data, locale);
  const ref = { actor: user, classId, standard };
  const saved = await app.updateFamilyCard.execute({
    ...ref,
    edits: familyCardEdits(data),
    translations: translationEdits(data),
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  const intent = familyCardIntent(data);
  const next =
    intent === 'translate'
      ? await app.requestFamilyCardTranslations.execute(ref)
      : intent === 'share'
        ? await app.shareFamilyCard.execute(ref)
        : intent === 'stop'
          ? await app.stopSharingFamilyCard.execute(ref)
          : saved;
  if (!next.ok) return rejectedForm(next.error, locale, data);
  revalidatePath(`/${locale}/app/classes/${classId}/skills`);
  redirect(`${page}&done=${intent}`);
}
