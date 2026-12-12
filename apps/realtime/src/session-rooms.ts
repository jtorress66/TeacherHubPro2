/** One browser connection, whatever carries it. */
export interface Connection {
  send(message: object): void;
  close(): void;
}

/** What every verified actor carries: the school and session its ticket opened. */
export interface RoomMember {
  readonly schoolId: string;
  readonly sessionId: string;
}

const roomOf = (actor: RoomMember): string => `${actor.schoolId}:${actor.sessionId}`;

/**
 * The connections in each session's room, and a queue per session so its work runs one task at
 * a time: answers from many students must not interleave. Shared by the game and lesson hubs.
 */
export class SessionRooms<A extends RoomMember> {
  private readonly actors = new Map<Connection, A>();
  private readonly rooms = new Map<string, Set<Connection>>();
  private readonly queues = new Map<string, Promise<void>>();

  actorOf(connection: Connection): A | undefined {
    return this.actors.get(connection);
  }

  join(connection: Connection, actor: A): void {
    this.actors.set(connection, actor);
    const room = this.rooms.get(roomOf(actor)) ?? new Set<Connection>();
    room.add(connection);
    this.rooms.set(roomOf(actor), room);
  }

  leave(connection: Connection): void {
    const actor = this.actors.get(connection);
    if (actor === undefined) return;
    this.actors.delete(connection);
    const room = this.rooms.get(roomOf(actor));
    room?.delete(connection);
    if (room?.size === 0) this.rooms.delete(roomOf(actor));
  }

  /** Everyone connected to the actor's session, with who they are. */
  members(actor: RoomMember): readonly (readonly [Connection, A])[] {
    const room = this.rooms.get(roomOf(actor)) ?? new Set<Connection>();
    return [...room].flatMap((connection) => {
      const owner = this.actors.get(connection);
      return owner === undefined ? [] : [[connection, owner] as const];
    });
  }

  /** Runs the task after the session's earlier tasks; a failure does not block later ones. */
  inSession(actor: RoomMember, task: () => Promise<void>): Promise<void> {
    const key = roomOf(actor);
    const run = (this.queues.get(key) ?? Promise.resolve()).then(task);
    const settled = run.catch(() => undefined);
    this.queues.set(key, settled);
    void settled.then(() => {
      if (this.queues.get(key) === settled) this.queues.delete(key);
    });
    return run;
  }
}
