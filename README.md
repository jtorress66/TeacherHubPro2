# TeacherHubPro

AI workspace for teachers, schools and homeschool families: lesson planning, classes, attendance, gradebook and report cards, assignments with AI grading, educational and live games, adaptive learning, parent portals and a weekly lesson-prep agent. Available in English, Spanish, French, Portuguese, German, Italian and Chinese, all fully translated.

This is a clean rebuild of the original app, built step by step with Claude Code.

- `CLAUDE.md` — rules for every Claude Code session
- `docs/BUILD_STEPS.md` — the build plan, one step at a time
- `docs/FEATURES.md` — everything the original app does, by build step

## Getting started

Requires Node 24 and pnpm 12 (`corepack enable` picks the version from `package.json`).

```
pnpm install
pnpm --filter @thp/web exec playwright install chromium   # once, for E2E
cp .env.example .env                                      # local stand-ins for Stripe and Google
pnpm db:up && pnpm db:migrate                             # Docker Desktop must be running
pnpm --filter @thp/web dev                                # http://localhost:3000
```

With the defaults in `.env.example` everything runs locally without any keys:

- **Billing** uses an in-app test checkout. Its "Pay" button sends a signed webhook through the same endpoint Stripe uses.
- **Google sign-in** uses an in-app test account picker.

The app refuses both stand-ins when `APP_ENV=production`.

## Database

Postgres 16 runs in Docker for local development. Start Docker Desktop first.

```
cp .env.example .env      # DATABASE_URL for the local database
pnpm db:up                # starts Postgres on localhost:5433 (set POSTGRES_PORT to change)
pnpm db:migrate           # applies pending migrations ("Database is up to date." when none)
```

| Variable                                                                                    | Used by               | Example                                                      |
| ------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------ |
| `DATABASE_URL`                                                                              | web, worker, realtime | `postgres://teacherhub:teacherhub@localhost:5433/teacherhub` |
| `REALTIME_URL`, `REALTIME_TICKET_SECRET`                                                    | web, realtime         | `http://localhost:3200`, 32+ random characters (shared)      |
| `APP_URL`, `APP_ENV`                                                                        | web                   | `http://localhost:3000`, `development`                       |
| `BILLING_PROVIDER` + `LOCAL_BILLING_SECRET` or `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET`  | web                   | see `.env.example`                                           |
| `GOOGLE_AUTH_PROVIDER` + `LOCAL_GOOGLE_SECRET` or `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` | web                   | see `.env.example`                                           |

The schema lives in `packages/adapters/src/postgres/migrations/`. Each change is a new numbered migration; never edit one that has been merged.

## Billing (Stripe test mode)

Plans and prices come from `packages/domain/src/billing/plan-catalog.ts`. Stripe finds them by lookup key (`thp_individual_monthly`, `thp_individual_yearly`, `thp_school_seat_yearly`, `thp_district_seat_yearly`).

To use real Stripe test mode locally:

1. In the Stripe Dashboard, turn on **Test mode**, open **Developers → API keys** and copy the **Secret key** (`sk_test_…`).
2. `STRIPE_SECRET_KEY=sk_test_… pnpm stripe:setup` creates the products and prices (safe to run again).
3. `stripe listen --forward-to localhost:3000/api/billing/webhook` (Stripe CLI) prints a `whsec_…` secret.
4. In `.env`, set `BILLING_PROVIDER=stripe`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, then start the app.

**CI (`e2e-stripe` job).** Add the test key as a repository secret:

1. On GitHub, open the repository → **Settings → Secrets and variables → Actions → New repository secret**.
2. Name it `STRIPE_SECRET_KEY` and paste the `sk_test_…` key.

Never use a live key (`sk_live_…`): the job refuses it. The job creates the prices, forwards webhooks with the Stripe CLI and buys a plan with Stripe's test card.

## Google sign-in

1. In Google Cloud Console, open **APIs & Services → Credentials** and create an **OAuth client ID** of type _Web application_.
2. Add the authorized redirect URI `<APP_URL>/api/auth/google/callback`.
3. In `.env`, set `GOOGLE_AUTH_PROVIDER=google`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

