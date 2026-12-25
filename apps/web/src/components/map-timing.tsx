import type { ScheduleStatus } from '@thp/domain';

/** Where a standard is in the school's schedule: always in words, its colour only marks it. */
export function MapTiming(props: {
  readonly timing: ScheduleStatus;
  readonly name: string;
  /** The month the school planned it for. */
  readonly detail: string | null;
}) {
  return (
    <p className="map-when" data-testid="map-timing">
      <span className={`map-timing is-${props.timing}`}>{props.name}</span>
      {props.detail === null ? null : <span className="map-month">{props.detail}</span>}
    </p>
  );
}
