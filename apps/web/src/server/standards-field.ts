/** The standards list chosen on an AI form; left out when blank, so the domain's default applies. */
export function standardsField(data: FormData): { standardsList?: string } {
  const value = data.get('standardsList');
  return typeof value === 'string' && value !== '' ? { standardsList: value } : {};
}
