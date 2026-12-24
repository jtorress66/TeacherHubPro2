import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { runInNewContext } from 'node:vm';

/** A client component a page renders that the build left out of the page's list of them. */
export interface MissingModule {
  readonly page: string;
  readonly module: string;
}

/** `registerClientReference(…, "<file>", "<export>")`: a client component server code renders. */
const clientReference =
  /registerClientReference\)?\(.*?\},\s*("(?:[^"\\]|\\.)*"),\s*"(?:[^"\\]|\\.)*"\)/gsu;
/** The shared chunks a page's code loads: `X(0,[3540,1419],…)`. */
const sharedChunks = /\.X\(0,\s*\[([\d,\s]*)\]/gu;
/** Every place a client component is registered, read or not. */
const registered = /registerClientReference\)?\(/gu;

const referencesIn = (code: string): string[] =>
  [...code.matchAll(clientReference)].map((match) => JSON.parse(match[1] ?? '""') as string);

function listedModules(manifest: string): ReadonlySet<string> {
  const sandbox: { __RSC_MANIFEST?: Record<string, { clientModules: object }> } = {};
  runInNewContext(manifest, { globalThis: sandbox });
  const pages = Object.values(sandbox.__RSC_MANIFEST ?? {});
  return new Set(
    pages.flatMap(({ clientModules }) =>
      Object.keys(clientModules).map((key) => key.replace(/#.*$/u, '')),
    ),
  );
}

/**
 * Every client component the built pages render but their manifest does not list. Next.js very
 * rarely leaves one out; the page then fails for every visitor, though the build says it worked.
 */
export function missingClientModules(buildFolder: string): {
  readonly pages: number;
  readonly references: number;
  /** Client components written in a way this check could not read. */
  readonly unread: number;
  readonly missing: readonly MissingModule[];
} {
  const app = join(buildFolder, 'server', 'app');
  let unread = 0;
  const read = (code: string): readonly string[] => {
    const found = referencesIn(code);
    unread += [...code.matchAll(registered)].length - found.length;
    return found;
  };
  const inChunk = new Map<string, readonly string[]>();
  const chunk = (id: string): readonly string[] => {
    const file = join(buildFolder, 'server', 'chunks', `${id}.js`);
    const found = inChunk.get(id) ?? (existsSync(file) ? read(readFileSync(file, 'utf8')) : []);
    inChunk.set(id, found);
    return found;
  };
  let pages = 0;
  let references = 0;
  const missing: MissingModule[] = [];
  for (const entry of readdirSync(app, { recursive: true, encoding: 'utf8' })) {
    if (!/(?:^|[\\/])page\.js$/u.test(entry)) continue;
    const code = readFileSync(join(app, entry), 'utf8');
    const ids = [...code.matchAll(sharedChunks)].flatMap((match) =>
      (match[1] ?? '').split(',').map((id) => id.trim()),
    );
    const needed = new Set([...read(code), ...ids.filter(Boolean).flatMap(chunk)]);
    const page = dirname(entry).replaceAll('\\', '/');
    const manifest = join(app, dirname(entry), 'page_client-reference-manifest.js');
    const listed = existsSync(manifest)
      ? listedModules(readFileSync(manifest, 'utf8'))
      : new Set<string>();
    pages += 1;
    references += needed.size;
    for (const module of needed) if (!listed.has(module)) missing.push({ page, module });
  }
  return { pages, references, unread, missing };
}
