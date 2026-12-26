import { boldParts } from '@thp/domain';

/** A question's words with its key words in bold, as an adapted version marks them. */
export function BoldText({ text }: { readonly text: string }) {
  return (
    <>
      {boldParts(text).map((part, index) =>
        part.bold ? <strong key={index}>{part.text}</strong> : part.text,
      )}
    </>
  );
}
