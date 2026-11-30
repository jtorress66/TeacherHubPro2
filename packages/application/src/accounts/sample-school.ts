import {
  addDays,
  createAnnouncement,
  createSchoolEvent,
  createLunchDay,
  mondayOf,
  schoolWeek,
  deviceFromUserAgent,
  localDateIn,
  ok,
  rateRules,
  sampleTeacherEmail,
  startSampleSchool,
  type AnnouncementId,
  type Email,
  type LocalDate,
  type LunchDay,
  type Result,
  type SampleSchool,
  type School,
  type SchoolEventId,
  type SchoolEventKind,
  type SchoolId,
  type User,
} from '@thp/domain';
import type {
  AnnouncementRepository,
  Clock,
  RateLimiter,
  SampleSchoolEraser,
  SampleSchoolReader,
  SampleSchoolRepository,
  SchoolEventRepository,
  LunchMenuRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { CreateSampleClass, type SampleText } from '../onboarding/sample-class.ts';
import { AccountCreator, type AccountCreatorDeps } from './account-creator.ts';
import { SessionIssuer, type SessionIssuerDeps } from './session-issuer.ts';

/** Refuses what a sample school may not do: send email, take payment or connect other apps. */
export async function refuseInSampleSchool(
  samples: SampleSchoolReader,
  schoolId: SchoolId,
): Promise<Result<true, UseCaseError>> {
  return (await samples.find(schoolId)) === null ? ok(true) : fail('sample_school');
}

type StartDeps = AccountCreatorDeps &
  SessionIssuerDeps &
  ConstructorParameters<typeof CreateSampleClass>[0] & {
    readonly rateLimiter: RateLimiter;
    readonly sampleSchools: SampleSchoolRepository;
    readonly announcements: AnnouncementRepository;
    readonly schoolEvents: SchoolEventRepository;
    readonly lunchMenus: LunchMenuRepository;
  };

export interface SampleSchoolVisitor {
  /**
   * The visitor's network address, so one visitor cannot use up the day's sample schools; null
   * when unknown (local runs), which counts only toward the day's total.
   */
  readonly address: string | null;
  /** The language of the page the visitor started from. */
  readonly language: string;
  readonly schoolName: string;
  readonly teacherName: string;
  readonly text: SampleText;
  /** The sample announcement and calendar days, in the visitor's language. */
  readonly news: SampleNews;
  readonly timeZone: string;
  readonly userAgent: string | null;
}

/** The words of the sample school's announcement and calendar days. */
export interface SampleNews {
  readonly title: string;
  readonly body: string;
  /** A day with no school, ten days from today. */
  readonly noSchool: string;
  /** An event, two weeks from today. */
  readonly event: string;
  /** Monday to Friday's lunches for this school week (next week's on a weekend). */
  readonly lunch: readonly string[];
}

export interface StartedSampleSchool {
  /** The session cookie's secret; it ends when the sample school does. */
  readonly token: string;
  readonly user: User;
  readonly school: School;
  readonly sample: SampleSchool;
}

/**
 * Lets a visitor try the app without signing up: a made-up school and teacher whose address can
 * never receive mail, the sample class, and a session that ends with the school 24 hours later.
 * The site starts a few a day, and one address only three.
 */
export class StartSampleSchool {
  constructor(private readonly deps: StartDeps) {}

  async execute(input: SampleSchoolVisitor): Promise<Result<StartedSampleSchool, UseCaseError>> {
    const at = this.deps.clock.now();
    const { sampleSchoolAddress, sampleSchool } = rateRules;
    if (input.address !== null) {
      const key = `sample-school:${input.address}`;
      if (!(await this.deps.rateLimiter.hit({ key, ...sampleSchoolAddress, at }))) {
        return fail('rate_limited');
      }
    }
    if (!(await this.deps.rateLimiter.hit({ key: 'sample-school', ...sampleSchool, at }))) {
      return fail('sample_schools_full');
    }

    const account = await new AccountCreator(this.deps).create({
      email: sampleTeacherEmail(this.deps.ids.next()) as Email,
      name: input.teacherName,
      language: input.language,
      picture: null,
      defaultSchoolName: input.schoolName,
      emailConfirmedAt: at,
    });
    if (!account.ok) return account;
    const { user, school } = account.value;
    // Saved first, so the school is erased on time even if filling it fails.
    const sample = startSampleSchool({ schoolId: school.id, now: at });
    await this.deps.sampleSchools.save(sample);
    await new CreateSampleClass(this.deps).execute({
      actor: user,
      text: input.text,
      timeZone: input.timeZone,
    });
    await this.addNews(user, input.news, localDateIn(at, input.timeZone));
    const token = await new SessionIssuer(this.deps).issue(
      user,
      deviceFromUserAgent(input.userAgent),
      sample.endsAt,
    );
    return ok({ token, user, school, sample });
  }

  /** A welcome post and two days on the calendar, so the visitor sees what families see. */
  private async addNews(user: User, news: SampleNews, today: LocalDate): Promise<void> {
    const { deps } = this;
    const post = createAnnouncement({
      id: deps.ids.next() as AnnouncementId,
      schoolId: user.schoolId,
      classId: null,
      authorId: user.id,
      title: news.title,
      body: news.body,
      postedAt: deps.clock.now(),
    });
    if (post.ok) await deps.announcements.save(post.value);
    const days: readonly [SchoolEventKind, string, number][] = [
      ['no_school', news.noSchool, 10],
      ['event', news.event, 14],
    ];
    for (const [kind, title, inDays] of days) {
      const event = createSchoolEvent({
        id: deps.ids.next() as SchoolEventId,
        schoolId: user.schoolId,
        kind,
        title,
        startDate: addDays(today, inDays),
        createdBy: user.id,
      });
      if (event.ok) await deps.schoolEvents.save(event.value);
    }
    // A school week with lunches: this one, or next week's when today is a weekend.
    const thisMonday = mondayOf(today);
    const monday = today > addDays(thisMonday, 4) ? addDays(thisMonday, 7) : thisMonday;
    const lunches = schoolWeek(monday).flatMap((date, index): LunchDay[] => {
      const lunch = createLunchDay({
        schoolId: user.schoolId,
        date,
        menu: news.lunch[index] ?? '',
      });
      return lunch.ok && lunch.value !== null ? [lunch.value] : [];
    });
    await deps.lunchMenus.saveWeek(user.schoolId, monday, lunches);
  }
}

/** The signed-in person’s sample school, for the sample bar; null in a real school. */
export class GetSampleSchool {
  constructor(private readonly deps: { readonly sampleSchools: SampleSchoolReader }) {}

  execute(input: { readonly actor: User }): Promise<SampleSchool | null> {
    return this.deps.sampleSchools.find(input.actor.schoolId);
  }
}

/** Run by the worker: erases every sample school that has ended. Returns how many it erased. */
export class EraseEndedSampleSchools {
  constructor(
    private readonly deps: {
      readonly sampleSchools: SampleSchoolRepository;
      readonly schoolEraser: SampleSchoolEraser;
      readonly clock: Clock;
    },
  ) {}

  async execute(): Promise<number> {
    const ended = await this.deps.sampleSchools.listOver(this.deps.clock.now());
    for (const schoolId of ended) await this.deps.schoolEraser.eraseSample(schoolId);
    return ended.length;
  }
}
