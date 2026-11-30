import { describe, expect, it } from 'vitest';
import type { LocalDate, User } from '@thp/domain';
import {
  CopyLastLunchWeek,
  GetLunchWeek,
  IssuePortalLink,
  OpenFamilyPortal,
  ReadFamilyLunchPdf,
  ReadLunchMenuPdf,
  RemoveLunchMenuPdf,
  SaveLunchWeek,
  UploadLunchMenuPdf,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const pdfBytes = new TextEncoder().encode('%PDF-1.7\nDecember menu');
// The world's clock: Tuesday 2026-09-01. Its week starts Monday 2026-08-31.
const thisMonday = '2026-08-31';
const nextMonday = '2026-09-07';

const week = (monday: string, menus: readonly (string | [string, string])[]) =>
  menus.map((menu, index) => {
    const date = new Date(`${monday}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    const [text, allergyNotes] = typeof menu === 'string' ? [menu, ''] : menu;
    return { date: date.toISOString().slice(0, 10), menu: text, allergyNotes };
  });

const save = (
  world: World,
  actor: User,
  monday: string,
  menus: readonly (string | [string, string])[],
) => new SaveLunchWeek(world).execute({ actor, monday, days: week(monday, menus) });

async function school() {
  const world = makeWorld();
  const owner = await gradedClass(world);
  return { world, owner: owner.actor, teacher: colleagueOf(owner.actor), owned: owner };
}

describe('the lunch menu', () => {
  it('lets whoever runs the school save a week; blank days have no lunch', async () => {
    const { world, owner } = await school();
    const saved = valueOf(
      await save(world, owner, thisMonday, [
        ['Rice and beans', 'Contains soy'],
        '',
        'Tacos',
        '',
        '',
      ]),
    );
    expect(saved.map((d) => [d.date, d.menu, d.allergyNotes])).toEqual([
      ['2026-08-31', 'Rice and beans', 'Contains soy'],
      ['2026-09-02', 'Tacos', null],
    ]);

    const seen = valueOf(
      await new GetLunchWeek(world).execute({ actor: owner, week: '2026-09-03' as LocalDate }),
    );
    expect(seen.monday).toBe(thisMonday);
    expect(seen.canManage).toBe(true);
    expect(seen.days).toEqual(saved);
  });

  it('lets teachers read the menu but not change it', async () => {
    const { world, owner, teacher } = await school();
    valueOf(await save(world, owner, thisMonday, ['Soup', '', '', '', '']));
    expect(await save(world, teacher, thisMonday, ['Mine', '', '', '', ''])).toEqual(forbidden);
    const seen = valueOf(
      await new GetLunchWeek(world).execute({ actor: teacher, week: thisMonday as LocalDate }),
    );
    expect(seen.canManage).toBe(false);
    expect(seen.days.map((d) => d.menu)).toEqual(['Soup']);
  });

  it('refuses a week that does not start on Monday, or a day outside it', async () => {
    const { world, owner } = await school();
    expect(await save(world, owner, '2026-09-01', ['Soup'])).toEqual({
      ok: false,
      error: { field: 'week', code: 'invalid_format' },
    });
    expect(
      await new SaveLunchWeek(world).execute({
        actor: owner,
        monday: thisMonday,
        days: [{ date: '2026-09-07', menu: 'Too late', allergyNotes: '' }],
      }),
    ).toEqual({ ok: false, error: { field: 'date-0', code: 'not_allowed' } });
    expect(await save(world, owner, thisMonday, ['', ['', 'Nuts']])).toEqual({
      ok: false,
      error: { field: 'menu-1', code: 'required' },
    });
  });

  it('copies last week into this week, replacing what this week had', async () => {
    const { world, owner, teacher } = await school();
    valueOf(await save(world, owner, thisMonday, ['Soup', '', ['Fish', 'Fish'], '', 'Pizza']));
    valueOf(await save(world, owner, nextMonday, ['', 'Old', '', '', '']));

    const copied = valueOf(
      await new CopyLastLunchWeek(world).execute({ actor: owner, monday: nextMonday }),
    );
    expect(copied.map((d) => [d.date, d.menu, d.allergyNotes])).toEqual([
      ['2026-09-07', 'Soup', null],
      ['2026-09-09', 'Fish', 'Fish'],
      ['2026-09-11', 'Pizza', null],
    ]);
    expect(
      await new CopyLastLunchWeek(world).execute({ actor: teacher, monday: nextMonday }),
    ).toEqual(forbidden);
  });

  it('keeps each school’s menu to itself', async () => {
    const { world, owner } = await school();
    valueOf(await save(world, owner, thisMonday, ['Soup', '', '', '', '']));
    const other = await signedUp(world, 'other@school.edu');
    const theirs = valueOf(
      await new GetLunchWeek(world).execute({ actor: other.user, week: thisMonday as LocalDate }),
    );
    expect(theirs.days).toEqual([]);
  });
});

describe('the menu PDF', () => {
  it('is uploaded by whoever runs the school, replaced by a new one, and read by staff', async () => {
    const { world, owner, teacher } = await school();
    const upload = (actor: User, fileName: string, bytes = pdfBytes) =>
      new UploadLunchMenuPdf(world).execute({ actor, fileName, bytes });

    expect(await upload(teacher, 'menu.pdf')).toEqual(forbidden);
    expect(await upload(owner, 'menu.pdf', new Uint8Array([80, 75, 3, 4]))).toEqual({
      ok: false,
      error: { field: 'file', code: 'not_allowed' },
    });
    valueOf(await upload(owner, 'November.pdf'));
    valueOf(await upload(owner, 'December.pdf'));

    const read = valueOf(await new ReadLunchMenuPdf(world).execute({ actor: teacher }));
    expect(read.fileName).toBe('December.pdf');
    expect(read.file).toEqual({ bytes: pdfBytes, contentType: 'application/pdf' });
    const seen = valueOf(
      await new GetLunchWeek(world).execute({ actor: teacher, week: thisMonday as LocalDate }),
    );
    expect(seen.pdf?.fileName).toBe('December.pdf');
  });

  it('is removed by whoever runs the school, with its file', async () => {
    const { world, owner, teacher } = await school();
    const made = valueOf(
      await new UploadLunchMenuPdf(world).execute({
        actor: owner,
        fileName: 'menu.pdf',
        bytes: pdfBytes,
      }),
    );
    expect(await new RemoveLunchMenuPdf(world).execute({ actor: teacher })).toEqual(forbidden);
    valueOf(await new RemoveLunchMenuPdf(world).execute({ actor: owner }));
    expect(await new ReadLunchMenuPdf(world).execute({ actor: owner })).toEqual(notFound);
    expect((await world.files.get(made.key)).ok).toBe(false);
  });
});

describe('the family portal', () => {
  it('shows this week’s and next week’s lunches, and offers the school’s PDF', async () => {
    const { world, owner, owned } = await school();
    valueOf(await save(world, owner, '2026-08-24', ['Last week', '', '', '', '']));
    valueOf(await save(world, owner, thisMonday, [['Soup', 'Celery'], '', '', '', '']));
    valueOf(await save(world, owner, nextMonday, ['', 'Tacos', '', '', '']));
    valueOf(await save(world, owner, '2026-09-14', ['Too far', '', '', '', '']));
    const { url } = valueOf(
      await new IssuePortalLink(world).execute({
        actor: owner,
        classId: owned.cls.id,
        studentId: owned.ana.id,
      }),
    );
    const token = url.split('/p/')[1] ?? '';
    const open = async () =>
      valueOf(await new OpenFamilyPortal(world).execute({ token, timeZone: 'UTC' }));

    expect((await open()).lunch).toEqual({
      days: [
        { schoolId: owner.schoolId, date: '2026-08-31', menu: 'Soup', allergyNotes: 'Celery' },
        { schoolId: owner.schoolId, date: '2026-09-08', menu: 'Tacos', allergyNotes: null },
      ],
      pdf: null,
    });

    expect(await new ReadFamilyLunchPdf(world).execute({ token })).toEqual(notFound);
    valueOf(
      await new UploadLunchMenuPdf(world).execute({
        actor: owner,
        fileName: 'menu.pdf',
        bytes: pdfBytes,
      }),
    );
    expect((await open()).lunch.pdf).toEqual({ fileName: 'menu.pdf' });
    const family = valueOf(await new ReadFamilyLunchPdf(world).execute({ token }));
    expect(family).toMatchObject({ fileName: 'menu.pdf', file: { bytes: pdfBytes } });
    expect(await new ReadFamilyLunchPdf(world).execute({ token: 'wrong' })).toEqual(notFound);
  });
});
