import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { missingClientModules } from './client-modules.ts';

const folders: string[] = [];
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** A made-up `.next` folder, written the way Next.js writes one. */
function build(files: Readonly<Record<string, string>>): string {
  const folder = mkdtempSync(join(tmpdir(), 'web-build-'));
  folders.push(folder);
  for (const [name, text] of Object.entries(files)) {
    const path = join(folder, 'server', name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  return folder;
}

const rendered = (file: string, name = 'Form') =>
  `(0,d.registerClientReference)(function(){throw Error("Attempted to call ${name}() from the server")},${JSON.stringify(file)},"${name}")`;
const manifest = (page: string, files: readonly string[]) =>
  `globalThis.__RSC_MANIFEST=(globalThis.__RSC_MANIFEST||{});globalThis.__RSC_MANIFEST["${page}"]=${JSON.stringify(
    { clientModules: Object.fromEntries(files.map((file) => [file, { id: 1 }])) },
  )};`;

const lesson = '/app/src/components/lesson-check.tsx';
const menu = 'C:\\app\\src\\components\\menu.tsx';
const page = 'app/[locale]/learn/[lesson]';

describe('missingClientModules', () => {
  it('finds nothing wrong in a complete build', () => {
    const folder = build({
      [`${page}/page.js`]: `${rendered(lesson)};var c=b.X(0,[12,34],()=>b(1));`,
      [`${page}/page_client-reference-manifest.js`]: manifest('/x/page', [lesson, menu]),
      'chunks/12.js': rendered(menu, 'Menu'),
      'chunks/34.js': 'no client components',
    });
    expect(missingClientModules(folder)).toEqual({
      pages: 1,
      references: 2,
      unread: 0,
      missing: [],
    });
  });

  it('says when a component is written in a way it cannot read', () => {
    const folder = build({
      [`${page}/page.js`]: `${rendered(menu)};(0,d.registerClientReference)(fn,file,name);`,
      [`${page}/page_client-reference-manifest.js`]: manifest('/x/page', [menu]),
    });
    expect(missingClientModules(folder)).toMatchObject({ references: 1, unread: 1, missing: [] });
  });

  it('names the page and the component the build left out', () => {
    const folder = build({
      [`${page}/page.js`]: rendered(lesson),
      [`${page}/page_client-reference-manifest.js`]: manifest('/x/page', [menu]),
    });
    expect(missingClientModules(folder).missing).toEqual([
      { page: '[locale]/learn/[lesson]', module: lesson },
    ]);
  });

  it('finds one left out of a chunk that pages share, and a page without its list', () => {
    const folder = build({
      'app/page.js': 'var c=b.X(0,[12],()=>b(1));',
      'app/page_client-reference-manifest.js': manifest('/page', []),
      'app/other/page.js': rendered(lesson),
      'chunks/12.js': rendered(menu, 'Menu'),
    });
    expect(missingClientModules(folder).missing).toEqual(
      expect.arrayContaining([
        { page: '.', module: menu },
        { page: 'other', module: lesson },
      ]),
    );
  });
});
