import {
  AesGcmCipher,
  AnthropicLlmClient,
  BingWebmaster,
  GoogleSearchConsole,
  SampleSearchSource,
  UnconnectedSearchSource,
  GooglePageSpeed,
  SamplePageSpeed,
  SampleSiteReader,
  UnconnectedPageSpeed,
  WebSiteReader,
  HttpLtiGradesClient,
  localLtiSealKey,
  NodeRandomTokenGenerator,
  Sha256TokenHasher,
  PostgresToolKeyStore,
  createDatabase,
  createPostgresRepositories,
  LocalTextToSpeech,
  OpenAiTextToSpeech,
  LocalPictureMaker,
  UnavailablePictureMaker,
  OpenAiPictureMaker,
  MetadataPictureCleaner,
  PostgresFileStore,
  UnpdfTextExtractor,
  DocxTextExtractor,
  createStripeClient,
  AnthropicCostReport,
  BunnyMonthBill,
  SampleAiCostSource,
  SampleIncomeSource,
  SampleMonthToDateBill,
  StripeIncome,
  UnconnectedHealthSource,
  ensureStripePrices,
  LocalLlmClient,
  UsageReportingLlmClient,
  ReportingWebSearchClient,
  TokenCostMeter,
  formatUsage,
  migrateToLatest,
  LocalMailer,
  loggedMailer,
  PostgresJobQueue,
  ResendMailer,
  ResendReceivedMailReader,
  AnthropicWebSearchClient,
  LocalWebSearchClient,
  SystemClock,
  UuidIdGenerator,
} from '@thp/adapters';
import { aiPrices, err } from '@thp/domain';
import { emailTemplates } from '@thp/i18n';
import {
  ContentWriter,
  LessonPlanner,
  PresentationWriter,
  RubricWriter,
  ExplanationWriter,
  MisconceptionWriter,
  StandardsSuggester,
  AssignmentAdapter,
  GameAdapter,
  SupportPlanWriter,
  FamilyCardWriter,
  ProjectWriter,
  CourseLessonWriter,
  CourseOutlineWriter,
  ReflectionCoach,
  MaterialReviewer,
  StudyHelper,
  GameWriter,
  PathWriter,
  QuestionExtractor,
  InsightWriter,
  MessageTranslator,
  QuizWriter,
  ChatbotAgent,
  SubmissionGrader,
  BriefWriter,
  HealthNotesAgent,
  BlogPostAgent,
  BlogTopicAgent,
  SnippetAgent,
  InboxReplyAgent,
  SocialAgent,
  OutreachAgent,
  SourceAgent,
  ResourceTopicAgent,
  ResourceWriterAgent,
  BlogTranslationAgent,
} from '@thp/agents';
import {
  GameDraftHandler,
  GameExplanationsHandler,
  LessonMisconceptionsHandler,
  StandardSuggestionsHandler,
  AdaptationHandler,
  GameAdaptationHandler,
  SupportPlanHandler,
  FamilyCardHandler,
  ProjectHandler,
  CourseLessonHandler,
  CourseOutlineHandler,
  CoursePictureHandler,
  CourseSourcesHandler,
  ReflectionCoachHandler,
  MaterialReviewHandler,
  TranslateFamilyCardHandler,
  LearningPathHandler,
  GenerationHandler,
  GradingHandler,
  PdfImportHandler,
  CurriculumReadHandler,
  AnnouncementEmailHandler,
  StudentInsightHandler,
  JobHandlerRegistry,
  makePrepRunners,
  PrepStepHandler,
  TranslateEmailHandler,
  LessonPlanDraftHandler,
  PresentationDraftHandler,
  RubricDraftHandler,
  SpeechHandler,
  RunNextJob,
  RunNextChatTurn,
  RunNextStudyHelperTurn,
  SweepOldChats,
  SweepOldHelperTurns,
  DeleteDueSchools,
  EraseEndedSampleSchools,
  EraseExpiredApplications,
  SkipUndeliverableMail,
  SendFollowUps,
  SendTrialReminders,
  SweepStaleJobs,
  LtiGradeSendHandler,
  RunDailyBrief,
  BlogAutoPostHandler,
  BlogDraftHandler,
  FillBlogQueue,
  PublishDueBlogPosts,
  BlogTopicsHandler,
  ScheduleSnippetFixes,
  SnippetFixesHandler,
  InboxEmailHandler,
  ScheduleSocialPosts,
  SocialPostsHandler,
  OutreachLetterHandler,
  GenerationSourcesHandler,
  BlogTranslateHandler,
  CollectSeoData,
  SeoCollectHandler,
  RunSiteAudit,
  ScheduleSiteAudit,
  SiteAuditHandler,
  type JobHandler,
  HealthRefreshHandler,
  RefreshBusinessHealth,
  SendWeeklyHealthReport,
} from '@thp/application';
import type {
  AiCostSource,
  Clock,
  IncomeSource,
  LlmClient,
  MonthToDateBill,
  Mailer,
  MailTemplates,
  ReceivedMailReader,
  WebSearchClient,
  SearchPerformanceSource,
  PageSpeedSource,
  SiteReader,
  TextToSpeech,
  PictureMaker,
} from '@thp/ports';
import type {
  DatabaseConfig,
  HealthConfig,
  LlmConfig,
  LtiConfig,
  MailConfig,
  PictureConfig,
  SeoConfig,
  StripeConfig,
  TtsConfig,
} from './config.ts';
import { localReply } from './local-replies.ts';
import { studyHelperClaude } from './study-helper-model.ts';
import { chatFirst } from './worker-loop.ts';

