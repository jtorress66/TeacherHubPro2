import type { StandardsListId, StateListId } from './standards-list-ids.ts';

/** Which standards a state's schools work with, as the app can offer them. */
export type StateStandards =
  StateListId | 'puerto_rico' | 'commonCore' | 'commonCoreEnglish' | 'own';

export interface UsState {
  readonly standards: StateStandards;
  /** The state's official page for its standards; null where it has none that opens for everyone. */
  readonly page: string | null;
}

/** The built-in list for a state; null when its schools add the state's own. */
export const listForState: Readonly<Record<StateStandards, StandardsListId | null>> = {
  texas: 'texas',
  washington: 'washington',
  new_jersey: 'new_jersey',
  montana: 'montana',
  puerto_rico: 'puerto_rico',
  commonCore: 'common_core',
  commonCoreEnglish: 'common_core',
  own: null,
};

/**
 * The 50 states, D.C. and Puerto Rico, read from each education agency's own site in December
 * 2026. "Common Core" only where the state says it uses it today: many states started from it and
 * changed it, and their schools need the state's own words.
 */
export const usStates = {
  AL: { standards: 'own', page: 'https://www.alabamaachieves.org/acad-stand/' },
  AK: { standards: 'own', page: 'https://education.alaska.gov/standards' },
  AZ: { standards: 'own', page: 'https://www.azed.gov/k-12-academic-standards' },
  AR: {
    standards: 'own',
    page: 'https://dese.ade.arkansas.gov/Offices/learning-services/curriculum-support/arkansas-academic-standards',
  },
  CA: { standards: 'own', page: 'https://www.cde.ca.gov/be/st/ss/' },
  CO: { standards: 'own', page: 'https://ed.cde.state.co.us/standardsandinstruction/standards' },
  CT: {
    standards: 'commonCore',
    page: 'https://portal.ct.gov/SDE/Academic-Office/CT-Learning-Hub/K-12-Model-Curricula-Hub/Educational-Standards-for-Curricula-Alignment',
  },
  DE: {
    standards: 'commonCore',
    page: 'https://education.delaware.gov/educators/academic-support/standards-and-assessments/',
  },
  DC: { standards: 'commonCore', page: 'https://osse.dc.gov/service/dc-standards-learning' },
  FL: { standards: 'own', page: 'https://www.cpalms.org/public/search/Standard' },
  GA: { standards: 'own', page: 'https://case.georgiastandards.org/' },
  HI: {
    standards: 'own',
    page: 'https://hawaiipublicschools.org/academics/subject-matter-standards/',
  },
  ID: {
    standards: 'own',
    page: 'https://www.sde.idaho.gov/about-us/departments/content-and-curriculum/idaho-content-standards/',
  },
  IL: { standards: 'commonCore', page: 'https://www.isbe.net/Pages/Standards-Courses.aspx' },
  IN: { standards: 'own', page: 'https://www.in.gov/doe/students/indiana-academic-standards/' },
  IA: { standards: 'own', page: 'https://educate.iowa.gov/pk-12/standards/academics' },
  KS: { standards: 'own', page: 'https://www.ksde.gov/student-success/standards' },
  KY: { standards: 'own', page: 'https://kystandards.org/home/ky-acad-standards/' },
  LA: {
    standards: 'own',
    page: 'https://doe.louisiana.gov/school-system-leaders/academic-strategy/louisiana-student-standards',
  },
  ME: {
    standards: 'own',
    page: 'https://www.maine.gov/doe/learning/diplomas/MaineLearningResults',
  },
  MD: { standards: 'own', page: 'https://msde.maryland.gov/academics/subjects' },
  MA: { standards: 'own', page: 'https://www.doe.mass.edu/frameworks/current.html' },
  MI: { standards: 'commonCore', page: 'https://www.michigan.gov/mde/services/academic-standards' },
  MN: { standards: 'own', page: 'https://education.mn.gov/mde/dse/stds/' },
  MS: {
    standards: 'own',
    page: 'https://mdek12.org/academiceducation/mississipp-college-and-career-readiness-standards/',
  },
  MO: {
    standards: 'own',
    page: 'https://dese.mo.gov/college-career-readiness/curriculum/missouri-learning-standards',
  },
  MT: {
    standards: 'montana',
    page: 'https://opi.mt.gov/Educators/Teaching-Learning/K-12-Content-Standards/',
  },
  NE: { standards: 'own', page: 'https://www.education.ne.gov/contentareastandards/' },
  NV: {
    standards: 'commonCore',
    page: 'https://doe.nv.gov/offices/office-of-teaching-and-learning',
  },
  NH: {
    standards: 'own',
    page: 'https://www.education.nh.gov/who-we-are/division-of-learner-support/bureau-of-instructional-support/career-and-college-ready-standards',
  },
  NJ: { standards: 'new_jersey', page: 'https://www.nj.gov/education/standards/' },
  NM: {
    standards: 'commonCore',
    page: 'https://web.ped.nm.gov/bureaus/instructional-materials/new-mexico-adopted-content-standards/',
  },
  NY: {
    standards: 'own',
    page: 'https://www.nysed.gov/standards-instruction/nys-p-12-learning-standards-content-area',
  },
  NC: {
    standards: 'own',
    page: 'https://www.dpi.nc.gov/districts-schools/classroom-resources/office-teaching-and-learning/standard-course-study',
  },
  ND: {
    standards: 'own',
    page: 'https://www.nd.gov/dpi/districtsschools/north-dakota-education-content-standards',
  },
  OH: {
    standards: 'own',
    page: 'https://education.ohio.gov/Topics/Learning-in-Ohio/OLS-Graphic-Sections/Learning-Standards',
  },
  OK: {
    standards: 'own',
    page: 'https://oklahoma.gov/education/services/standards-learning/oklahoma-academic-standards.html',
  },
  OR: {
    standards: 'own',
    page: 'https://www.oregon.gov/ode/educator-resources/standards/Pages/default.aspx',
  },
  PA: {
    standards: 'own',
    page: 'https://www.pa.gov/agencies/stateboard/resources/regulations--policy/state-academic-standards',
  },
  PR: { standards: 'puerto_rico', page: null },
  RI: { standards: 'own', page: 'https://ride.ri.gov/instruction-assessment/content-standards' },
  SC: { standards: 'own', page: 'https://ed.sc.gov/instruction/standards/' },
  SD: { standards: 'own', page: 'https://doe.sd.gov/contentstandards/' },
  TN: { standards: 'own', page: 'https://www.tn.gov/education/districts/academic-standards.html' },
  TX: {
    standards: 'texas',
    page: 'https://tea.texas.gov/curriculum-and-instruction/texas-essential-knowledge-and-skills-teks',
  },
  UT: { standards: 'own', page: 'https://www.schools.utah.gov/curr/utahcorestandards' },
  VT: { standards: 'commonCore', page: 'https://education.vermont.gov/learning/content-areas' },
  VA: {
    standards: 'own',
    page: 'https://www.doe.virginia.gov/teaching-learning-assessment/k-12-standards-instruction/standards-of-learning',
  },
  WA: {
    standards: 'washington',
    page: 'https://ospi.k12.wa.us/student-success/learning-standards-instructional-materials',
  },
  WV: { standards: 'own', page: 'https://wvde.us/academics/content-standards-policies' },
  WI: { standards: 'own', page: 'https://dpi.wi.gov/standards' },
  WY: {
    standards: 'commonCoreEnglish',
    page: 'https://edu.wyoming.gov/transparency/content-performance-standards/content-areas/',
  },
} as const satisfies Readonly<Record<string, UsState>>;

export type UsStateCode = keyof typeof usStates;

export const isUsState = (value: string): value is UsStateCode => Object.hasOwn(usStates, value);
