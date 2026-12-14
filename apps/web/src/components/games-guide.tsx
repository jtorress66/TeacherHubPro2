import type { ReactNode } from 'react';
import { createTranslator, type Locale, type MessageKey } from '@thp/i18n';
import { tourImage, tourScreens, tourSteps } from '../server/demo-tour.ts';
import { modeRows, type GuideBlock, type GuideSection } from '../server/games-guide.ts';
import { TableScroll } from './table-scroll.tsx';

type T = ReturnType<typeof createTranslator>;

/** A key under `gamesGuide.` in the catalogs. */
export const guideKey = (key: string): MessageKey => `gamesGuide.${key}` as MessageKey;

/** The game modes: what students do, what you write, practice and live, one row each. */
export function ModesTable({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const yesNo = (value: boolean) => t(guideKey(value ? 'yes' : 'no'));
  return (
    <TableScroll>
      <table className="table guide-modes" aria-label={t(guideKey('modesTitle'))}>
        <thead>
          <tr>
            <th scope="col">{t(guideKey('modeCol'))}</th>
            <th scope="col">{t(guideKey('doesCol'))}</th>
            <th scope="col">{t(guideKey('writeCol'))}</th>
            <th scope="col">{t(guideKey('practiseCol'))}</th>
            <th scope="col">{t(guideKey('liveCol'))}</th>
          </tr>
        </thead>
        <tbody>
          {modeRows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{t(`gameModes.${row.id}`)}</th>
              <td>{t(guideKey(`mode_${row.id}`))}</td>
              <td>{t(`games.kind_${row.kind}`)}</td>
              <td>{yesNo(row.practise)}</td>
              <td>{yesNo(row.live)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}

function Picture({ locale, t, step }: { locale: Locale; t: T; step: string }) {
  const found = tourSteps.find((s) => s.id === step);
  if (found === undefined) return null;
  const screen = tourScreens[found.device];
  return (
    <figure className={`guide-shot guide-shot-${found.device}`}>
      <img
        src={tourImage(locale, found.id)}
        alt={t(`demo.steps.${found.id}.alt`)}
        width={screen.width}
        height={screen.height}
        loading="lazy"
      />
    </figure>
  );
}

type BlockOf<K extends GuideBlock['kind']> = Extract<GuideBlock, { readonly kind: K }>;
type Render<K extends GuideBlock['kind']> = (
  block: BlockOf<K>,
  context: { readonly locale: Locale; readonly t: T },
) => ReactNode;

/** How each kind of block is shown. A new kind is a new entry. */
const renderers: { readonly [K in GuideBlock['kind']]: Render<K> } = {
  text: (block, { t }) => <p>{t(guideKey(block.key))}</p>,
  list: (block, { t }) => (
    <ul className="guide-list">
      {block.keys.map((key) => (
        <li key={key}>{t(guideKey(key))}</li>
      ))}
    </ul>
  ),
  steps: (block, { t }) => (
    <ol className="m-numbered">
      {block.keys.map((key) => (
        <li key={key}>{t(guideKey(key))}</li>
      ))}
    </ol>
  ),
  picture: (block, { locale, t }) => <Picture locale={locale} t={t} step={block.step} />,
  modes: (_block, { locale }) => <ModesTable locale={locale} />,
  faq: (block, { t }) => (
    <div className="m-faq">
      {Array.from({ length: block.count }, (_, index) => {
        const n = String(index + 1);
        return (
          <details key={n}>
            <summary>{t(guideKey(`q${n}`))}</summary>
            <p>{t(guideKey(`a${n}`))}</p>
          </details>
        );
      })}
    </div>
  ),
};

const renderBlock = (block: GuideBlock, context: { readonly locale: Locale; readonly t: T }) =>
  (renderers[block.kind] as Render<GuideBlock['kind']>)(block, context);

/** One section of the guide, with its heading and blocks. */
export function GuideSectionView(props: {
  readonly locale: Locale;
  readonly section: GuideSection;
}) {
  const t = createTranslator(props.locale);
  const { section } = props;
  return (
    <section
      className="m-section guide-section"
      id={section.id}
      aria-labelledby={`${section.id}-heading`}
    >
      <h2 id={`${section.id}-heading`}>{t(guideKey(`${section.id}Title`))}</h2>
      {section.blocks.map((block, index) => (
        <div key={index}>{renderBlock(block, { locale: props.locale, t })}</div>
      ))}
    </section>
  );
}
