import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';
import { classTools } from '../server/class-tools.ts';

/** What a teacher does with a class, in named groups; the whole row opens the page. */
export function ClassTools(props: {
  readonly locale: Locale;
  readonly classPath: string;
  readonly has2: boolean;
}) {
  const t = createTranslator(props.locale);
  return (
    <nav className="class-tools" aria-label={t('classes.toolsLabel')}>
      {classTools(props.has2).map(({ id, tools }) => (
        <section key={id} className="card class-tool-group" aria-labelledby={`tools-${id}`}>
          <h2 id={`tools-${id}`}>{t(`classes.tools_${id}`)}</h2>
          <ul>
            {tools.map((tool) => {
              const hint = 'hint' in tool ? tool.hint : undefined;
              const hintId = `tool-${tool.path.replace('/', '-')}`;
              return (
                <li key={tool.path} className={tool.path === 'attendance' ? 'is-main' : undefined}>
                  <Link
                    href={`${props.classPath}/${tool.path}`}
                    aria-describedby={hint === undefined ? undefined : hintId}
                  >
                    {t(tool.label)}
                  </Link>
                  {hint === undefined ? null : <p id={hintId}>{t(hint)}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}
