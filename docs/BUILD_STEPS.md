# TeacherHubPro — Build Steps

Place this file at `docs/BUILD_STEPS.md`. Work on one step at a time. Tick a step only when its gate passes and the Definition of Done in `CLAUDE.md` is met. For each step, read its section in `docs/FEATURES.md` first.

**Current step:** TeacherHubPro 2.0, step 2.1 (all 21 build steps done; launched 2026-11-16)

| # | Step | Scope | Gate (must pass before next step) | Done |
| --- | --- | --- | --- | --- |
| 1 | Foundation | pnpm monorepo, TypeScript strict, Vitest, Playwright, ESLint, GitHub Actions CI (incl. gitleaks and the no-Emergent check), package skeletons, `packages/i18n` with seven languages (`en` and `es` complete; `fr`, `pt`, `de`, `it`, `zh` falling back to English) | CI green on a sample unit test and a sample E2E test rendered in both languages | [x] |
| 2 | Domain and ports | Entities (School, User, Class, Student, Semester, LessonPlan, Assignment, Question, Submission, Grade, AttendanceSession, Game, Subscription), state machines (submission: submitted → ai_graded → confirmed), all port interfaces, fakes | 100% unit coverage on state machines and grade/attendance calculations; ports have fakes in `packages/testing` | [x] |
| 3 | Persistence | Postgres schema + migrations, repository adapters | Repository contract suites pass against a real test DB (Testcontainers) | [x] |
| 4 | Auth, schools, roles, billing | Email/password and our own Google sign-in, school per teacher, roles (teacher, school admin, super admin), Stripe plans and 7-day trial, plan limits | E2E: sign up (email and Google stubbed) → school created → buy a plan (Stripe test mode) | [x] |
| 5 | Classes, students, semesters | Classes with schedule (period, times, days), rosters, CSV bulk import, semesters, onboarding checklist | E2E: create a class with a schedule → import 25 students from CSV → edit one | [x] |
| 6 | Attendance | Sessions per class and date, statuses (present, absent, tardy, excused), reports | E2E: take attendance → report shows correct rates | [x] |
| 7 | Gradebook and report cards | Categories with weights, manual assignments and grades, GPA, gradebook report, report card PDF with school logo | Calculations match the recorded examples in `docs/FEATURES.md`; E2E: grade → report card PDF | [x] |
| 8 | AI platform and lesson planner | `LlmClient` (Claude), job queue in the worker, standards (Common Core), weekly and Conversational English plans, templates, folders, duplicate, print/PDF | Evals for the planner meet thresholds; E2E: generate a plan as a job → edit → print | [x] |
| 9 | AI assistant, presentations, voice | AI assistant content types, presentation creator, text-to-speech, substitute packet | Evals meet thresholds; E2E: generate a worksheet and a presentation | [x] |
| 10 | Assignments and AI grading | Question builder (all types), file uploads, PDF → online test, student assignment links, submissions, AI grading with teacher confirmation into the gradebook, Google Classroom share | E2E: PDF → test → student submits from link → AI grades → teacher confirms → grade appears in gradebook and report card | [x] |
| 11 | Educational games | Game creator with every mode via `GameModeRegistry`, validator, play page, scores, leaderboard, progress, grade settings, analytics | Each mode passes the game-mode contract; E2E: create, play and score one game per mode | [x] |
| 12 | Play to Learn (live) | Practice assignments, PIN join, host dashboard, live questions over `apps/realtime`, self-paced mode, insights | E2E: host + 3 students play a live session; scores and insights correct | [x] |
| 13 | Adaptive learning and student progress | AI learning paths, student learning links, lesson completion, progress dashboard | Evals meet thresholds; E2E: path generated → student completes a lesson → progress updates | [x] |
| 14 | Parent and homeschool portals, email | Portal links, homeschool portal and reports, emailing portal links (Resend), trial reminder emails | E2E: teacher emails a portal link → parent sees only confirmed grades and attendance | [x] |
| 15 | Command Center and Student 360 | Daily dashboard, at-risk detection, to-grade list, recommendations, Student 360 timeline, private notes, AI insight | At-risk rules match `docs/FEATURES.md` examples; E2E: dashboard shows today's classes and an at-risk student | [x] |
| 16 | Prep Agent | Weekly prep batch (plans → materials → quiz → parent email), progress, preview, edit, approve and publish | Evals meet thresholds; E2E: prompt → batch ready → teacher approves → plans and quiz saved | [x] |
| 17 | Admin and super admin | School admin (users, roles), super admin (schools, users, password reset, bulk import of teachers and students, overview) | E2E: super admin imports a school's teachers and students; a school admin cannot see another school | [x] |
| 18 | Marketing site and chatbot | Landing, features and use-case pages, pricing from the plan catalog, legal and trust pages, contact, lead chatbot, leads dashboard, sitemap and robots | Lighthouse SEO ≥ 90 on landing; chatbot evals pass (real prices, says it is an AI when asked) | [x] |
| 19 | Data migration | Importer from the old MongoDB export and uploaded files into Postgres and file storage; dry run report; old shared links keep working; bcrypt password hashes accepted and rehashed on login | Dry run on a copy of production data: every count matches, spot checks pass, a migrated teacher logs in with their old password | Skipped (owner's decision, 2026-11-06: no data is moved from the old app; everyone starts fresh) |
| 20 | Hardening for beta | Security review, privacy review (FERPA/COPPA), rate limits, monitoring, audit log, eval thresholds guarded | Beta checklist complete (`docs/BETA_CHECKLIST.md`) | [x] |
| 21 | Launch and cutover | Deploy web, worker and realtime; final migration; DNS for teacherhubpro.com; Stripe webhooks; monitor; shut down the Emergent app | Live site passes the smoke checklist for a week; Emergent subscription cancelled | [x] |

## TeacherHubPro 2.0: the Learning Impact Engine

Approved by the owner on 2026-12-15. The guide is the owner's strategy document "TeacherHubPro 2.0, Education Transformation Strategy" (December 2026). 2.0 is an upgrade of this app, not a rebuild: every current feature keeps working. It connects the modules in one cycle (plan, teach, assess, understand, support, verify) instead of adding unrelated tools.

Rules for every 2.0 step, on top of `CLAUDE.md`:

- **Measured exactly, drafted by AI.** Mastery, averages, groupings, evidence counts and outcomes are deterministic calculations from teacher-confirmed data. AI only explains, suggests and drafts content. AI never invents a grade, a mastery level or an outcome.
- **The teacher decides.** Every AI recommendation is a draft until the teacher approves it, and each approval is recorded in the Approvals log.
- **Behind the 2.0 preview switch.** New 2.0 screens show only in schools whose "2.0 preview" switch is on (set by the owner on the super admin school page) until the owner releases them to everyone.
- **No claims before it ships.** Marketing pages change only after the feature is live, and impact claims come only from recorded pilot evidence.
- Default skill levels, from the same cut-offs as the standards coverage report: demonstrated 80% and above, needs practice 70% to 79%, needs reteaching below 70%, and "not enough evidence yet" below a minimum number of scored items.

| # | Step | Scope | Gate (must pass before next step) | Done |
| --- | --- | --- | --- | --- |
| 2.1 | Standards on every question | The 2.0 preview switch per school; tag each assignment or online-test question with the standards it tests (game questions already have them); AI suggests tags for the teacher to confirm | E2E: teacher tags questions by hand and with AI suggestions, then saves; a school without the preview sees no change | [x] |
| 2.2 | Student skill levels | Deterministic mastery per student and standard from confirmed per-question scores, games and live games; evidence counts; shown on Student 360 | Unit tests for every decision rule; E2E: confirmed grades produce the expected levels || [x] |
| 2.3 | Classroom Intelligence | Command Center redesign: skill bars per class, three groups per skill (enrichment, reinforcement, targeted support) with the evidence behind each | E2E: a class with confirmed results shows the right groups and evidence | [x] |
| 2.4 | Support plans | AI drafts a plan per group (objective, strategy, activities, worksheet or game, follow-up check, review date); teacher edits and approves; materials made with existing tools; approvals logged | Evals meet thresholds; E2E: draft, edit, approve, materials created | [x] |
| 2.5 | Did it work? | Follow-up check linked to the plan; before and after results; teacher records the outcome; time saved this week (honest, labelled method) | E2E: plan, follow-up results, outcome shown | [x] |

Phase 2, Personalized Learning (approved 2026-12-17). Every new screen is designed to be modern and polished (layout, motion, phone, print), and the Phase 1 screens are restyled to match.

| # | Step | Scope | Gate (must pass before next step) | Done |
| --- | --- | --- | --- | --- |
| 2.6 | Learning profiles | Student 360 opens on a learning profile (preview schools): headline numbers, strengths and standards being worked on, a skill map with a growth line per standard, support history with before/after and outcome, what helps (fixed list) and up to 5 interests set by the teacher, print view; tabs for grades and work, notes and insight. Evidence and teacher entries only: no learning styles, no AI-guessed traits | E2E: profile matches confirmed grades; supports persist; another school gets a 404 | [x] |
| 2.7 | Adaptive learning paths | Paths suggested from each student's skill levels (reteach, practice, stretch); the teacher approves; results show as practice and never change a level | E2E: levels suggest a path; teacher approves; student sees it on their link | [x] |
| 2.8 | Enhanced family portal | The parent link shows, in plain words and the family's language, what the child is working on and their progress (confirmed results only), plus a "try this at home" activity AI drafts and the teacher approves; never group labels | E2E: parent sees approved content only, in their language | [x] |
| 2.9 | Controlled student learning companion | AI study helper on the student link, tied to the class's material and current standards; guides instead of answering; topic limits, Claude Haiku 5.5, 20 questions per student per day (teacher can lower); minors' safety rules; teacher sees every conversation and can turn it off per class or student | E2E: helper stays on topic, refuses off-limits requests, teacher sees the log | [x] |
| 2.10 | Real-World Learning Studio | AI drafts real-world projects tied to standards (steps, rubric, materials); the teacher edits and approves; students submit through their link; grading uses the teacher-confirms flow | E2E: draft, approve, student submits, teacher grades | [x] |


Phase 3, Institutional Transformation (approved 2026-12-18). Puerto Rico curriculum mapping, listed in the strategy for this phase, is already built (all 6,377 codes). Every new screen follows the modern 2.0 style.

| # | Step | Scope | Gate (must pass before next step) | Done |
| --- | --- | --- | --- | --- |
| 3.1 | School learning dashboard | For school admins (preview schools): skill levels across classes now and on a chosen earlier day, support needs by class, whether support plans worked, time saved (estimate); filters by grade, subject and class. No AI. Counts only, never student names; a class shows levels only with at least 5 students with one; classes in name order with the teacher's name, never ranked | E2E: two classes with confirmed grades show the expected bars and change; a small class shows "too few"; a teacher is refused | [x] |
| 3.2 | Professional development coach | Private to each teacher: growth goals, lesson reflection, ideas from their own class results, feedback on materials. Admins never see its contents; not an evaluation tool | E2E: a goal, a reflection naming a student whose name never reaches the AI, coaching, an idea kept to try next and a plan review; a colleague and the school admin see none of it. Super admin sees counts only | [x] |
| 3.3 | Privacy and administration | Privacy center (preview): view-only principal role (keeps their own classes), access log of who opened a student's record (once per person, student and day; admins, principals and the plan owner; CSV), retention periods shown from the rules the app enforces (no new automatic deletion), school-wide consent overview as counts, who-can-see-what table. No AI | E2E: an admin makes a colleague principal; the principal opens the learning dashboard and privacy center, is refused school users, school settings and a student record outside their classes; a record opened twice is logged once; consents show as counts; the retention table lists the app's rules; the owner downloads the log | [x] |
| 3.4 | Structured pilot program | Pilot program (preview): whoever runs the school sets up one pilot at a time (4 to 26 weeks, chosen classes or all, up to 3 goals from skill mastery, assignment completion, attendance rate, support plans that worked and teacher time saved, each with an optional target); the principal views it; each goal is measured over the same number of days before the start and so far; Finish, or the end date, freezes the report; a printable report page with "What we learned"; the super admin lists every school's pilots. Counts only, 5-student minimum, no AI | E2E: the owner sets up a pilot (a too-short one is refused); "so far" compares attendance with the days before the start; a register taken during the pilot moves it; a principal views but can't finish or delete; a teacher gets 404; Finish freezes the report, so a later register changes nothing; the lesson note shows on the printable report | [x] |

Phase 4, Educator Network and Impact (approved 2026-12-19). Each step is planned and approved on its own, keeps the modern 2.0 style, and stays preview-only until the owner turns it on.

| # | Step | Scope | Gate (must pass before next step) | Done |
| --- | --- | --- | --- | --- |
| 4.1 | Educator collaboration network | Shared library (preview): a teacher shares a lesson plan, game, rubric or Real-World Studio project as a frozen copy (never classes, students, grades or dates; game pictures and the plan's teacher name left out) with "My school" (at once, full name) or "All TeacherHubPro teachers" (after super admin review; first name and last initial, no school). A check with no AI blocks roster names, emails and phone numbers, and the teacher confirms it is theirs to share. One share per item: sharing again updates it (a network share goes back to review). Browse by type, subject, grade, language (the teacher's own by default, or all), standard and words, newest or most copied; read-only preview; Make a copy (a project goes into one of the teacher's classes as a draft); copy count, no ratings; Report (student info, someone else's work, wrong content, other with a note); My shared with status and review note; stop sharing. Super admin: review queue (approve, or decline with a reason), reports (hide with a reason, or dismiss), restore, every school's shares. Shares go when the teacher leaves the school or is deleted; copies stay. No AI, no translation | E2E: the check names a student in a rubric and refuses to share it until it is removed; the teacher must confirm; a colleague sees the full name and copies it (copy count 1); shared with all teachers it waits for review and another school can't find it; the super admin approves it; the other school sees "Ana L." (no last name), copies and reports it; the super admin hides it with a reason the author sees, and it leaves the library while copies stay; a school without the preview gets 404 and no menu link; axe on the library, item, share and super admin pages | [x] |
| 4.2 | Verified impact reports | Impact reports (preview): whoever runs the school chooses a finished period (4 weeks to a year, starting at most 2 years ago) and its classes (or all), previews it and publishes it. Each measure (skill mastery, assignment completion, attendance, support plans that worked, teacher time saved as a labelled estimate) is set beside the same number of days just before; support plans show every outcome, unsuccessful and unrecorded included; teacher approvals by kind; pilots that finished in the period; a fixed "what this can't show" paragraph. Publishing freezes the numbers and seals them with a SHA-256 fingerprint and a report code; each view checks the numbers still match. The school adds its own summary (labelled, not sealed), prints it, and shares a read-only link (token stored as a hash only, 1 year, can be turned off or replaced; closes with the school's plan). The principal views; teachers get 404. Super admin lists every school's reports and totals only from reports whose school opted in (counts summed, percentages never averaged). Counts only, 5-student minimum, no AI. Migration 0090_impact_reports | E2E: a too-short period is refused; the preview shows attendance before and during; publishing freezes it, so a later register changes nothing; the seal is verified; summary and totals choice saved; the share link shows the same numbers and code signed out, names no student, and opens nothing once turned off; a principal views but can't change; a teacher gets 404; the super admin sees the report and totals | [x] |

Phase 2 (learning profiles, student learning companion, family learning partnership, Real-World Learning Studio), Phase 3 (school dashboard, professional development coach, pilot program) and Phase 4 (collaboration network, impact reports, more curriculum frameworks) are planned after Phase 1, each with its own plan for approval.

## Paid checks deferred to go-live

No paid API calls until launch. Steps that need real AI meet their gate with the free replay evals (`evals/replays`, part of `pnpm test`); these real checks run once before go-live (step 21; click-by-click in [`docs/LAUNCH.md`](LAUNCH.md)):

- `pnpm eval` against real Claude: planner, AI assistant and presentation suites (steps 8–9).
- Listen with real OpenAI text-to-speech (`TTS_PROVIDER=openai`, `OPENAI_API_KEY`) (step 9).
- Google Classroom with a real Google Cloud project: consent screen and verification for the Classroom scopes plus `drive.file` (Google Forms quizzes), the Google Forms and Google Drive APIs enabled, teachers added as test users while the app is in Testing mode, `CLASSROOM_PROVIDER=google`, `TOKEN_ENCRYPTION_KEY` (step 10); post a Word document to a course and open the student copy, and make one Forms quiz from an assignment. Enable the Google Slides API and send a presentation to a course; students see it read-only.
- First super admin on the live site (step 17): set `SUPER_ADMIN_SETUP_KEY` on the web service, open `/en/setup`, then remove the key; send yourself a password reset and import a test teacher.
- The question extractor and grader evals against real Claude (step 10).
- The game writer evals against real Claude (step 11).
- The path writer evals against real Claude (step 13).
- The insight writer evals against real Claude (step 15).
- The quiz writer evals against real Claude, and one real prep batch end to end (step 16).
- The chatbot evals against real Claude, and a real chat on the live site; set `LEADS_NOTIFY_EMAIL` on the web service (step 18).
- Real email with Resend (step 14): verify the sending domain in Resend, then set `MAIL_PROVIDER=resend`, `RESEND_API_KEY` and `MAIL_FROM` on the web and worker services; email a portal link to yourself and check a trial reminder arrives.
- Prompt caching with real Claude: grade a class of several submissions with open questions and rubrics; the worker log should show `cache read` above 0 from the second submission on.

## Prompt to start each step in Claude Code

```
Read CLAUDE.md, docs/BUILD_STEPS.md and the section for this step in docs/FEATURES.md.
We are on step <N>: <name>.
Enter plan mode and propose: the files and interfaces you'll create, how they follow SOLID,
the legacy behaviours you'll keep (and any you suggest dropping), and the list of tests
(unit, contract, integration, E2E, evals) you'll write first.
Wait for my approval before writing code. Then work test-first, and finish by running
pnpm test && pnpm typecheck && pnpm lint (plus test:int / test:e2e / eval if relevant) and
summarizing results against the Definition of Done.
```
