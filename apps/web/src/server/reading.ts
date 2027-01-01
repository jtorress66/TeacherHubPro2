import type { PublishedPostItem } from '@thp/application';
import { blogCategories, type BlogCategory, type BlogPost } from '@thp/domain';

// What goes with an article: a free printable on the same topic, where to read more, and whether
// the founder wrote it. Posts are known by their English address, whatever language is read.

export interface ReadingSource {
  readonly title: string;
  /** Who published it, and when. */
  readonly from: string;
  readonly url: string;
}

const wwc = 'What Works Clearinghouse, U.S. Department of Education';

/** Checked one by one on 2026-12-31: each title, author and year is what its publisher states. */
const sources = {
  studying: {
    title: 'Organizing Instruction and Study to Improve Student Learning',
    from: `${wwc}, 2007`,
    url: 'https://ies.ed.gov/ncee/wwc/PracticeGuide/1',
  },
  data: {
    title: 'Using Student Achievement Data to Support Instructional Decision Making',
    from: `${wwc}, 2009`,
    url: 'https://ies.ed.gov/ncee/wwc/PracticeGuide/12',
  },
  reading: {
    title: 'Improving Reading Comprehension in Kindergarten Through 3rd Grade',
    from: `${wwc}, 2010`,
    url: 'https://ies.ed.gov/ncee/wwc/PracticeGuide/14',
  },
  learners: {
    title:
      'Teaching Academic Content and Literacy to English Learners in Elementary and Middle School',
    from: `${wwc}, 2014`,
    url: 'https://ies.ed.gov/ncee/wwc/PracticeGuide/19',
  },
  readAloud: {
    title:
      'Does Use of Text-to-Speech and Related Read-Aloud Tools Improve Reading Comprehension for Students With Reading Disabilities? A Meta-Analysis',
    from: 'Wood, Moxley, Tighe and Wagner, Journal of Learning Disabilities, 2017',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5494021/',
  },
  udl: {
    title: 'The UDL Guidelines',
    from: 'CAST',
    url: 'https://udlguidelines.cast.org/',
  },
  feedback: {
    title: 'The Power of Feedback',
    from: 'Hattie and Timperley, Review of Educational Research, 2007',
    url: 'https://doi.org/10.3102/003465430298487',
  },
  families: {
    title: 'Parental involvement on student academic achievement: A meta-analysis',
    from: 'Castro and others, Educational Research Review, 2015',
    url: 'https://doi.org/10.1016/j.edurev.2015.01.002',
  },
  ai: {
    title: 'Guidance for generative AI in education and research',
    from: 'UNESCO, 2023',
    url: 'https://www.unesco.org/en/articles/guidance-generative-ai-education-and-research',
  },
  ferpa: {
    title: 'FERPA: Protecting Student Privacy',
    from: 'U.S. Department of Education',
    url: 'https://studentprivacy.ed.gov/ferpa',
  },
  puertoRico: {
    title: 'Departamento de Educación de Puerto Rico',
    from: 'Portal oficial',
    url: 'https://de.pr.gov/',
  },
} as const satisfies Readonly<Record<string, ReadingSource>>;

interface Companions {
  /** The English address of the printable that goes with the article. */
  readonly printable: string;
  readonly sources?: readonly (keyof typeof sources)[];
}

const weekly = 'weekly-lesson-plan-template-printable';
const homeWeek = 'homeschool-weekly-schedule-template-printable';
const homeLog = 'homeschool-daily-learning-log-printable';
const rubric = 'writing-rubric-template-for-grading-essays-and-projects-printable';
const exitTicket = 'exit-ticket-templates-for-the-last-five-minutes-of-class-printable';
const unit = 'unit-plan-template-map-a-unit-from-goals-to-final-assessment-printable';
const profile = 'student-profile-one-page-summary-template-printable';

