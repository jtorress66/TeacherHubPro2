import { lessonRepositoryContract } from '../contracts/lessons.contract.ts';
import {
  InMemoryLessonParticipantRepository,
  InMemoryLessonResponseRepository,
  InMemoryLessonSessionRepository,
} from './lessons.ts';

lessonRepositoryContract('InMemory', () => ({
  sessions: new InMemoryLessonSessionRepository(),
  participants: new InMemoryLessonParticipantRepository(),
  responses: new InMemoryLessonResponseRepository(),
}));
