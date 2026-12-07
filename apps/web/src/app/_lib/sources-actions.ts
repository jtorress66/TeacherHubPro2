'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { GenerationId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { requireUser } from './auth.ts';

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

/** "Add sources (optional)": at once when found before for the topic, or within a minute. */
export async function requestSourcesAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const id = data.get('generationId');
  if (typeof id !== 'string') return;
  const page = `/${locale}/app/assistant/${id}`;
  const asked = await getAppContainer().requestGenerationSources.execute({
    actor: user,
    generationId: id as GenerationId,
  });
  revalidatePath(page);
  if (!asked.ok && asked.error.code === 'sources_limit') redirect(`${page}?sources=limit`);
}