export const articleCompanions: Readonly<Record<string, Companions>> = {
  'how-to-differentiate-instruction-in-a-mixed-ability-class-with-learning-paths': {
    printable: exitTicket,
    sources: ['udl', 'data'],
  },
  'how-to-adapt-one-lesson-for-a-multilingual-classroom': {
    printable: 'bilingual-spanish-english-lesson-plan-template-for-puerto-rico-classrooms',
    sources: ['learners', 'udl'],
  },
  'how-to-align-your-lesson-plans-with-puerto-rico-department-of-education': {
    printable: 'bilingual-spanish-english-lesson-plan-template-for-puerto-rico-classrooms',
    sources: ['puertoRico'],
  },
  'homeschool-learning-paths-let-each-child-move-at-their-own-pace': {
    printable: homeLog,
    sources: ['studying'],
  },
  'what-can-a-homeschool-parent-do-in-one-workspace-a-week-in-the-life-walkthrough': {
    printable: homeWeek,
  },
  'how-to-run-a-7-day-software-trial-with-your-teaching-team': { printable: weekly },
  'how-to-use-google-classroom-with-an-ai-lesson-planner': { printable: weekly },
  'how-to-use-read-aloud-support-for-students-who-struggle-with-reading': {
    printable: profile,
    sources: ['readAloud', 'reading'],
  },
  'how-to-turn-a-lesson-plan-into-a-slide-presentation-in-minutes': { printable: weekly },
  'homeschool-software-free-trial-what-to-test-in-the-first-7-days': { printable: homeLog },
  'homeschooling-several-ages-at-once-how-to-plan-lessons-for-every-child-without': {
    printable: homeWeek,
  },
  'homeschool-record-keeping-what-to-track-all-year-and-how-to-keep-it-simple': {
    printable: homeLog,
  },
  'what-should-a-homeschool-planning-tool-include-a-checklist-for-parents': {
    printable: homeWeek,
  },
  'how-to-track-homeschool-attendance-and-instructional-days-without-a-paper-log': {
    printable: homeLog,
  },
  'can-teachers-trust-ai-how-teacherhubpro-backs-its-ai-with-sources': {
    printable: exitTicket,
    sources: ['ai'],
  },
  'how-to-make-a-homeschool-report-card-for-each-child-without-a-spreadsheet': {
    printable: 'student-progress-report-template-for-families-printable',
  },
  'how-to-set-up-your-classes-and-rosters-at-the-start-of-the-school-year': {
    printable: 'printable-attendance-sheet-template',
  },
  'ai-in-school-districts-transforming-education-empowering-teachers-and-preparing': {
    printable: unit,
    sources: ['ai', 'ferpa'],
  },
  'how-to-grade-student-work-faster-with-ai-grading-and-still-give-meaningful': {
    printable: rubric,
    sources: ['feedback'],
  },
  'how-to-plan-a-full-week-of-lessons-in-one-sitting-with-an-ai-lesson-planner': {
    printable: weekly,
  },
  'how-to-use-educational-games-and-live-games-to-review-for-a-test-without-losing': {
    printable: exitTicket,
    sources: ['studying'],
  },
  'how-to-keep-parents-informed-without-sending-endless-emails': {
    printable: 'parent-communication-log-template-printable',
    sources: ['families'],
  },
  'how-to-homeschool-with-a-lesson-planner-gradebook-and-learning-paths': {
    printable: homeWeek,
  },
  'how-to-build-a-student-profile-that-shows-grades-attendance-and-progress-in-one': {
    printable: profile,
    sources: ['data', 'ferpa'],
  },
  'how-to-turn-a-pdf-worksheet-into-an-online-test-students-can-take-today': {
    printable: exitTicket,
    sources: ['studying'],
  },
  'how-to-create-substitute-teacher-packets-in-minutes-when-you-re-out-sick': {
    printable: 'substitute-teacher-plan-checklist-printable',
  },
  'how-to-use-ai-in-your-classroom-without-losing-your-voice-as-a-teacher': {
    printable: rubric,
    sources: ['ai'],
  },
};

const englishSlug = (post: BlogPost): string | undefined =>
  post.translations.find((version) => version.locale === 'en')?.slug;

const companionsOf = (post: BlogPost): Companions | undefined =>
  articleCompanions[englishSlug(post) ?? ''];

/**
 * The printable that goes with an article: the one chosen for it, otherwise the newest on its
 * topic. Null when the reader's language has none.
 */
export function printableFor(
  article: BlogPost,
  resources: readonly PublishedPostItem[],
): PublishedPostItem | null {
  const chosen = companionsOf(article)?.printable;
  return (
    resources.find(({ post }) => chosen !== undefined && englishSlug(post) === chosen) ??
    resources.find(({ post }) => post.category === article.category) ??
    null
  );
}

/** Research and official guides on the article's topic; none for an article without them. */
export const sourcesFor = (article: BlogPost): readonly ReadingSource[] =>
  (companionsOf(article)?.sources ?? []).map((id) => sources[id]);

const founderNames: readonly string[] = ['Juan Torres', 'Juan H. Torres-Figueroa'];

/** Whether the byline is the founder's, whose biography is on the About page. */
export const isByFounder = (post: Pick<BlogPost, 'author'>): boolean =>
  founderNames.includes(post.author.trim());

/** Posts under each topic, in the topics' order; a topic with none is left out. */
export const byTopic = (
  items: readonly PublishedPostItem[],
): readonly { readonly category: BlogCategory; readonly items: readonly PublishedPostItem[] }[] =>
  blogCategories
    .map((category) => ({
      category,
      items: items.filter(({ post }) => post.category === category),
    }))
    .filter((topic) => topic.items.length > 0);
