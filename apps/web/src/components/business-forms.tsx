'use client';

import { useActionState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { requestBriefAction, type BriefRequestState } from '../app/_lib/business-actions.ts';
import { Submit } from './forms.tsx';

const initial: BriefRequestState = {};

/** "Write today's brief now": the worker picks it up within a minute or so. */
export function WriteBriefForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(requestBriefAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('businessAssistant.writeNow')}>
      <input type="hidden" name="locale" value={locale} />
      <div className="button-row">
        <Submit label={t('businessAssistant.writeNow')} />
      </div>
      {state.outcome === undefined ? null : (
        <p role="status" className="notice">
          {t(`businessAssistant.${state.outcome === 'over_budget' ? 'overBudget' : state.outcome}`)}
        </p>
      )}
    </form>
  );
}
