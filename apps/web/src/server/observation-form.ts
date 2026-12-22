import type { ObservationId, ObservationInput } from '@thp/domain';

/** What the teacher sent; the domain checks it. An id means one of their entries is changed. */
export function observationInput(
  data: FormData,
): ObservationInput & { readonly observationId?: ObservationId } {
  const text = (key: string): string => {
    const value = data.get(key);
    return typeof value === 'string' ? value : '';
  };
  const id = text('observationId');
  return {
    seenOn: text('seenOn'),
    sightings: data
      .getAll('sightings')
      .filter((value): value is string => typeof value === 'string'),
    setting: text('setting'),
    detail: text('detail'),
    tried: text('tried'),
    helped: text('helped'),
    ...(id === '' ? {} : { observationId: id as ObservationId }),
  };
}