// Composition root: the only place in the worker where concrete adapters are created.

/** Printed when Claude refuses the key itself; the key is never printed. */
export const keyRefusedMessage =
  'Claude refused ANTHROPIC_API_KEY (expired, deleted or wrong). AI writing fails until it is replaced.';

const claudeClient = (config: Extract<LlmConfig, { provider: 'anthropic' }>) =>
  new AnthropicLlmClient({
    apiKey: config.apiKey,
    ...(config.model === null ? {} : { model: config.model }),
    onKeyRefused: () => {
      process.stderr.write(`${keyRefusedMessage}\n`);
    },
  });

/** At start: a free check that Claude accepts the key, so a bad key shows in the log at once. */
export async function checkClaudeKey(config: LlmConfig): Promise<string> {
  if (config.provider === 'local') return 'AI key check skipped (local model).';
  const found = await claudeClient(config).checkKey();
  if (found === 'refused') return keyRefusedMessage;
  return found === 'ok'
    ? 'Claude accepted the API key.'
    : 'Claude could not be reached to check the API key.';
}

/** Claude reports each call's token usage (numbers only) to stdout, to watch cache hit rates. */
function llmClient(config: LlmConfig): LlmClient {
  if (config.provider === 'local') return new LocalLlmClient(localReply);
  const claude = claudeClient(config);
  return new UsageReportingLlmClient(claude, (usage) => {
    process.stdout.write(`${formatUsage(usage)}\n`);
  });
}

/** The study helper's model: Claude Haiku, or the local stand-in. */
function helperClient(config: LlmConfig): LlmClient {
  if (config.provider === 'local') return new LocalLlmClient(localReply);
  const haiku = new AnthropicLlmClient({
    apiKey: config.apiKey,
    ...studyHelperClaude,
    onKeyRefused: () => {
      process.stderr.write(`${keyRefusedMessage}\n`);
    },
  });
  return new UsageReportingLlmClient(haiku, (usage) => {
    process.stdout.write(`${formatUsage(usage)}\n`);
  });
}

/** Web search for "Add sources": Claude's search tool, or a free stand-in with the local model. */
function webSearchClient(config: LlmConfig): WebSearchClient {
  if (config.provider === 'local') return new LocalWebSearchClient();
  const claude = new AnthropicWebSearchClient({
    apiKey: config.apiKey,
    ...(config.model === null ? {} : { model: config.model }),
  });
  return new ReportingWebSearchClient(claude, (line) => {
    process.stdout.write(`${line}\n`);
  });
}

function textToSpeech(config: TtsConfig): TextToSpeech {
  if (config.provider === 'local') return new LocalTextToSpeech();
  return new OpenAiTextToSpeech({ apiKey: config.apiKey });
}

