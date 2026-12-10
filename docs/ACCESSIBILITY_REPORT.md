# TeacherHubPro accessibility conformance report

Based on the VPAT® 2.5 template (WCAG edition). This is the report schools ask for as a "VPAT" or "ACR". It is public at teacherhubpro.com/en/accessibility-report, which shows this file as it is. Keep it true when the app changes.

| | |
| --- | --- |
| **Product** | TeacherHubPro web app (teacher app, school admin pages, student links, family portal links and the public website), teacherhubpro.com |
| **Report date** | 2026-12-10 |
| **Standard** | WCAG 2.2, levels A and AA (which include WCAG 2.1 and 2.0 A and AA) |
| **Contact** | the contact page at teacherhubpro.com, or privacy@teacherhubpro.com |

## How it was evaluated

- **Automated checks on every page.** Every page a teacher, student or family can reach is checked with axe-core 4.14 against the WCAG 2.0, 2.1 and 2.2 A and AA rules. That is about 55 teacher, student and family pages, among them the school pages (announcements, calendar, lunch menu, documents, consent, admissions and messages), and every public page.
  - Families are covered by the portal link and the school's application form.
  - The checks run in English and Spanish, with a class full of sample data, on a 320-pixel-wide screen.
  - They run on every change to the code (`apps/web/e2e/accessibility-pages.spec.ts`, `accessibility.spec.ts`).
