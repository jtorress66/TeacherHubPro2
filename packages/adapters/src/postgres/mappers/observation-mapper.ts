import {
  helpedAnswers,
  observationSettings,
  sightings,
  studentSupports,
  type Observation,
  type ObservationId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { ObservationsTable } from '../schema.ts';
import { localDate, oneOf, readJson, toJson, type RowMapper } from './columns.ts';

function sightingsOf(value: unknown): Observation['sightings'] {
  const list = readJson(value);
  if (!Array.isArray(list)) throw new Error('Unexpected value in observations.sightings');
  return list.map((one: unknown) => oneOf(sightings, one, 'observations.sightings'));
}

const optional = <T extends string>(
  allowed: readonly T[],
  value: string | null,
  column: string,
): T | null => (value === null ? null : oneOf(allowed, value, column));

export const observationMapper: RowMapper<Observation, ObservationsTable> = {
  toRow: (o) => ({
    id: o.id,
    school_id: o.schoolId,
    student_id: o.studentId,
    author_id: o.authorId,
    seen_on: o.seenOn,
    sightings: toJson(o.sightings),
    setting: o.setting,
    detail: o.detail,
    tried: o.tried,
    helped: o.helped,
    written_at: o.writtenAt,
  }),
  fromRow: (row) => ({
    id: row.id as ObservationId,
    schoolId: row.school_id as SchoolId,
    studentId: row.student_id as StudentId,
    authorId: row.author_id as UserId,
    seenOn: localDate(row.seen_on, 'observations.seen_on'),
    sightings: sightingsOf(row.sightings),
    setting: optional(observationSettings, row.setting, 'observations.setting'),
    detail: row.detail,
    tried: optional(studentSupports, row.tried, 'observations.tried'),
    helped: optional(helpedAnswers, row.helped, 'observations.helped'),
    writtenAt: row.written_at,
  }),
};