/** Illustrations for course lessons: OpenAI, a free stand-in for tests, or none on the live site. */
function pictureMaker(config: PictureConfig): PictureMaker {
  if (config.provider === 'local') return new LocalPictureMaker();
  if (config.provider === 'none') return new UnavailablePictureMaker();
  return new OpenAiPictureMaker({
    apiKey: config.apiKey,
    ...(config.model === undefined ? {} : { model: config.model }),
  });
}

/** Email wording, from the translations, branded for the site; the same templates the web app uses. */
export const mailTemplatesFor = (appUrl: string): MailTemplates => emailTemplates(appUrl);

/** The configured mailer; nothing is sent to addresses that can never receive mail. */
function mailerFor(config: MailConfig, db: ReturnType<typeof createDatabase>): Mailer {
  return new SkipUndeliverableMail(deliveringMailer(config, db));
}

/**
 * Reads forwarded emails from Resend; with the stand-in mailer there is nothing to read, so every
 * notice is skipped.
 */
function receivedMailFor(config: MailConfig): ReceivedMailReader {
  return config.provider === 'resend'
    ? new ResendReceivedMailReader({
        apiKey: config.apiKey,
        log: (line) => process.stdout.write(line),
      })
    : { read: () => Promise.resolve(err('not_found' as const)) };
}

function deliveringMailer(config: MailConfig, db: ReturnType<typeof createDatabase>): Mailer {
  return config.provider === 'resend'
    ? loggedMailer(
        new ResendMailer({
          apiKey: config.apiKey,
          from: config.from,
          ...(config.replyTo === undefined ? {} : { replyTo: config.replyTo }),
        }),
        (line) => process.stdout.write(line),
      )
    : new LocalMailer(db);
}

/**
 * Sending grades to schools' course systems (LTI), when it is on: signed with the tool's key,
 * sealed as the web app seals it (a fixed key for the pretend course system).
 */
function ltiHandlers(
  config: LtiConfig,
  db: ReturnType<typeof createDatabase>,
  deps: ReturnType<typeof createPostgresRepositories> & {
    readonly ids: UuidIdGenerator;
    readonly clock: SystemClock;
  },
): JobHandler[] {
  if (config.provider === 'off') return [];
  const tokens = new NodeRandomTokenGenerator();
  const cipher = new AesGcmCipher(
    config.provider === 'local' ? localLtiSealKey() : config.encryptionKey,
  );
  const toolKeys = new PostgresToolKeyStore(db, { cipher, tokens, clock: deps.clock });
  return [
    new LtiGradeSendHandler({
      ...deps,
      ltiGrades: new HttpLtiGradesClient({ signer: toolKeys, clock: deps.clock, tokens }),
    }),
  ];
}

/** Google Search Console and Bing Webmaster Tools, or their stand-ins when no key is set. */
export function searchSources(config: SeoConfig, clock: Clock): SearchPerformanceSource[] {
  const { google, bing } = config;
  return [
    google.provider === 'google'
      ? new GoogleSearchConsole({ ...google, clock })
      : google.provider === 'sample'
        ? new SampleSearchSource('google')
        : new UnconnectedSearchSource('google'),
    bing.provider === 'bing'
      ? new BingWebmaster(bing)
      : bing.provider === 'sample'
        ? new SampleSearchSource('bing')
        : new UnconnectedSearchSource('bing'),
  ];
}

/** What the weekly site audit reads the website and checks its speed with. */
export function siteAuditSources(config: SeoConfig): {
  readonly siteReader: SiteReader;
  readonly pageSpeed: PageSpeedSource;
} {
  const { site, pageSpeed } = config;
  return {
    siteReader:
      site.provider === 'web'
        ? new WebSiteReader({ siteUrl: site.siteUrl })
        : new SampleSiteReader(site.siteUrl),
    pageSpeed:
      pageSpeed.provider === 'google'
        ? new GooglePageSpeed(pageSpeed)
        : pageSpeed.provider === 'sample'
          ? new SamplePageSpeed()
          : new UnconnectedPageSpeed(),
  };
}

const writeLine = (line: string) => {
  process.stdout.write(line);
};

