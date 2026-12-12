import {
  presentationThemes,
  slidesFromJson,
  type ClassId,
  type LessonParticipant,
  type LessonParticipantId,
  type LessonResponse,
  type LessonSession,
  type LessonSessionId,
  type LessonStatus,
  type PresentationId,
  type ResponseAnswer,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type {
  LessonParticipantsTable,
  LessonResponsesTable,
  LessonSessionsTable,
} from '../schema.ts';
import { oneOf, readJson, toJson, type RowMapper, type TimedRowMapper } from './columns.ts';

const statuses: readonly LessonStatus[] = ['lobby', 'live', 'ended'];

export const lessonSessionMapper: TimedRowMapper<LessonSession, LessonSessionsTable> = {
  toRow: (session) => ({
    id: session.id,
    school_id: session.schoolId,
    teacher_id: session.teacherId,
    presentation_id: session.presentationId,
    class_id: session.classId,
    title: session.title,
    theme: session.theme,
    language: session.language,
    slides: toJson(session.slides),
    pin: session.pin,
    status: session.status,
    current: session.current,
    locked: session.locked,
    show_results: session.showResults,
    show_names: session.showNames,
    created_at: session.createdAt,
    ended_at: session.endedAt,
  }),
  fromRow: (row) => ({
    id: row.id as LessonSessionId,
    schoolId: row.school_id as SchoolId,
    teacherId: row.teacher_id as UserId,
    presentationId: row.presentation_id as PresentationId | null,
    classId: row.class_id as ClassId,
    title: row.title,
    theme: oneOf(presentationThemes, row.theme, 'lesson_sessions.theme'),
    language: row.language,
    slides: slidesFromJson(readJson(row.slides) as unknown[]),
    pin: row.pin,
    status: oneOf(statuses, row.status, 'lesson_sessions.status'),
    current: row.current,
    locked: row.locked,
    showResults: row.show_results,
    showNames: row.show_names,
    createdAt: row.created_at,
    endedAt: row.ended_at,
  }),
};

export const lessonParticipantMapper: RowMapper<LessonParticipant, LessonParticipantsTable> = {
  toRow: (participant) => ({
    id: participant.id,
    school_id: participant.schoolId,
    session_id: participant.sessionId,
    student_id: participant.studentId,
    first_name: participant.firstName,
    token_hash: participant.tokenHash,
    joined_at: participant.joinedAt,
    removed_at: participant.removedAt,
  }),
  fromRow: (row) => ({
    id: row.id as LessonParticipantId,
    schoolId: row.school_id as SchoolId,
    sessionId: row.session_id as LessonSessionId,
    studentId: row.student_id as StudentId,
    firstName: row.first_name,
    tokenHash: row.token_hash,
    joinedAt: row.joined_at,
    removedAt: row.removed_at,
  }),
};

export const lessonResponseMapper: RowMapper<LessonResponse, LessonResponsesTable> = {
  toRow: (response) => ({
    school_id: response.schoolId,
    session_id: response.sessionId,
    participant_id: response.participantId,
    slide: response.slide,
    answer: toJson(response.answer),
    hidden: response.hidden,
    answered_at: response.answeredAt,
  }),
  fromRow: (row) => ({
    schoolId: row.school_id as SchoolId,
    sessionId: row.session_id as LessonSessionId,
    participantId: row.participant_id as LessonParticipantId,
    slide: row.slide,
    // Written only from checked answers (see checkAnswer).
    answer: readJson(row.answer) as ResponseAnswer,
    hidden: row.hidden,
    answeredAt: row.answered_at,
  }),
};