- **Extra automated checks on every page:**
  - Pages must not scroll sideways at 320 pixels wide (1.4.10).
  - Form field outlines must have at least 3:1 contrast (1.4.11).
  - With WCAG's text spacing applied (line height 1.5, paragraph spacing 2, letter spacing 0.12 and word spacing 0.16 times the font size), no box may cut off text (1.4.12).
  - Every link, button and field is focused in turn, and must never be entirely hidden by the sticky menu, the floating chat button or the trial bar (2.4.11).
  - Controls must be at least 24 by 24 pixels, or have enough space around them (2.5.8, axe-core's target-size rule).
- **Motion checks:**
  - The home page's "Pause animations" button stops everything that moves, and the choice is remembered.
  - The home page's drawings also stop when the device asks for less motion.
- **Language checks:** a rubric the AI writes in another language is marked with that language, and prints in it. A rubric the teacher writes is not marked.
- **Phone layouts** are tested separately (`phone.spec.ts`).
- **Keyboard test:** a teacher takes attendance and confirms a grade, and a student answers and hands in work, using only the keyboard. At each step the test checks that the focused control shows a focus ring (`keyboard.spec.ts`).
- **Review of the code** for the items automated tools cannot judge, noted in the remarks below.
- **Not used:** testing with real screen readers (NVDA, JAWS, VoiceOver) or by users with disabilities. This should be done before a large district contract.

## Terms

- **Supports:** works as the requirement asks, with no known problems.
- **Partially Supports:** some parts do not yet meet the requirement.
- **Does Not Support:** most of it does not meet the requirement.
- **Not Applicable:** the product has nothing the requirement covers.

## Table 1: Level A

| Criteria | Conformance level | Remarks and explanations |
| --- | --- | --- |
| 1.1.1 Non-text Content | Supports | Images, icons and buttons have text names or are marked decorative (automated checks pass on every page). Files teachers upload, such as PDF tests, are shown as files and are not described by the app. |
| 1.2.1 Audio-only and Video-only (Prerecorded) | Not Applicable | There is no audio-only or video-only media. |
| 1.2.2 Captions (Prerecorded) | Supports | The website's narrated tour has captions in all seven languages. |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | Supports | The tour's full script is on the same page. |
| 1.3.1 Info and Relationships | Supports | Pages use real headings, lists, tables with header cells, labelled form fields and landmarks. The downloadable report card PDF is not tagged for screen readers. Next to it, a "Print or save as PDF" page shows the same report cards with headings and tables, and a PDF saved from it in the browser keeps them. Other printouts are web pages too. |
| 1.3.2 Meaningful Sequence | Supports | The reading order follows the order on screen. |
| 1.3.3 Sensory Characteristics | Supports | Instructions do not rely on shape, size, position or sound alone. |
| 1.4.1 Use of Color | Supports | Status, errors and selections are also shown in words or with a marked control, not by color alone. |
| 1.4.2 Audio Control | Supports | Nothing plays sound by itself. Read-aloud starts only when the Listen button is pressed and has a Stop button. |
| 2.1.1 Keyboard | Supports | All controls are standard buttons, links and form fields, and wide tables can be scrolled with the keyboard. In the sorting game, dragging has a dropdown alternative. The main teacher and student tasks are tested with the keyboard alone. |
| 2.1.2 No Keyboard Trap | Supports | Focus can always move on. Presentation mode leaves with Esc. |
| 2.1.4 Character Key Shortcuts | Supports | There are no single-letter shortcuts. Presentation mode uses the arrow keys, only while it is open. |
| 2.2.1 Timing Adjustable | Supports | There are no time limits on forms or answers. Timed questions in live games fall under the real-time exception. |
| 2.2.2 Pause, Stop, Hide | Supports | The home page's drawings and rotating examples have a "Pause animations" button, which this browser remembers. They also stop when the device asks for reduced motion. The app itself has no moving content. |
| 2.3.1 Three Flashes or Below Threshold | Supports | Nothing flashes. |
| 2.4.1 Bypass Blocks | Supports | Every page has a main landmark and headings, so assistive technology can jump past the menu. |
| 2.4.2 Page Titled | Supports | Every page has a title. |
| 2.4.3 Focus Order | Supports | Focus follows the order on screen (keyboard test). |
| 2.4.4 Link Purpose (In Context) | Supports | Link text, or the link with its row or heading, says where it goes. Repeated links such as Edit and Remove name the student. |
| 2.5.1 Pointer Gestures | Supports | No action needs a path-based or multi-finger gesture. |
| 2.5.2 Pointer Cancellation | Supports | Actions run on release (standard buttons and links). |
| 2.5.3 Label in Name | Supports | A control's spoken name starts with its visible words. A unit test checks the report card buttons in all seven languages. |
| 2.5.4 Motion Actuation | Not Applicable | Nothing is triggered by moving the device. |
| 3.1.1 Language of Page | Supports | Each page declares its language, one of the seven the interface is fully translated into. |
| 3.2.1 On Focus | Supports | Focusing a control does not change the page. |
| 3.2.2 On Input | Supports | Changing a field does not submit a form or move to another page by itself. |
| 3.2.6 Consistent Help | Supports | On the website, Help and Contact are in the same place in the footer of every page, and the Chat with Ed button in the same corner. The app's pages do not repeat a help link. |
| 3.3.1 Error Identification | Supports | Errors are named in words next to the field, and the field is marked invalid. |
| 3.3.2 Labels or Instructions | Supports | Every field has a visible label; hints explain formats. |
| 3.3.7 Redundant Entry | Supports | No form asks for the same information twice. The school application form asks for the home address once for every guardian and child, and a form refused for a mistake keeps what was typed. |
| 4.1.1 Parsing | Supports | The app produces valid markup. (WCAG 2.2 removed this criterion; it is always met.) |
| 4.1.2 Name, Role, Value | Supports | Standard controls with names, roles and states (automated checks pass on every page). |

## Table 2: Level AA

| Criteria | Conformance level | Remarks and explanations |
| --- | --- | --- |
| 1.2.4 Captions (Live) | Not Applicable | There is no live audio or video. |
| 1.2.5 Audio Description (Prerecorded) | Partially Supports | The narrated tour describes what is on screen and its full script is on the page. There is no separate audio-description track. |
| 1.3.4 Orientation | Supports | Pages work upright and sideways. |
| 1.3.5 Identify Input Purpose | Supports | Name, email and password fields carry the standard autocomplete values. |
| 1.4.3 Contrast (Minimum) | Supports | Text contrast passes the automated check on every page. |
| 1.4.4 Resize Text | Supports | Sizes are relative, and pages reflow at 320 pixels wide, which covers 200% zoom. |
| 1.4.5 Images of Text | Supports | Text is real text, except the logo. |
| 1.4.10 Reflow | Supports | No page scrolls sideways at 320 pixels wide (automated check on every page). Wide data tables scroll inside their own box, which WCAG allows for tables. |
| 1.4.11 Non-text Contrast | Supports | Form field outlines are checked at 3:1 or more on every page. The focus ring is 7.9:1. |
| 1.4.12 Text Spacing | Supports | Every page is checked with WCAG's text spacing applied: no box cuts off text. |
| 1.4.13 Content on Hover or Focus | Supports | There are no custom tooltips or pop-ups on hover. |
| 2.4.5 Multiple Ways | Supports | Pages can be reached through the menu, the dashboard and links within each class. |
| 2.4.6 Headings and Labels | Supports | Headings and labels describe their content. |
| 2.4.7 Focus Visible | Supports | A clear focus ring is shown; the keyboard test checks it at each step. |
| 2.4.11 Focus Not Obscured (Minimum) | Supports | Every link, button and field on every page is focused in turn and checked not to be hidden behind the sticky menu, the floating chat button or the trial bar. The page scrolls focused controls clear of them. |
| 2.5.7 Dragging Movements | Supports | The only dragging is in the sorting game, and each item also has a dropdown to choose its place. |
| 2.5.8 Target Size (Minimum) | Supports | Controls are at least 24 by 24 pixels or have enough space around them (automated check on every page). |
| 3.1.2 Language of Parts | Supports | Material the AI writes in another language than the page's is marked with its own language. This covers worksheets, slides, rubrics, lesson plans, Prep Agent weeks and their parent emails, games and learning paths, on screen, in editors and in printouts. Language buttons and samples on the website are marked too. Text a teacher types is in the page's language. |
| 3.2.3 Consistent Navigation | Supports | The menu is the same on every app page. |
| 3.2.4 Consistent Identification | Supports | The same actions use the same names throughout. |
| 3.3.3 Error Suggestion | Supports | Error messages say how to fix the problem. |
| 3.3.4 Error Prevention (Legal, Financial, Data) | Supports | Payments go through Stripe's checkout with a review step. Deleting school data needs the school's name typed in and has a 30-day hold. Submitted attendance can be reopened, and AI grades stay drafts until the teacher confirms them. |
| 3.3.8 Accessible Authentication (Minimum) | Supports | Sign-in is an email and password that password managers can fill and paste into, or Google or Microsoft sign-in. There is no puzzle or memory test. |
| 4.1.3 Status Messages | Supports | Saved, sent and error messages are announced as status or alert messages. |

## Known gaps and plans

1. **Test with screen readers** (NVDA, JAWS, VoiceOver), ideally with users with disabilities.
2. **Tag the downloadable report card PDF** for screen readers. Until then, the report cards' "Print or save as PDF" page is the accessible version.
3. **Add an audio-description track** to the narrated tour (1.2.5). Its full script is already on the page.

Third-party pages, such as Stripe checkout and Google or Microsoft sign-in, follow those companies' own accessibility reports.