/** Where Business health reads its numbers: the real accounts, made-up samples, or none yet. */
export function healthSources(config: HealthConfig): {
  readonly income: IncomeSource;
  readonly aiCost: AiCostSource;
  readonly hostingBill: MonthToDateBill;
} {
  const off = new UnconnectedHealthSource();
  const { stripe, anthropic, bunny } = config;
  return {
    income:
      stripe.provider === 'stripe'
        ? new StripeIncome(createStripeClient(stripe.secretKey))
        : stripe.provider === 'sample'
          ? new SampleIncomeSource()
          : off,
    aiCost:
      anthropic.provider === 'anthropic'
        ? new AnthropicCostReport({ adminKey: anthropic.adminKey, log: writeLine })
        : anthropic.provider === 'sample'
          ? new SampleAiCostSource()
          : off,
    hostingBill:
      bunny.provider === 'bunny'
        ? new BunnyMonthBill({ apiKey: bunny.apiKey, log: writeLine })
        : bunny.provider === 'sample'
          ? new SampleMonthToDateBill()
          : off,
  };
}

const sampleHealth: HealthConfig = {
  stripe: { provider: 'sample' },
  anthropic: { provider: 'sample' },
  bunny: { provider: 'sample' },
};

/** The job runner: every job kind the worker handles is registered here. */
export function createJobRunner(
  database: DatabaseConfig,
  llm: LlmConfig,
  tts: TtsConfig,
  mail: MailConfig,
  lti: LtiConfig,
  /** The business assistant's monthly AI budget, in US cents. */
  businessCapCents: number,
  seo: SeoConfig,
  health: HealthConfig = sampleHealth,
  pictures: PictureConfig = { provider: 'local' },
) {
  const db = createDatabase(database.databaseUrl);
  const ids = new UuidIdGenerator();
  const clock = new SystemClock();
  const jobs = new PostgresJobQueue(db, ids);
  const model = llmClient(llm);
  const repos = createPostgresRepositories(db);
  const { generations, assignments, submissions, classes, learningPaths } = repos;
  const files = new PostgresFileStore(db);
  // The blog's AI jobs are priced as they run and count against the business assistant's cap.
  const blogMeter = new TokenCostMeter(aiPrices['claude-sonnet-5-5']);
  const blogModel = new UsageReportingLlmClient(model, blogMeter.add);
  const blogDeps = {
    ...repos,
    meter: blogMeter,
    ids,
    clock,
    capCents: businessCapCents,
    blogTopicSuggester: new BlogTopicAgent(blogModel),
    blogPostWriter: new BlogPostAgent(blogModel),
    blogTranslator: new BlogTranslationAgent(blogModel),
  };
  // The website's search numbers: once a day from 6:00 Puerto Rico time, or when a super admin
  // asks (free API calls, no AI).
  const collectSeo = new CollectSeoData({
    clock,
    seoReports: repos.seoReports,
    searchSources: searchSources(seo, clock),
  });
  // The weekly site audit: every page in the sitemap, and the main pages' speed (free, no AI).
  const auditDeps = {
    ...siteAuditSources(seo),
    clock,
    jobs,
    siteAudits: repos.siteAudits,
    userDirectory: repos.userDirectory,
  };
  const scheduleSiteAudit = new ScheduleSiteAudit(auditDeps);
  // The SEO agent: after each audit (or "Suggest fixes now") it drafts better search titles and
  // descriptions for blog posts, priced as it runs against the business assistant's cap.
  const seoMeter = new TokenCostMeter(aiPrices['claude-sonnet-5-5']);
  const snippetDeps = {
    ...repos,
    jobs,
    ids,
    clock,
    capCents: businessCapCents,
    meter: seoMeter,
    snippetWriter: new SnippetAgent(new UsageReportingLlmClient(model, seoMeter.add)),
  };
  const scheduleSnippetFixes = new ScheduleSnippetFixes(snippetDeps);
  // The founder's inbox: each email from a lead or customer gets a draft reply (about 1 cent),
  // priced against the business assistant's cap; one that may be about a student is not drafted.
  const inboxMeter = new TokenCostMeter(aiPrices['claude-sonnet-5-5']);
  // Weekly social posts: each Monday from 8:00, a LinkedIn and a YouTube draft per language
  // about the week's blog posts (about 3 cents), priced against the business assistant's cap.
  const socialMeter = new TokenCostMeter(aiPrices['claude-sonnet-5-5']);
  const socialDeps = {
    ...repos,
    jobs,
    ids,
    clock,
    capCents: businessCapCents,
    meter: socialMeter,
    socialWriter: new SocialAgent(new UsageReportingLlmClient(model, socialMeter.add)),
  };
  const scheduleSocialPosts = new ScheduleSocialPosts(socialDeps);
  const outreachMeter = new TokenCostMeter(aiPrices['claude-sonnet-5-5']);
  const inboxHandler = new InboxEmailHandler({
    ...repos,
    ids,
    clock,
    capCents: businessCapCents,
    meter: inboxMeter,
    reader: receivedMailFor(mail),
    inboxWriter: new InboxReplyAgent(new UsageReportingLlmClient(model, inboxMeter.add)),
  });
  // Business health: what customers paid, the Claude and Bunny bills, read once a day or on request.
  const healthDeps = { health: repos.businessHealth, clock, ...healthSources(health) };
  const refreshHealth = new RefreshBusinessHealth(healthDeps);
  // Lessons of courses, with their illustrations.
  const courseDeps = {
    ...repos,
    ids,
    clock,
    files,
    pictureMaker: pictureMaker(pictures),
    pictureCleaner: new MetadataPictureCleaner(),
  };
  const handlers = new JobHandlerRegistry([
    new HealthRefreshHandler(healthDeps),
    new SeoCollectHandler({ collect: collectSeo }),
    new SiteAuditHandler({ run: new RunSiteAudit(auditDeps) }),
    new SnippetFixesHandler(snippetDeps),
    inboxHandler,
    new SocialPostsHandler(socialDeps),
    // "Add sources" on AI Assistant content: trusted sites only, on the teacher's request.
    new GenerationSourcesHandler({
      ...repos,
      clock,
      sourceFinder: new SourceAgent(webSearchClient(llm)),
    }),
    // Outreach letters to leads, on the founder's request (about 1 cent each).
    new OutreachLetterHandler({
      ...repos,
      clock,
      capCents: businessCapCents,
      meter: outreachMeter,
      outreachWriter: new OutreachAgent(new UsageReportingLlmClient(model, outreachMeter.add)),
    }),
    new BlogTopicsHandler(blogDeps),
    new BlogDraftHandler(blogDeps),
    new BlogTranslateHandler(blogDeps),
    new BlogAutoPostHandler(blogDeps),
    new BlogAutoPostHandler(blogDeps, {
      kind: 'resource',
      topics: new ResourceTopicAgent(blogModel),
      writer: new ResourceWriterAgent(blogModel),
    }),
    new LessonPlanDraftHandler({
      drafter: new LessonPlanner(model),
      curriculumGuides: repos.curriculumGuides,
      schoolStandards: repos.schoolStandards,
    }),
    new GenerationHandler({
      writer: new ContentWriter(model),
      curriculumGuides: repos.curriculumGuides,
      schoolStandards: repos.schoolStandards,
      generations,
      ids,
      clock,
      jobs,
    }),
    new PresentationDraftHandler(new PresentationWriter(model)),
    new RubricDraftHandler(new RubricWriter(model)),
    new SpeechHandler({ tts: textToSpeech(tts), files }),
    new PdfImportHandler({
      files,
      pdfText: new UnpdfTextExtractor(),
      questionExtractor: new QuestionExtractor(model),
    }),
    new CurriculumReadHandler({
      files,
      curriculumGuides: repos.curriculumGuides,
      readers: { pdf: new UnpdfTextExtractor(), docx: new DocxTextExtractor() },
      clock,
    }),
    new GradingHandler({
      assignments,
      submissions,
      classes,
      studentProfiles: repos.studentProfiles,
      grader: new SubmissionGrader(model),
    }),
    new GameDraftHandler({
      schoolStandards: repos.schoolStandards,
      gameWriter: new GameWriter(model),
    }),
    new GameExplanationsHandler({
      games: repos.games,
      explanationWriter: new ExplanationWriter(model),
    }),
    new LessonMisconceptionsHandler({
      ...repos,
      misconceptionWriter: new MisconceptionWriter(model),
    }),
    new StandardSuggestionsHandler({
      schoolStandards: repos.schoolStandards,
      assignments,
      standardsSuggester: new StandardsSuggester(model),
    }),
    new AdaptationHandler({ assignments, assignmentAdapter: new AssignmentAdapter(model) }),
    new GameAdaptationHandler({ games: repos.games, gameAdapter: new GameAdapter(model) }),
    new SupportPlanHandler({
      ...repos,
      supportPlanWriter: new SupportPlanWriter(model),
    }),
    new StudentInsightHandler({
      ...repos,
      insightWriter: new InsightWriter(model),
      clock,
    }),
    new LearningPathHandler({ pathWriter: new PathWriter(model), learningPaths, ids, clock }),
    new FamilyCardHandler({
      ...repos,
      ids,
      clock,
      familyCardWriter: new FamilyCardWriter(model),
    }),
    new ProjectHandler({ ...repos, ids, clock, projectWriter: new ProjectWriter(model) }),
    new CourseOutlineHandler({
      ...repos,
      ids,
      clock,
      courseOutlineWriter: new CourseOutlineWriter(model),
    }),
    new CourseLessonHandler({ ...courseDeps, courseLessonWriter: new CourseLessonWriter(model) }),
    new CoursePictureHandler(courseDeps),
    new CourseSourcesHandler({
      ...repos,
      clock,
      sourceFinder: new SourceAgent(webSearchClient(llm)),
    }),
    new ReflectionCoachHandler({ ...repos, clock, reflectionCoach: new ReflectionCoach(model) }),
    new MaterialReviewHandler({
      ...repos,
      ids,
      clock,
      materialReviewer: new MaterialReviewer(model),
    }),
    new TranslateFamilyCardHandler({
      familyCards: repos.familyCards,
      messageTranslator: new MessageTranslator(model),
    }),
    new TranslateEmailHandler({
      prepBatches: repos.prepBatches,
      messageTranslator: new MessageTranslator(model),
    }),
    new PrepStepHandler({
      prepBatches: repos.prepBatches,
      jobs,
      clock,
      runners: makePrepRunners({
        drafter: new LessonPlanner(model),
        presentationDrafter: new PresentationWriter(model),
        contentWriter: new ContentWriter(model),
        quizWriter: new QuizWriter(model),
        lessonPlans: repos.lessonPlans,
        curriculumGuides: repos.curriculumGuides,
        schoolStandards: repos.schoolStandards,
      }),
    }),
    new AnnouncementEmailHandler({
      ...repos,
      mailer: mailerFor(mail, db),
      mailTemplates: mailTemplatesFor(mail.appUrl),
    }),
    ...ltiHandlers(lti, db, { ...repos, ids, clock }),
  ]);
  const sweep = new SweepStaleJobs({ jobs, clock });
  const reminders = new SendTrialReminders({
    subscriptions: repos.subscriptions,
    trialReminders: repos.trialReminders,
    users: repos.users,
    mailer: mailerFor(mail, db),
    mailTemplates: mailTemplatesFor(mail.appUrl),
    clock,
    appUrl: mail.appUrl,
  });
  // The automatic emails to leads and new accounts, while a super admin has them switched on.
  const followUps = new SendFollowUps({
    ...repos,
    mailer: mailerFor(mail, db),
    mailTemplates: mailTemplatesFor(mail.appUrl),
    tokens: new NodeRandomTokenGenerator(),
    tokenHasher: new Sha256TokenHasher(),
    clock,
    appUrl: mail.appUrl,
  });
  // The morning brief's AI calls are priced as they come back, against its monthly cap. Prices
  // are Sonnet 5.5's, the model the app uses.
  const briefMeter = new TokenCostMeter(aiPrices['claude-sonnet-5-5']);
  const dailyBrief = new RunDailyBrief({
    briefs: repos.businessBriefs,
    seoReports: repos.seoReports,
    aiSpend: repos.aiSpend,
    businessMetrics: repos.businessMetrics,
    briefWriter: new BriefWriter(new UsageReportingLlmClient(model, briefMeter.add)),
    meter: briefMeter,
    userDirectory: repos.userDirectory,
    mailer: mailerFor(mail, db),
    mailTemplates: mailTemplatesFor(mail.appUrl),
    clock,
    capCents: businessCapCents,
    appUrl: mail.appUrl,
    briefTo: mail.briefTo,
  });
  // Monday's email of last week's numbers, with 2 or 3 short AI notes (about 2 cents), priced
  // against the business assistant's cap like the brief.
  const healthMeter = new TokenCostMeter(aiPrices['claude-sonnet-5-5']);
  const weeklyHealth = new SendWeeklyHealthReport({
    health: repos.businessHealth,
    growth: repos.growth,
    notesWriter: new HealthNotesAgent(new UsageReportingLlmClient(model, healthMeter.add)),
    meter: healthMeter,
    aiSpend: repos.aiSpend,
    capCents: businessCapCents,
    userDirectory: repos.userDirectory,
    mailer: mailerFor(mail, db),
    mailTemplates: mailTemplatesFor(mail.appUrl),
    clock,
    appUrl: mail.appUrl,
    briefTo: mail.briefTo,
  });
  // The blog's content plan: approved posts go out when their slot comes, and once a day (or
  // when a super admin asks) the assistant starts drafting the posts missing from the week.
  const publishDuePosts = new PublishDueBlogPosts({ blogPosts: repos.blogPosts, clock });
  const fillBlogQueue = new FillBlogQueue({
    blogPosts: repos.blogPosts,
    blogPlans: repos.blogPlans,
    jobs,
    userDirectory: repos.userDirectory,
    aiSpend: repos.aiSpend,
    clock,
    capCents: businessCapCents,
  });
  const runChat = new RunNextChatTurn({ ...repos, chatbot: new ChatbotAgent(model) });
  const sweepChats = new SweepOldChats({ chatSessions: repos.chatSessions, clock });
  const runHelper = new RunNextStudyHelperTurn({
    ...repos,
    clock,
    studyHelper: new StudyHelper(helperClient(llm)),
  });
  const sweepHelper = new SweepOldHelperTurns({ ...repos, clock });
  const deleteSchools = new DeleteDueSchools({ ...repos, clock });
  const eraseSamples = new EraseEndedSampleSchools({ ...repos, clock });
  const eraseApplications = new EraseExpiredApplications({ ...repos, clock });
  const runJobs = new RunNextJob({ jobs, handlers });
  return {
    runNext: {
      execute: chatFirst(
        () => runChat.execute(),
        chatFirst(
          () => runHelper.execute(),
          () => runJobs.execute(),
        ),
      ),
    },
    /**
     * Once a minute: stale jobs, old chats, schools whose deletion hold is over, sample schools
     * that have ended, applications past their keeping time, trial reminders and the automatic emails to leads (each goes out once, when mail reaches people), the website's search
     * numbers, the weekly site audit and the SEO agent's drafts for it, the day's business brief, then the blog's scheduled posts and the assistant's week of drafts.
     */
    housekeeping: async () => {
      const swept = await sweep.execute();
      await sweepChats.execute();
      await sweepHelper.execute();
      await deleteSchools.execute();
      await eraseSamples.execute();
      await eraseApplications.execute();
      if (mail.delivers) await reminders.execute();
      if (mail.delivers) await followUps.execute();
      await collectSeo.execute();
      await scheduleSiteAudit.execute();
      await scheduleSnippetFixes.execute();
      await scheduleSocialPosts.execute();
      // From 6:00 Puerto Rico time, once a day: free reads of Stripe, Anthropic and Bunny.
      await refreshHealth.execute();
      // From Monday 7:00, once a week: last week's numbers by email.
      if (mail.delivers) await weeklyHealth.execute();
      // From 7:00 Puerto Rico time, once a day (about 20 seconds of AI writing).
      await dailyBrief.execute();
      await publishDuePosts.execute();
      await fillBlogQueue.execute();
      return swept;
    },
    close: () => db.destroy(),
  };
}

/** Opens a connection, applies pending migrations and closes it again. */
export async function runMigrations({ databaseUrl }: DatabaseConfig) {
  const db = createDatabase(databaseUrl);
  try {
    return await migrateToLatest(db);
  } finally {
    await db.destroy();
  }
}

/** Makes sure Stripe has a product and price for every plan in the catalog. */
export function setUpStripePrices({ secretKey }: StripeConfig) {
  return ensureStripePrices(createStripeClient(secretKey));
}
