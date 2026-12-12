import {
  EndLesson,
  GetLessonView,
  GoToLessonSlide,
  HideLessonResponse,
  RemoveLessonParticipant,
  SetLessonLock,
  SetLessonNames,
  SetLessonResults,
  StartLesson,
  SubmitLessonResponse,
  VerifyLessonTicket,
} from '@thp/application';

/** The use cases the realtime server runs for live lessons. */
export interface LessonCommands {
  readonly verify: VerifyLessonTicket;
  readonly view: GetLessonView;
  readonly start: StartLesson;
  readonly go: GoToLessonSlide;
  readonly lock: SetLessonLock;
  readonly results: SetLessonResults;
  readonly names: SetLessonNames;
  readonly end: EndLesson;
  readonly remove: RemoveLessonParticipant;
  readonly hide: HideLessonResponse;
  readonly answer: SubmitLessonResponse;
}

type LessonDeps = ConstructorParameters<typeof VerifyLessonTicket>[0] &
  ConstructorParameters<typeof GetLessonView>[0] &
  ConstructorParameters<typeof SubmitLessonResponse>[0];

export const createLessonCommands = (deps: LessonDeps): LessonCommands => ({
  verify: new VerifyLessonTicket(deps),
  view: new GetLessonView(deps),
  start: new StartLesson(deps),
  go: new GoToLessonSlide(deps),
  lock: new SetLessonLock(deps),
  results: new SetLessonResults(deps),
  names: new SetLessonNames(deps),
  end: new EndLesson(deps),
  remove: new RemoveLessonParticipant(deps),
  hide: new HideLessonResponse(deps),
  answer: new SubmitLessonResponse(deps),
});
