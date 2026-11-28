import { describe, expect, it } from 'vitest';
import { BunnyStorage } from './bunny.ts';

const settings = {
  host: 'ny.storage.bunnycdn.com',
  zone: 'teacherhubpro-videos',
  password: 'secret',
};

describe('BunnyStorage', () => {
  it('puts a file into the storage zone with its type, signed with the zone password', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const storage = new BunnyStorage(
      settings,
      (url, init) => {
        calls.push({ url, init: init ?? {} });
        return Promise.resolve(new Response(null, { status: 201 }));
      },
      () => Promise.resolve(new Uint8Array([1, 2, 3])),
    );

    await storage.put('en/123/overview.mp4', 'out/en/overview.mp4', 'video/mp4');

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe(
      'https://ny.storage.bunnycdn.com/teacherhubpro-videos/en/123/overview.mp4',
    );
    expect(calls[0]?.init.method).toBe('PUT');
    expect(calls[0]?.init.headers).toEqual({ AccessKey: 'secret', 'Content-Type': 'video/mp4' });
    expect(calls[0]?.init.body).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('stops with the status, never the password, when Bunny refuses', async () => {
    const storage = new BunnyStorage(
      settings,
      () => Promise.resolve(new Response('Unauthorized', { status: 401 })),
      () => Promise.resolve(new Uint8Array()),
    );
    const failure = storage.put('en/1/a.vtt', 'a.vtt', 'text/vtt');
    await expect(failure).rejects.toThrow('Bunny refused en/1/a.vtt (401).');
    await expect(failure).rejects.not.toThrow('secret');
  });
});
