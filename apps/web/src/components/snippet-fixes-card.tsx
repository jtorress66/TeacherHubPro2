import type { SnippetFix } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { decideSnippetFixAction } from '../app/_lib/seo-actions.ts';
import { SeoRefreshProgress, SuggestFixesForm } from './seo-forms.tsx';

/** Counts what a reader sees as one character, as the audit does. */
const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const lengthOf = (text: string) => [...characters.segment(text)].length;

function Text(props: {
  readonly label: string;
  readonly now: string;
  readonly suggested: string;
  readonly locale: Locale;
}) {
  const t = createTranslator(props.locale);
  const count = (text: string) => t('seo.suggested.characters', { count: lengthOf(text) });
  return (
    <div className="stack">
      <h4>{props.label}</h4>
      <dl className="stack">
        <div>
          <dt className="hint">
            {t('seo.suggested.now')} · {count(props.now)}
          </dt>
          <dd>{props.now === '' ? '—' : props.now}</dd>
        </div>
        <div>
          <dt className="hint">
            {t('seo.suggested.suggested')} · {count(props.suggested)}
          </dt>
          <dd>
            <strong>{props.suggested}</strong>
          </dd>
        </div>
      </dl>
    </div>
  );
}

function Fix(props: { readonly fix: SnippetFix; readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  const { fix } = props;
  const heading = `fix-${fix.id}`;
  return (
    <li className="card stack" aria-labelledby={heading}>
      <h3 id={heading}>{fix.path}</h3>
      <p className="hint">
        {fix.reasons.map((reason) => t(`seo.suggested.reason_${reason}`)).join(' · ')}
      </p>
      <Text
        label={t('seo.suggested.titleLabel')}
        now={fix.currentTitle}
        suggested={fix.title}
        locale={props.locale}
      />
      <Text
        label={t('seo.suggested.descriptionLabel')}
        now={fix.currentDescription}
        suggested={fix.description}
        locale={props.locale}
      />
      <p className="hint">{t('seo.suggested.why', { why: fix.why })}</p>
      <form action={decideSnippetFixAction} className="button-row">
        <input type="hidden" name="locale" value={props.locale} />
        <input type="hidden" name="fixId" value={fix.id} />
        <button type="submit" name="decision" value="use" className="button">
          {t('seo.suggested.use')}
        </button>
        <button type="submit" name="decision" value="dismiss" className="button secondary">
          {t('seo.suggested.dismiss')}
        </button>
      </form>
    </li>
  );
}

/**
 * The SEO agent's drafts: better search titles and descriptions for blog posts and free
 * resources, each used or dismissed by a super admin.
 */
export function SnippetFixesCard(props: {
  readonly fixes: readonly SnippetFix[];
  readonly drafting: boolean;
  readonly locale: Locale;
}) {
  const t = createTranslator(props.locale);
  return (
    <article className="card stack" aria-labelledby="suggested-fixes">
      <h2 id="suggested-fixes">{t('seo.suggested.title')}</h2>
      <p className="muted">{t('seo.suggested.intro')}</p>
      {props.drafting ? null : <SuggestFixesForm locale={props.locale} />}
      <SeoRefreshProgress
        locale={props.locale}
        refreshing={props.drafting}
        message={t('seo.suggested.drafting')}
      />
      {props.fixes.length === 0 ? (
        <p className="muted">{t('seo.suggested.none')}</p>
      ) : (
        <ul className="list" aria-label={t('seo.suggested.title')}>
          {props.fixes.map((fix) => (
            <Fix key={fix.id} fix={fix} locale={props.locale} />
          ))}
        </ul>
      )}
    </article>
  );
}
