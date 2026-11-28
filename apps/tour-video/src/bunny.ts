import type { Uploader } from './publish.ts';

export interface BunnySettings {
  /** The storage zone's region endpoint, e.g. ny.storage.bunnycdn.com. */
  readonly host: string;
  readonly zone: string;
  /** The zone's read-write password (a GitHub secret). */
  readonly password: string;
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Bunny.net Storage over its HTTP API: one PUT per file. */
export class BunnyStorage implements Uploader {
  constructor(
    private readonly settings: BunnySettings,
    private readonly fetch: Fetch,
    private readonly readBytes: (path: string) => Promise<Uint8Array>,
  ) {}

  async put(remote: string, local: string, contentType: string): Promise<void> {
    const { host, zone, password } = this.settings;
    const reply = await this.fetch(`https://${host}/${zone}/${remote}`, {
      method: 'PUT',
      headers: { AccessKey: password, 'Content-Type': contentType },
      body: await this.readBytes(local),
    });
    if (!reply.ok) throw new Error(`Bunny refused ${remote} (${String(reply.status)}).`);
  }
}