Accounts are matched by email only when Google says the email is verified.

## Importing students (CSV)

On a class page, **Import students from a CSV file** adds a whole roster at once. The first row names the columns, in English or Spanish, without regard to case or accents. Values can be separated by commas or semicolons (Spanish Excel uses semicolons).

| Column         | Required | Accepted header names (examples)         |
| -------------- | -------- | ---------------------------------------- |
| First name     | yes      | `First name`, `Nombre`                   |
| Last name      | yes      | `Last name`, `Apellidos`                 |
| Student number | no       | `Student number`, `Número de estudiante` |
| Parent email   | no       | `Parent email`, `Correo del padre`       |
| Accommodations | no       | `Accommodations`, `Adaptaciones`         |

Samples: `apps/web/public/samples/students-en.csv` and `students-es.csv`. At most 500 students per file. If any row has a problem, nothing is imported and every bad row is listed with its line number.

## Command Center and Student 360

The home page (`/app`) is the Command Center: today's classes with their attendance, what is left to grade, students who may need help (at-risk score from the average, missing work, absences and tardies in the last 30 days), suggestions and lessons in the next 7 days. Each student has a Student 360 page (click their name on the roster or in the at-risk list) with their average, attendance, missing work, a timeline, private notes only you see, and an on-demand AI insight (a draft sent numbers only, never a name or notes).

## Marketing site and chatbot

The public site (`/en`, `/es`, …) has the landing page (the workspace hero, then features, how it works, who it's for, trust, pricing from the plan catalog, FAQ), feature and use-case pages, AI features, pricing, integrations, schools and districts, contact, help, and the legal and trust pages (privacy, terms, cookies, accessibility, acceptable use, FERPA, COPPA, AI governance, trust center). Copy lives in `packages/i18n/src/catalogs/marketing-*.ts`; it states only what the app does today. `sitemap.xml` lists every page in every language; `robots.txt` keeps crawlers out of the app and private links.

**Blog** (`/en/blog`, every language). Super admins write posts under **Super admin → Blog posts**: a kind (**Blog post**, or **Free resource**: a printable checklist, template or guide at `/en/resources/{slug}`, listed at `/en/resources` and in the footer, never on the blog), a topic, a cover image (cleaned of camera details) with an optional **Image credit** shown under it in every language (Markdown links allowed), and a version per language with its own title, web address, description and Markdown article (headings, lists, bold, italic and links to web or site addresses only). Each language version is a draft until published; publishing needs a description of 50+ characters, an article of 300+ and, with a cover, its description. A post without a cover photo gets a branded cover per language (`/api/blog-cover/{post}/{language}`, a 1200×630 PNG drawn with `next/og`: the topic in its own colour, the title and the logo), used on the blog, the post page and link previews; **Remove photo** returns to it. The **content plan** (one plan for the blog, `blog_plan`) sets the publishing days for posts and for free resources (each kind has its own slots), the hour (Puerto Rico time) and the languages; when it is on, the worker (once a day, or within a minute of **Write drafts now**) starts a `blog.auto` job per post, then a `blog.resource` job per free resource, missing from the week ahead (drafts waiting for review, drafts being written and scheduled posts count), as many as the business assistant's monthly budget allows: a new topic, its draft and translations, saved as the assistant's draft (free resources use their own writer, which checks for something to print: checklist boxes, a table or lines to fill in, and a link to the app). While drafts are being written, **Waiting for review** says so and refreshes itself; a warning shows when the month's budget cannot pay for one more. Nothing goes out until a super admin clicks **Approve and schedule**, which puts the post in the next free slot; the worker publishes its ready versions when the slot comes. The morning brief sees the drafts waiting and the next post. Only published versions are public: the list and topic pages, the post page (with BlogPosting data, its published languages as alternates and related posts), the RSS feed (`/en/blog/rss.xml`, articles only; the blog page's **Follow the blog** box offers Feedly, LinkedIn and the feed link), free resource pages (LearningResource data and a **Print or save as PDF** button; printed, only the resource shows) and the sitemap. The editor chooses the version with `?version=` (`?lang=` switches the interface language).

