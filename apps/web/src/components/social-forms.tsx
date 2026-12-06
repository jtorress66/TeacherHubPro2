'use client';

import { useActionState, useState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';
import { draftSocialPostsAction, type SocialDraftState } from '../app/_lib/social-actions.ts';
import { Submit } from './forms.tsx';

const initial: SocialDraftState = {};

/** "Draft now": the assistant drafts this week's social posts. */
export function DraftSocialForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(draftSocialPostsAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('social.draftNow')}>
      <input type="hidden" name="locale" value={locale} />
      <div className="button-row">
        <Submit label={t('social.draftNow')} />
      </div>
      {state.outcome === 'started' ? (
        <p role="status" className="notice">
          {t('social.started')}
        </p>
      ) : null}
      {state.outcome === 'over_budget' ? (
        <p role="alert" className="notice">
          {t('social.overBudget')}
        </p>
      ) : null}
    </form>
  );
}

/** Copies a post's text with its link, ready to paste into the network. */
export function CopyPostButton(props: { readonly locale: Locale; readonly text: string }) {
  const t = createTranslator(props.locale);
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="button"
      onClick={() => {
        void navigator.clipboard.writeText(props.text).then(() => {
          setCopied(true);
        });
      }}
    >
      {copied ? t('social.copied') : t('social.copy')}
    </button>
  );
}
