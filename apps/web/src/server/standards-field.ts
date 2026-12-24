/** The standards list and course chosen on an AI form; each left out when blank. */
export function standardsField(data: FormData): {
  standardsList?: string;
  standardsCourse?: string;
} {
  const list = data.get('standardsList');
  const course = data.get('standardsCourse');
  return {
    ...(typeof list === 'string' && list !== '' ? { standardsList: list } : {}),
    ...(typeof course === 'string' && course !== '' ? { standardsCourse: course } : {}),
  };
}