**Ed**, the website chat, is an AI assistant (it says so when asked). It answers from a fact sheet built from the plan catalog (`chatFacts`), and replies that state a price not in the catalog or a plan that does not exist are refused. Messages are answered by the worker (chats first, then jobs), limited to 20 per chat and 60 an hour per visitor, and deleted after 30 days. The chat's lead form and the contact form create **leads**, scored high (schools, districts, demos), medium or low; super admins see them under **Super admin → Leads**, and every contact form message plus high-priority chat leads are emailed to `LEADS_NOTIFY_EMAIL`.

## Admin and super admin

**School users** (menu, for school admins) lists everyone in the school: change roles (teacher or school admin), send a set-password link, and hand one teacher's classes to another. **Super admin** (for super admins) has an overview of the platform, schools (create, edit, delete when empty, see their classes and users), users across schools (search, create, edit, move to another school, delete), and bulk imports: teachers from a CSV (Name, Email, Role) into a school, and students into any school's class (the class roster format). Samples are in `apps/web/public/samples/teachers-*.csv`.

Nobody ever sees another person's password: new accounts and resets get an emailed one-time link (`/set-password`, the secret in the link's `#hash`, stored only as a hash, valid 3 days). **Forgot password?** on the log-in page sends the same link and never reveals whether an email has an account. A teacher who still teaches classes cannot be deleted or moved to another school until their classes are handed over; deleting removes their own plans, presentations and AI writing, and is refused while school records name them (grades they gave, a subscription they own).

Super admins always have full access, with no trial or plan; the other teachers of their school use the trial or a plan.

**Business assistant** (Super admin → Business assistant). Every day from 7:00 Puerto Rico time the worker writes a **morning brief** from the platform's numbers (sign-ups, new schools, Try-it schools, subscriptions by state, trials ending in 7 days, leads without names or contact details, application counts, and Chat with Ed questions with emails and phone numbers removed; never anything about students) and emails it to every super admin. The AI only suggests: a summary and 1 to 5 actions, each linking to the super admin page where it is done, and a reply that states a number not in the data is refused. **Write today's brief now** asks the worker for it within a minute. Its AI calls are priced as they return (Sonnet 5.5 prices in `aiPrices`) and stop for the month at `BUSINESS_AI_MONTHLY_CAP_CENTS` (default 2500 = $25; 0 turns it off); the page shows the month's spending. A brief that fails stays failed until asked for again, so the AI never spends in a loop.

**Search (SEO)** (Super admin → Search (SEO)). Every day from 6:00 Puerto Rico time (or on **Refresh now**) the worker collects the website's search numbers, free and without AI: Google Search Console (`GOOGLE_SEARCH_CONSOLE_KEY` on the worker, the whole JSON key file of a Google Cloud service account added as a user of the Search Console property; `GOOGLE_SEARCH_CONSOLE_SITE`, default `sc-domain:teacherhubpro.com`) and Bing Webmaster Tools (`BING_WEBMASTER_API_KEY`, from Settings → API access; `BING_WEBMASTER_SITE`, default `https://teacherhubpro.com/`). The page shows each engine's clicks, times shown, click rate and average position over the last 28 days with settled numbers (ending 3 days ago) next to the 28 days before, the top searches and pages, and Google's searches at positions 8 to 20 ("Almost on page 1"). Bing's positions are left out until their scale is checked. Without a key the engine shows **Not connected** in production and **Sample** numbers elsewhere. The morning brief gets the numbers collected that day.

**Site audit** (on the same page). Once a week from 5:00 Puerto Rico time (or on **Run audit now**) the worker reads every page in the sitemap of `SITE_AUDIT_URL` (default `https://teacherhubpro.com`) the way search engines do, and lists the problems with the pages that have them: pages that do not load or answer with an error, pages hidden from search, sitemap addresses that redirect, canonicals pointing elsewhere, missing, short, long or repeated titles and descriptions, missing or extra main headings, no language, little text and pictures without alt text. It also asks Google's PageSpeed Insights (`PAGESPEED_API_KEY`, a Google Cloud API key allowed to call it; free) for the phone speed of the home page, pricing, the blog and free resources. Outside production it audits a made-up **Sample** site; in production, speed shows **Not connected** without the key.

