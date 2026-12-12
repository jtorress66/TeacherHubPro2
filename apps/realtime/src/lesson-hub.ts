import type { LessonActor, UseCaseError } from '@thp/application';
import type { LessonParticipantId, Result } from '@thp/domain';
import type { LessonCommands } from './lesson-commands.ts';
import { readLessonMessage, type LessonCommandMessage } from './lesson-messages.ts';
import { SessionRooms, type Connection } from './session-rooms.ts';

type Handler<K extends LessonCommandMessage['type']> = (
  commands: LessonCommands,
  actor: LessonActor,
  message: Extract<LessonCommandMessage, { type: K }>,
) => Promise<Result<unknown, UseCaseError>>;

/** What each message does. A new message type is a new entry. */
const handlers: { readonly [K in LessonCommandMessage['type']]: Handler<K> } = {
  start: (c, actor) => c.start.execute({ actor }),
  go: (c, actor, m) => c.go.execute({ actor, slide: m.slide }),
  lock: (c, actor, m) => c.lock.execute({ actor, locked: m.locked }),
  results: (c, actor, m) => c.results.execute({ actor, shown: m.shown }),
  names: (c, actor, m) => c.names.execute({ actor, shown: m.shown }),
  end: (c, actor) => c.end.execute({ actor }),
  remove: (c, actor, m) =>
    c.remove.execute({ actor, participantId: m.participantId as LessonParticipantId }),
  hide: (c, actor, m) =>
    c.hide.execute({
      actor,
      participantId: m.participantId as LessonParticipantId,
      slide: m.slide,
      hidden: m.hidden,
    }),
  answer: (c, actor, { slide, choice, text, strokes, rating }) =>
    c.answer.execute({
      actor,
      slide,
      answer: {
        ...(choice === undefined ? {} : { choice }),
        ...(text === undefined ? {} : { text }),
        ...(strokes === undefined ? {} : { strokes }),
        ...(rating === undefined ? {} : { rating }),
      },
    }),
};

/**
 * Live lessons: screens join their lesson's room with a ticket, messages run the use cases, and
 * every change sends each screen its own view. Free of any network library.
 */
export class LessonHub {
  private readonly rooms = new SessionRooms<LessonActor>();

  constructor(private readonly commands: LessonCommands) {}

  async receive(connection: Connection, raw: string): Promise<void> {
    const message = readLessonMessage(raw);
    const actor = this.rooms.actorOf(connection);
    if (actor === undefined) {
      await this.hello(connection, message?.type === 'hello' ? message.ticket : null);
      return;
    }
    if (message === null || message.type === 'hello') {
      connection.send({ type: 'error', code: 'invalid_message' });
      return;
    }
    await this.rooms.inSession(actor, async () => {
      const handle = handlers[message.type] as Handler<typeof message.type>;
      const result = await handle(this.commands, actor, message);
      if (!result.ok) {
        connection.send({
          type: 'error',
          code: result.error.code,
          ...('field' in result.error ? { field: result.error.field } : {}),
        });
        return;
      }
      if (message.type === 'remove') this.closeRemoved(actor, message.participantId);
      await this.changed(actor);
    });
  }

  disconnect(connection: Connection): void {
    this.rooms.leave(connection);
  }

  private async hello(connection: Connection, ticket: string | null): Promise<void> {
    const actor = ticket === null ? null : await this.commands.verify.execute({ ticket });
    if (!actor?.ok) {
      connection.send({ type: 'error', code: 'unauthenticated' });
      connection.close();
      return;
    }
    this.rooms.join(connection, actor.value);
    // Everyone, not just the newcomer: the teacher's screen counts who has joined.
    await this.rooms.inSession(actor.value, () => this.changed(actor.value));
  }

  /** A student the teacher removed loses their screen at once. */
  private closeRemoved(actor: LessonActor, participantId: string): void {
    for (const [connection, owner] of this.rooms.members(actor)) {
      if (owner.role === 'lesson_student' && owner.participantId === participantId) {
        connection.send({ type: 'error', code: 'removed' });
        this.rooms.leave(connection);
        connection.close();
      }
    }
  }

  private async changed(actor: LessonActor): Promise<void> {
    for (const [connection, owner] of this.rooms.members(actor)) {
      const view = await this.commands.view.execute({ actor: owner });
      if (view.ok) connection.send({ type: 'view', view: view.value });
    }
  }
}
