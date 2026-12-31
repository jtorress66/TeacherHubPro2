import { sentences } from '../server/positioning.ts';

/** The site's headline, one sentence per line. Read aloud or copied, it is the same text. */
export const Statement = ({ text }: { readonly text: string }) =>
  sentences(text).map((sentence) => (
    <span key={sentence} className="statement-line">
      {sentence}
    </span>
  ));
