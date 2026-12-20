import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import type { ReactNode } from 'react';
import { ReadingTools } from '../../../../components/reading-tools.tsx';
import { getAppContainer } from '../../../../container.ts';
import { choicesFrom } from '../../../../server/reading-choices.ts';
import { localeFrom } from '../../locale-param.ts';

/**
 * Every page a student opens from their link: in a school in the 2.0 preview, with the reading
 * tools their teacher's supports start them with, which they can change on their own device.
 */
export default async function StudentLinkLayout(props: {
  readonly params: Promise<{ locale: string; token: string }>;
  readonly children: ReactNode;
}) {
  const locale = await localeFrom(props);
  const { token } = await props.params;
  const tools = await getAppContainer().getStudentTools.execute({ key: { token } });
  if (!tools.ok || tools.value === null) return props.children;
  return (
    <ReadingTools locale={locale} start={choicesFrom(tools.value.display)}>
      {props.children}
    </ReadingTools>
  );
}