**Account protections.** Accounts are for adults: sign-up needs the box "I am 18 or older and a teacher, school staff member, tutor or parent", and refuses temporary-inbox addresses (`isThrowawayEmail`) and blocked domains. A password sign-up gets a "Confirm your email" link (`/confirm-email`, secret in the `#hash`, stored only as a hash, single use, 3 days); everything works before that except the AI tools, and the app shows a banner with **Resend** (5 a day). Google sign-in, setting a password from an emailed link, and super admins count as confirmed; accounts that existed before this had to confirm once, except super admins and accounts without a password. Super admins see each user's AI drafts (background AI jobs) in the last 30 days, flagged at 150 or more; can **Suspend** (ends every session; log in, Google sign-in and sessions are refused) and **Reinstate** anyone but themselves and other super admins; and keep a list of **Blocked domains** (a domain and its subdomains cannot sign up; blocking one suspends the accounts already there, except super admins). Suspension only stops the person signing in: the student and family links they made keep working. End-to-end tests confirm the email through the development mailbox (`signUp` in `apps/web/e2e/helpers.ts`).

**First super admin:** set `SUPER_ADMIN_SETUP_KEY` on the web service, sign up, open `/en/setup`, enter your email and the key. It works only while there is no super admin; then remove the key.

## Prep Agent

**Prep Agent** in the menu plans a week for one class from one sentence, for example "Prep next week for Unit 3 History (Civil War)". The worker drafts, one AI job per item: the weekly plan (with Common Core codes for the class's subject and grade, and last week's plan as context), slides and a worksheet for each lesson, a Friday quiz and a parent email. The page shows progress while it works; a stalled batch can be resumed. When it is ready (a badge on the menu link and a card on the Command Center), tick the drafts to keep, preview each one, edit the parent email and press **Approve & Publish**: the plan goes to Lesson plans, the slides to Presentations, the worksheets to the AI assistant, the quiz to the gradebook (due Friday, in the category you chose) and the email to each family address on the roster. Nothing is saved or sent before that, and the AI is never sent student data.

## Attendance

On a class page, **Take attendance** opens the sheet for a day (today by default). Everyone starts as present; set the others, add minutes late for tardies and a note if needed, then **Save** or **Submit**. A submitted day is read-only until it is reopened. **Attendance report** shows each student's counts and rate over submitted days (last 30 days by default). Tardy counts as present; excused days count in the total. **Attendance** in the menu shows every class and whether the day was taken.

## Gradebook and report cards

On a class page, **Gradebook** shows every student against every assignment with their weighted overall grade and letter. Start with **Use standard categories** (Homework 25%, Quiz 25%, Test 30%, Project 20%) or add your own, then create assignments (title, category, points, due date). Click an assignment to enter the whole class's scores at once: a score counts as graded unless you mark it late; leave it blank to keep it pending; missing counts as 0 and excused is left out. **Gradebook report** shows the class average, GPA and the A–F distribution. **Report cards** lets you save a comment per student and download one student's report card, or the whole class's, as a PDF with the school logo (uploaded in **Settings**, PNG or JPEG up to 1 MB), grades by category, overall grade and GPA, and attendance over the class's semester.

## Lesson planner and the worker

