import {
  addDays,
  copyLunchWeek,
  createLunchDay,
  createLunchMenuPdf,
  err,
  mondayOf,
  ok,
  parseLocalDate,
  schoolWeek,
  type LocalDate,
  type LunchDay,
  type LunchMenuPdf,
  type Result,
  type User,
  type ValidationError,
} from '@thp/domain';
import type {
  Clock,
  FileStore,
  LunchMenuRepository,
  PortalLinkRepository,
  StoredFile,
  SubscriptionRepository,
  TokenHasher,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { openFamilyLink, type FamilyLinkDeps } from '../portals/family-link.ts';
import { SchoolManagementPolicy } from '../policies/school-management.ts';

interface PolicyDeps {
  readonly subscriptions: SubscriptionRepository;
}

const manages = (deps: PolicyDeps, actor: User): Promise<boolean> =>
  new SchoolManagementPolicy(deps).allows(actor, actor.schoolId);

/** A Monday as typed; any other day is refused, so a week is always Monday to Friday. */
function parseMonday(value: string): Result<LocalDate, ValidationError> {
  const date = parseLocalDate('week', value);
  if (!date.ok || mondayOf(date.value) !== date.value) {
    return err({ field: 'week', code: 'invalid_format' });
  }
  return date;
}

export interface LunchWeek {
  readonly monday: LocalDate;
  /** Only the days with a lunch, in date order. */
  readonly days: readonly LunchDay[];
  readonly pdf: LunchMenuPdf | null;
  readonly canManage: boolean;
}

/** The week of lunches around a day, for everyone in the school, and its menu PDF if any. */
export class GetLunchWeek {
  constructor(private readonly deps: PolicyDeps & { readonly lunchMenus: LunchMenuRepository }) {}

  async execute(input: {
    readonly actor: User;
    /** Any day of the week to show. */
    readonly week: LocalDate;
  }): Promise<Result<LunchWeek, UseCaseError>> {
    const { actor } = input;
    const monday = mondayOf(input.week);
    return ok({
      monday,
      days: await this.deps.lunchMenus.listBetween(actor.schoolId, monday, addDays(monday, 4)),
      pdf: await this.deps.lunchMenus.findPdf(actor.schoolId),
      canManage: await manages(this.deps, actor),
    });
  }
}

/** One day of the week's form; a blank menu means no lunch that day. */
export interface LunchDayForm {
  readonly date: string;
  readonly menu: string;
  readonly allergyNotes: string;
}

/**
 * Saves Monday to Friday of a week at once; only whoever runs the school may. Errors name the
 * day's place in the form (`menu-2` is Wednesday's menu).
 */
export class SaveLunchWeek {
  constructor(private readonly deps: PolicyDeps & { readonly lunchMenus: LunchMenuRepository }) {}

  async execute(input: {
    readonly actor: User;
    readonly monday: string;
    readonly days: readonly LunchDayForm[];
  }): Promise<Result<readonly LunchDay[], UseCaseError>> {
    const { actor } = input;
    if (!(await manages(this.deps, actor))) return fail('forbidden');
    const monday = parseMonday(input.monday);
    if (!monday.ok) return monday;
    const dates = schoolWeek(monday.value) as readonly string[];
    const days: LunchDay[] = [];
    for (const [index, form] of input.days.entries()) {
      if (!dates.includes(form.date))
        return err({ field: `date-${String(index)}`, code: 'not_allowed' });
      const day = createLunchDay({ schoolId: actor.schoolId, ...form });
      if (!day.ok) return err({ ...day.error, field: `${day.error.field}-${String(index)}` });
      if (day.value !== null) days.push(day.value);
    }
    await this.deps.lunchMenus.saveWeek(actor.schoolId, monday.value, days);
    return ok(days);
  }
}

/** Fills a week with the week before's lunches, replacing what it had. */
export class CopyLastLunchWeek {
  constructor(private readonly deps: PolicyDeps & { readonly lunchMenus: LunchMenuRepository }) {}

  async execute(input: {
    readonly actor: User;
    readonly monday: string;
  }): Promise<Result<readonly LunchDay[], UseCaseError>> {
    const { actor } = input;
    if (!(await manages(this.deps, actor))) return fail('forbidden');
    const monday = parseMonday(input.monday);
    if (!monday.ok) return monday;
    const lastMonday = addDays(monday.value, -7);
    const last = await this.deps.lunchMenus.listBetween(
      actor.schoolId,
      lastMonday,
      addDays(lastMonday, 4),
    );
    const copied = copyLunchWeek(last, monday.value);
    await this.deps.lunchMenus.saveWeek(actor.schoolId, monday.value, copied);
    return ok(copied);
  }
}

interface PdfDeps extends PolicyDeps {
  readonly lunchMenus: LunchMenuRepository;
  readonly files: FileStore;
}

/** Uploads the school's menu PDF (a month's menu, say), replacing the one it had. */
export class UploadLunchMenuPdf {
  constructor(private readonly deps: PdfDeps & { readonly clock: Clock }) {}

  async execute(input: {
    readonly actor: User;
    readonly fileName: string;
    readonly bytes: Uint8Array;
  }): Promise<Result<LunchMenuPdf, UseCaseError>> {
    const { actor } = input;
    if (!(await manages(this.deps, actor))) return fail('forbidden');
    const pdf = createLunchMenuPdf({
      schoolId: actor.schoolId,
      fileName: input.fileName,
      bytes: input.bytes,
      uploadedAt: this.deps.clock.now(),
    });
    if (!pdf.ok) return pdf;
    const stored = await this.deps.files.put(pdf.value.key, {
      bytes: input.bytes,
      contentType: 'application/pdf',
    });
    if (!stored.ok) return fail('storage_unavailable');
    await this.deps.lunchMenus.savePdf(pdf.value);
    return ok(pdf.value);
  }
}

export class RemoveLunchMenuPdf {
  constructor(private readonly deps: PdfDeps) {}

  async execute(input: { readonly actor: User }): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    if (!(await manages(this.deps, actor))) return fail('forbidden');
    const pdf = await this.deps.lunchMenus.findPdf(actor.schoolId);
    if (pdf !== null) {
      await this.deps.lunchMenus.removePdf(actor.schoolId);
      await this.deps.files.delete(pdf.key);
    }
    return ok(true);
  }
}

/** A menu PDF ready to send: its bytes and the name it was uploaded with. */
export interface LunchPdfFile {
  readonly fileName: string;
  readonly file: StoredFile;
}

async function pdfOf(
  deps: PdfDeps,
  pdf: LunchMenuPdf | null,
): Promise<Result<LunchPdfFile, UseCaseError>> {
  if (pdf === null) return fail('not_found');
  const file = await deps.files.get(pdf.key);
  return file.ok ? ok({ fileName: pdf.fileName, file: file.value }) : fail('not_found');
}

/** The school's menu PDF, for anyone in the school. */
export class ReadLunchMenuPdf {
  constructor(private readonly deps: PdfDeps) {}

  async execute(input: { readonly actor: User }): Promise<Result<LunchPdfFile, UseCaseError>> {
    return pdfOf(this.deps, await this.deps.lunchMenus.findPdf(input.actor.schoolId));
  }
}

/** The menu PDF of the school behind a family's portal link; nothing for an unusable link. */
export class ReadFamilyLunchPdf {
  constructor(
    private readonly deps: FamilyLinkDeps &
      PdfDeps & {
        readonly portalLinks: PortalLinkRepository;
        readonly tokenHasher: TokenHasher;
        readonly clock: Clock;
      },
  ) {}

  async execute(input: { readonly token: string }): Promise<Result<LunchPdfFile, UseCaseError>> {
    const { deps } = this;
    const opened = await openFamilyLink(deps, input.token);
    if (!opened.ok) return opened;
    const link = opened.value;
    return pdfOf(deps, await deps.lunchMenus.findPdf(link.schoolId));
  }
}

/** What a family sees: this week's and next week's lunches, and whether there is a PDF. */
export interface FamilyLunch {
  readonly days: readonly LunchDay[];
  readonly pdf: { readonly fileName: string } | null;
}

export async function familyLunch(
  lunchMenus: LunchMenuRepository,
  schoolId: User['schoolId'],
  today: LocalDate,
): Promise<FamilyLunch> {
  const monday = mondayOf(today);
  const pdf = await lunchMenus.findPdf(schoolId);
  return {
    days: await lunchMenus.listBetween(schoolId, monday, addDays(monday, 11)),
    pdf: pdf === null ? null : { fileName: pdf.fileName },
  };
}