**Lesson plans** in the menu lists your plans (latest first), filtered by **All**, **Unfiled** or a folder, as a list or a month **Calendar**. A weekly plan holds one or two weeks, each with an objective, up to four skills, Common Core codes, expectations and Monday–Friday days (theme, Depth of Knowledge, day type, activity and material checklists, notes). A **Conversational English** plan has a title, lesson dates and its own sections. Plans can be duplicated to another week, moved between folders, saved as templates and printed (the print page renders tables and fill-in-the-blank lines; use the browser's _Save as PDF_ for a PDF). **Templates** has five starter weeks in English and Spanish, a template of the week, and your own templates.

**Your school's standards and print format.** Besides Common Core codes, each week has five categories (Listening/Speaking, Foundational Skills, Reading, Writing, Language) where teachers type their school's own codes, such as Puerto Rico standards, separated by commas. Each school picks how its weekly plans print in **Settings → Your school → Plan print format**:

- **Classic**, the default, is the original app's two-week layout: one page per week with checkboxes, then a Teacher's Planning page with standards by category, expectations, subject integration and signature lines.
- **Simple** is a plain printout.

A school's own format is added as a new layout in `apps/web/src/components/plan-formats/`. The plan page also links to **SM Aprendizaje** for planning resources.

**Draft a plan with AI** queues a job: the page polls until the worker has drafted the plan, then opens it in the editor to review, edit and save. Nothing is saved until you press Save. The AI may cite only official Common Core codes (Math and ELA, plus the 6–12 literacy codes for science and social studies), imported once with `pnpm standards:import` from the Common Standards Project (CC BY 3.0 US) into `packages/domain/src/standards/common-core-codes.ts`; any other code is dropped. **Browse Common Core codes** lists them by subject and grade.

Jobs live in Postgres. Run the worker next to the web app:

```
pnpm --filter @thp/worker start   # LLM_PROVIDER=local drafts with a scripted stand-in; set ANTHROPIC_API_KEY for Claude
```

A job not finished 5 minutes after it was created reads as timed out, and the worker stores that. E2E tests start the worker with the stand-in automatically.

**Evals.** `pnpm eval` runs three suites against real Claude: the planner, the AI assistant (eight cases, every content type and language: structure, language, valid codes, quiz question count) and presentations (four cases: structure, language, slide count, titles). The planner suite drafts ten fixed plans (every interface language, each subject, and a grade with no Common Core codes) with real Claude and scores structure, language, valid and relevant codes and completeness against `evals/thresholds.json`. It needs `ANTHROPIC_API_KEY` in `.env` and costs money, so it runs only when asked. In CI the `evals` job runs only when started by hand (Actions → CI → Run workflow) and needs the `ANTHROPIC_API_KEY` repository secret. Every push instead scores **saved replies** (`evals/replays/*.json`, one per case, written to match the prompts' shapes) with the same scorecards and thresholds, as part of `pnpm test`, at no cost. They catch regressions in parsing, validation and scoring; how the model itself behaves needs a real run. The model defaults to `claude-sonnet-5-5`; set `ANTHROPIC_MODEL` to change it. Replies are streamed, so a long draft is never cut off by a timeout and sent again (each resend costs money); rate limits and server errors before a reply starts are still retried.

**Prompt caching.** Each agent's system prompt is fixed and sent as a cache breakpoint, and a prompt's leading part that repeats across requests is sent as its own cached block: the grader puts the rules and the test's questions and rubrics first, so in a grading run every submission after the first reads them from Claude's cache (about a tenth of the input price). Claude only caches a prefix of at least 512 tokens (Sonnet 5.5); shorter ones are simply not cached. The worker prints one line per Claude call, numbers only (`LLM usage: input …, cache read …, cache write …, output …`), to watch the hit rate.

## Assignments, student links and grading

Each assignment can be an online test (`…/assignments/<id>/questions`): build questions of six types, attach files, or import a **text PDF** that the AI reads into questions for you to check and save. Students open it from their **personal link** (issued on the class's _Student links_ page, shown once, revocable; no accounts). Objective answers are scored as soon as they hand in; on _Student answers_ the AI can suggest scores for written answers, and nothing counts until you confirm it or grade by hand. Confirmed grades go to the gradebook and report cards.

**Google Classroom and Forms.** Connect Google in Settings to import a course's roster into a class, share an assignment (title, instructions, due date), and make a self-scoring Google Forms quiz from an assignment's questions (one-way: Forms scores stay in Forms). The AI assistant's "Send a Word document to Google Classroom" card posts a teacher's .docx to a course as a Google Doc, with a copy for each student to type in. Scopes: Classroom courses, rosters and coursework, plus `drive.file` for Drive and Forms. `CLASSROOM_PROVIDER=local` (the default, development and test only) uses a stand-in; `CLASSROOM_PROVIDER=google` needs `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `TOKEN_ENCRYPTION_KEY` (32 random bytes, base64: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`).

**Canva.** Connect Canva in Settings (OAuth with PKCE, scope `design:content:write` only), then "Open in Canva" on a presentation (sent as a PowerPoint file) or on AI-written material (sent as a Word document) imports it into the teacher's own Canva account as an editable design. Only that material goes to Canva, never student data. Canva replaces the refresh token at every use, so the newest one is kept, encrypted with `TOKEN_ENCRYPTION_KEY`. Presentations also download as PowerPoint. `CANVA_PROVIDER=local` (the default in development and test) uses a stand-in; `off` (the default in production) hides Canva; `canva` needs `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET` and `TOKEN_ENCRYPTION_KEY`, with `https://<app>/api/canva/callback` registered as the integration's redirect URL.

**Microsoft OneDrive.** Connect Microsoft in Settings (OAuth with PKCE through the Microsoft identity platform's `common` endpoint, so work, school and personal accounts all work; scopes `openid offline_access User.Read Files.ReadWrite`), then "Save to OneDrive" on a presentation (saved as a PowerPoint file) or on AI-written material (saved as a Word document) puts it in a `TeacherHubPro` folder in the teacher's own OneDrive, keeping any file with the same name, and links to it. Only that file goes to Microsoft, never student data. The refresh token is kept encrypted with `TOKEN_ENCRYPTION_KEY`, replaced whenever Microsoft issues a new one. Microsoft has no way for an app to revoke its own delegated grant, so disconnecting forgets the token and Settings tells the teacher they can also remove the app from their Microsoft account's app permissions. `MICROSOFT_PROVIDER=local` (the default in development and test) uses a stand-in; `off` (the default in production) hides Microsoft; `microsoft` needs `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` and `TOKEN_ENCRYPTION_KEY`, with `https://<app>/api/microsoft/callback` registered as a Web redirect URI in the app registration.

**Microsoft Teams.** With a school (work) Microsoft account, a teacher can import a class roster from a Teams class (first and last names only, skipping names already in the class, exactly like the Google Classroom import), share an assignment to a Teams class (a Teams assignment linking to the app, with its title, instructions and due date at 23:59 in the teacher's time zone) and post their own Word document to a Teams class so each student gets their own copy (`educationWordResource` with `distributeForStudentWork`, put in the assignment's resources folder), now or scheduled (`assignDateTime`). Teams uses incremental consent: the base "Connect Microsoft" keeps asking only for OneDrive, so personal (homeschool) accounts keep working, and "Allow Teams" in Settings signs in again asking also for `EduRoster.ReadBasic EduAssignments.ReadWrite Files.ReadWrite.All` (no `prompt=consent`, so a school whose administrator already approved the app is not asked for permissions only an administrator can grant). The Edu permissions need the school's IT administrator to approve the app; a personal account cannot have them. `microsoft_connections.teams` remembers whether the grant includes Teams, and token refreshes ask for the Teams permissions only for Teams calls; a grant that lost Teams keeps OneDrive and Settings offers "Allow Teams" again. Refusals are explained to the teacher (administrator approval needed, school account needed, not allowed). `MICROSOFT_TEAMS=on|off` (any case) switches Teams: `on` by default in development and test (with a local stand-in), `off` by default in production; a wrong value only turns Teams off, with a warning. OneDrive works either way.

**School systems (LTI 1.3).** Canvas, Schoology, Moodle and Brightspace can open TeacherHubPro from a course, in a new tab. A school admin opens Admin → School systems, gives their IT team the values shown there (login URL `/api/lti/login`, launch and redirect URL `/api/lti/launch`, public keyset `/api/lti/jwks`, domain) and registers the course system's issuer, client ID, deployment IDs and endpoints. A teacher's first launch asks them to log in once with their existing account and link it (nothing is created for them; only an account of that school can be linked); later launches sign them straight in. A student opening TeacherHubPro itself sees a "nothing to open here yet" page. Launch tokens are checked with `jose` against the course system's keys (signature, issuer, audience, expiry, nonce used once, deployment, LTI version and message type). `LTI_PROVIDER=off` (the default everywhere) hides it all; `local` adds a pretend course system at `/test-lms` for development and the E2E tests; `on` needs `TOKEN_ENCRYPTION_KEY`, which seals the tool's private signing key. **Class lists (NRPS).** Once a teacher has opened TeacherHubPro from a course, the class page offers "Import students from your course system" for it: the tool asks the course system's token URL for an access token (client credentials with a client assertion signed by the tool's key) and reads the course's Names and Role Provisioning list. Only active learners come in, with first and last name; each is linked to the course system's opaque user ID (never an email), so importing again adds only newcomers, and nobody is ever removed. IT must turn on the NRPS service for TeacherHubPro. **Adding content (Deep Linking).** From the course system's "Add content" (Canvas: Assignment Selection or Link Selection placement; Deep Linking in Moodle, Schoology and Brightspace, same launch URL), a teacher lands on `/app/lti/place` (after linking their account once, if needed), ticks assignments students can open (with questions or files) and their games, one only when the course system takes one, and goes back to the course with a deep linking response signed by the tool's key. Each item becomes a link that opens in a new tab and carries `thp_kind` and `thp_id` custom parameters; a teacher who may see it lands on its page, anyone else on their home page. Each placement is remembered (`lti_placements`). The pretend course system has an "Add TeacherHubPro content" button and checks the response against the tool's published keys. **Students open placed items.** A learner launching a placed item who is linked (by a class list import) to a student on that item's class list gets a two-hour pass for that one item only (a signed ticket in an httpOnly cookie, separate from their hash-only student link) and lands on `/lti/assignments/…` or `/lti/games/…`; their answers and plays are tied to that roster student. Anyone else sees "Ask your teacher to update the class list". Learners never get a session. **Sending grades (AGS).** Teacher launches remember the course's Assignment and Grade Services line items address and granted scopes. On the assignment page (and on a graded game's page) each course the item is placed in that granted the line item and score scopes gets a "Send grades to {course}" button. It starts a worker job that finds the assignment's gradebook column by `resourceId` (or makes it) and posts each linked student's teacher-confirmed grade as a score under the course system's user ID; drafts, AI suggestions and game plays are never sent, and nothing but the score leaves. The teacher sees how many were sent, not confirmed yet, not linked to the course, and refused; the send is logged in Approvals with the count. The worker needs the same `LTI_PROVIDER` (and `TOKEN_ENCRYPTION_KEY`) as the web app. IT must turn on AGS for TeacherHubPro. The pretend course system keeps a gradebook in memory (`/api/test-lms/lineitems`, `/api/test-lms/gradebook?client=…`, and a Gradebook section on `/test-lms`).

## Educational games

**Games** (`/app/games`) come in eleven modes (quiz, time attack, true or false, fill in the blanks, flashcards, matching, memory, word search, crossword, sequence, drag and drop) or "all modes", where students choose. Type the items one per line or have the AI write them from a topic, then share the game with a class: students play it from their personal link, every round is scored on the server and saved with their roster ID, and play again reshuffles for free. Teachers can preview a game (never saved), see each student's attempts and the class leaderboard, and turn on "count as a grade": each student's grade (best, first or average attempt) is a draft until the teacher confirms the game's grades.

## Family portal and email

**Family portal links** (a class's **Family portal** page) give each family a private, read-only page (`/{locale}/p/<token>`) with their child's confirmed grades and class average, the week's upcoming work, attendance, learning paths and games, with a printable progress report. The teacher emails the link or makes a new one to copy; the family's earlier link then stops working. Links are stored only as hashes and expire at the end of the semester.

Email goes through `MAIL_PROVIDER`: `local` (the default until go-live) keeps mail in the database, readable at `/en/dev/mail` outside production; `resend` sends it with `RESEND_API_KEY` from `MAIL_FROM`. The worker sends trial reminders (3 days before and on the last day) and needs `APP_URL` for their links; in production it sends none until Resend is on.

## Learning paths

**Learning paths** (`/app/learning`) are short personal lesson sequences the AI drafts for one student or each student of a class, at the student's own level (1 to 5; 3 is on grade level). The teacher reviews and edits every draft, then assigns it; it appears on the student's personal link. Each lesson has a reading (read aloud with the device's voice) and a short check that the server scores, showing the right answers only afterwards. The next path moves a level up or down from the scores and starts with the objectives the student missed. Check scores are practice only. Drafts run as `learning.generate` worker jobs; the AI is sent the subject, grade, level and objectives, never a name.

## Play to Learn (live games)

**Play to Learn** (`/app/live`) runs any game live with a class, like a quiz show, or self-paced. The teacher's screen shows a PIN; students open `/play` on their own devices, enter it and tap their first name from the class list. Each question has a countdown; answers are timed and scored on the server (more points for a faster right answer, plus a streak bonus), and the leaderboard shows after each question. It is practice only: nothing reaches the gradebook. Each game's page shows its live insights: the hardest questions and each student's accuracy.

The game runs over the realtime WebSocket server, a third process next to the web app and the worker:

```
pnpm --filter @thp/realtime start   # port 3200; needs DATABASE_URL, REALTIME_TICKET_SECRET and APP_URL
```

The web app signs host and player tickets with `REALTIME_TICKET_SECRET` and the realtime server checks them, so both need the same value. E2E tests start it automatically.

## AI assistant, presentations and voice

The **AI assistant** (`/app/assistant`) writes worksheets, quizzes, topic summaries, class activities and free-form lesson plans as Markdown, in the language the teacher picks; everything it writes is kept in the teacher's history, with copy, print and Listen. **Presentations** (`/app/presentations`) are drafted by Claude or started blank, edited slide by slide (layouts, emoji, themes, transitions), shown full screen in present mode and printed one slide per page. **Send to Google Classroom** (on each presentation, and linked from the list) makes a Google Slides deck from the slides (text, bullets and theme colours, through the official Slides API) and posts it to a course as an assignment that students view; it needs the Google Slides API enabled in the Google Cloud project. Each class has a **substitute packet** (`/app/classes/<id>/sub-packet`) with saved notes and a print page.

**Voice.** Listen reads text aloud with OpenAI text-to-speech. The worker makes the audio (`TTS_PROVIDER=openai` with `OPENAI_API_KEY`; voice `OPENAI_TTS_VOICE`, default `nova`, which the web app must share) and caches it per school. The web service needs `TTS_PROVIDER=openai` too; without it, production reads aloud with the device's own free voice, and local runs use a silent stand-in.

## Commands

```
pnpm test             # unit + contract tests with coverage thresholds
pnpm test:int         # integration tests against a disposable Postgres (needs Docker running)
pnpm test:e2e         # builds the web app and runs Playwright (needs `pnpm db:up && pnpm db:migrate`)
pnpm test:e2e:stripe  # the Stripe test-mode journey (CI job e2e-stripe; needs a running app on :3000)
pnpm test:smoke       # read-only checks of the live site (SMOKE_URL; daily in the "Live site check" workflow)
pnpm stripe:setup     # creates the Stripe products and prices (STRIPE_SECRET_KEY)
pnpm eval             # planner, assistant and presentation evals against Claude (needs ANTHROPIC_API_KEY)
pnpm standards:import # re-imports the Common Core codes (network)
pnpm typecheck
pnpm lint             # zero warnings allowed
pnpm check:forbidden  # the legacy-platform reference check CI runs
```

## Layout

```
apps/web        Next.js app; routes are prefixed with the language (/en, /es, ...)
apps/worker     background jobs; `pnpm db:migrate` CLI
apps/realtime   live game WebSocket server
packages/*      domain, ports, application, agents, adapters (Postgres via Kysely), i18n, testing
tests/          architecture tests (dependency rule, SDK boundaries)
scripts/        repository checks
```

## Languages

Messages live in `packages/i18n/src/catalogs/`. `en.ts` defines every key; `es.ts` must match it exactly (a compile error otherwise). `fr`, `pt`, `de`, `it` and `zh` may leave keys out, and missing keys show in English. The language comes from a `?lang=` link, then the saved choice (`teacherhub_language` cookie), then English.
