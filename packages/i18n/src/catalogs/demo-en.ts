// The product tour on /demo: one entry per screen of the app. Every claim must be true of the app
// today, and the screenshot beside it shows it. Keys follow apps/web/src/server/demo-tour.ts.

export const demoEn = {
  demo: {
    metaTitle: 'TeacherHubPro demo: see every feature, step by step',
    metaDescription:
      'A guided tour of TeacherHubPro with real screens: lesson plans, attendance, grading with AI, games, live games, parent portals and more.',
    title: 'See TeacherHubPro, step by step',
    intro:
      'A guided tour of the whole app in {steps} steps, with real screens. Every student you see is made up.',
    contents: 'Chapters',
    chapterNumber: 'Chapter {n}',
    enlarge: 'Open the full-size screenshot: {title}',
    youtube: 'More videos on our YouTube channel',
    player: {
      label: 'Video: {title}',
      fallback: 'This browser can’t play the video.',
      playVideo: 'Play the video',
      play: 'Play',
      pause: 'Pause',
      mute: 'Mute',
      unmute: 'Turn sound on',
      captionsOn: 'Turn captions on',
      captionsOff: 'Turn captions off',
      speed: 'Speed: {rate}×',
      pictureInPicture: 'Picture in picture',
      fullscreen: 'Full screen',
      exitFullscreen: 'Leave full screen',
      position: 'Video position',
      keys: 'Keys: Space plays or pauses, the arrows jump 5 seconds, M mutes, C captions, F full screen.',
      chipLanguages: '{count} languages',
      chipCaptions: 'Captions',
      chipRealScreens: 'Real app screens',
    },
    madeUp:
      'All names, classes and grades in these screenshots are made up. The AI drafts were written by the app’s AI and are shown as it wrote them.',
    video: {
      introTitle: 'TeacherHubPro in two minutes',
      outroTitle: 'Try it free for {days} days',
      fullTitle: 'The full tour in one video',
      fullText: 'All {count} chapters in {minutes} minutes. Choose a chapter to jump straight to it.',
      madeUp: 'Every student shown is made up.',
    },
    // What the films say and show: the overview’s story, then each chapter’s opening question.
    story: {
      clock: '11:47 PM',
      paper1: 'Lesson plans',
      paper2: 'Quizzes to grade',
      paper3: 'Messages from families',
      paper4: 'Report cards',
      paper5: 'Monday',
      nightSay:
        'It’s Sunday night. Lesson plans to write. Quizzes to grade. Families waiting for an answer. And Monday is almost here.',
      nightShow: 'Sunday night',
      dawnSay:
        'Now imagine opening your laptop, and your week is already taking shape. This is TeacherHubPro.',
      dawnShow: 'What if your week was already taking shape?',
      prepSay: 'Write one sentence, and the Prep Agent drafts your whole week.',
      sentence: 'Fractions on a number line, with a quiz on Friday',
      piece1: 'Plan',
      piece2: 'Slides',
      piece3: 'Worksheets',
      piece4: 'Quiz',
      piece5: 'Note home',
      prepShow: 'One sentence. A whole week.',
      reviewSay: 'You read it, you change it, and nothing goes out until you approve it.',
      reviewShow: 'Nothing goes out without you',
      standardsSay:
        'See your whole year on one map: every standard planned, taught, tested and learned.',
      standardsShow: 'Your whole year on one map',
      createSay:
        'Worksheets, quizzes and rubrics, drafted for your grade and your topic in seconds.',
      createShow: 'Ready in seconds',
      lessonSay: 'Turn a lesson into slides, and every student answers from their own device.',
      lessonShow: 'Every student answers',
      playSay:
        'Then turn review into a game. The answers come in from their phones, and the whole class plays together.',
      playShow: 'The whole class plays',
      revealSay: 'After each question, the big screen shows the right answer, and why.',
      revealShow: 'The right answer, and why',
      gradingSay:
        'When the work comes in, AI suggests a score and feedback. You make every decision.',
      gradingShow: 'AI suggests. You decide.',
      skillsSay: 'See who is ready to move on, and who needs you tomorrow.',
      skillsShow: 'See who needs you',
      familiesSay: 'Families follow along through a private link, with no account to create.',
      familiesShow: 'Families stay close',
      languagesSay: 'And all of it speaks seven languages.',
      languagesShow: 'Seven languages',
      leadersSay: 'For school leaders, the whole school in one clear view.',
      leadersShow: 'Your whole school in view',
      finaleSay:
        'Take back your Sunday nights. Try TeacherHubPro free for {days} days, with no card needed, at teacherhubpro.com.',
    },
    hooks: {
      start: 'What can you do in your first minute?',
      classes: 'How many minutes does attendance take you?',
      planning: 'What if planning took less of your weekend?',
      assistant: 'Need a worksheet for tomorrow?',
      presentations: 'What if every hand went up?',
      prep: 'What if one sentence prepared your whole week?',
      assignments: 'A stack of papers to grade tonight?',
      gradebook: 'Are report cards due on Friday?',
      students: 'Who needs you most tomorrow?',
      games: 'What if practice felt like play?',
      live: 'When did your class last cheer for fractions?',
      learning: 'What if every student had their own path?',
      families: 'Do families know how the week went?',
      substitutes: 'Sick tomorrow, and nothing is ready?',
      connections: 'Already using Google, Microsoft or Canva?',
      schools: 'What is really happening across your school?',
      growth: 'Who helps the teacher grow?',
      courses: 'What if a whole course started with one title?',
    },
    chapters: {
      start: {
        title: 'Getting started',
        intro: 'Sign up in a minute and start with a ready-made sample class.',
      },
      classes: {
        title: 'Classes, rosters and attendance',
        intro: 'Bring in your students from a spreadsheet and take attendance in seconds.',
      },
      planning: {
        title: 'Lesson planning',
        intro: 'Weekly plans aligned with Common Core and Puerto Rico standards, ready to print.',
      },
      assistant: {
        title: 'AI assistant',
        intro:
          'Worksheets, quizzes and rubrics drafted for your grade and topic. You edit and decide.',
      },
      presentations: {
        title: 'Presentations',
        intro:
          'Slides drafted by AI, ready to present or open in Google Slides, Canva or OneDrive.',
      },
      prep: {
        title: 'Prep Agent',
        intro: 'One sentence becomes a whole week, and you review everything before it goes out.',
      },
      assignments: {
        title: 'Assignments and AI grading',
        intro:
          'Turn a PDF into an online assignment, share it with a link, and confirm AI-suggested grades.',
      },
      gradebook: {
        title: 'Gradebook and report cards',
        intro: 'Weighted categories, semesters and report cards, from the grades you confirmed.',
      },
      students: {
        title: 'Know every student',
        intro:
          'See each student’s skills, group the class by what they need, and plan support you approve.',
      },
      games: {
        title: 'Educational games',
        intro: 'Eleven game modes, with an explanation for every answer and standards tracking.',
      },
      live: {
        title: 'Live classroom games',
        intro: 'Play together on the big screen while students answer on their phones.',
      },
      learning: {
        title: 'Adaptive learning and student insights',
        intro: 'Personal learning paths and early signs of who may need help.',
      },
      families: {
        title: 'Parent portal',
        intro:
          'Families see grades, attendance and school news through a private link, no account needed.',
      },
      substitutes: {
        title: 'Substitute packets',
        intro: 'Everything a substitute needs, printed in one click.',
      },
      connections: {
        title: 'Connected tools',
        intro: 'Works with Google, Microsoft, Canva and your school’s course system.',
      },
      schools: {
        title: 'For schools and districts',
        intro: 'Usage, controls, a record of AI decisions and your data, all in one place.',
      },
      growth: {
        title: 'Grow as a teacher',
        intro: 'A private coach and a library shared by teachers help you keep getting better.',
      },
      courses: {
        title: 'Courses',
        intro:
          'Build a whole course with standards, pictures and practice questions, and share it with a private link.',
      },
    },
    steps: {
      signup: {
        title: 'Create your account',
        text: 'Sign up with your email or your Google account. Your free trial starts right away, with no card needed.',
        alt: 'The TeacherHubPro sign-up page with name, email and password fields.',
      },
      commandCenter: {
        title: 'Your Command Center',
        text: 'Each morning you see today’s classes, work waiting to be graded and students who may need help, all on one screen.',
        alt: 'The Command Center with today’s classes, work to grade and a student who may need help.',
      },
      sampleClass: {
        title: 'Try it on a sample class',
        text: 'One click adds a sample class with made-up students, grades and attendance, so you can try everything before adding your own. Remove it whenever you like.',
        alt: 'The sample class page with six made-up students.',
      },
      trySample: {
        title: 'Try it without signing up',
        text: 'Visitors can open a sample school with one click, no account needed. A bar shows the time and AI tries left; email, payments and connections stay off, and it is deleted after 24 hours.',
        alt: 'The dashboard of a sample school, with the bar showing the time and AI tries left.',
      },
      rosterImport: {
        title: 'Import your roster',
        text: 'Upload a spreadsheet with first and last names. Student numbers, parent emails, accommodations and the family’s language are optional columns.',
        alt: 'A class roster after importing students from a spreadsheet.',
      },
      accommodations: {
        title: 'Keep accommodations in one place',
        text: 'Note each student’s accommodations once. They show up where they matter, such as the substitute packet, and stay private to you and your school.',
        alt: 'A student’s edit form with an accommodations field filled in.',
      },
      attendance: {
        title: 'Take attendance in seconds',
        text: 'Mark present, absent, late or excused for each student, add minutes late, and save the day.',
        alt: 'The attendance sheet with a status for each student.',
      },
      attendanceReport: {
        title: 'See attendance at a glance',
        text: 'The attendance report shows each student’s rate and every absence and late arrival for the dates you choose.',
        alt: 'The attendance report with each student’s attendance rate.',
      },
      planner: {
        title: 'Plan your week with standards',
        text: 'Write your weekly plan day by day and pick standards from the official Common Core and Puerto Rico lists. What each code says fills in your expectations. The app never invents a standard code.',
        alt: 'The weekly lesson planner with the Puerto Rico standards picker open.',
      },
      schoolStandards: {
        title: 'The AI follows your standards',
        text: 'Choose your school’s standards list: Common Core, Texas or Puerto Rico. The AI drafts plans, materials and games with official codes from that list only.',
        alt: 'The AI lesson plan form with the Puerto Rico standards list chosen.',
      },
      findState: {
        title: 'Find your state’s standards',
        text: 'Pick your state and see what to do next. Texas, Washington, New Jersey, Montana and Puerto Rico have built-in standards. In any other state, use US Common Core or upload your own codes.',
        alt: 'Settings, with Texas chosen and its standards list built in.',
      },
      ownStandards: {
        title: 'Use your school’s own standards',
        text: 'Paste your school’s list from Excel, like a religion program or your district’s standards. Every row is checked before anything is saved, and the list stays private to your school.',
        alt: 'A school’s own standards list, with every row checked and ready to save.',
      },
      planPrint: {
        title: 'Print in your school’s format',
        text: 'Print plans in the classic format with your school’s header, or in a simple one-page format.',
        alt: 'A weekly lesson plan ready to print in the classic format.',
      },
      curriculum: {
        title: 'Add your curriculum guides',
        text: 'Upload or paste your school’s pacing guides. The AI follows them when it drafts plans, so drafts match what your school teaches.',
        alt: 'The curriculum guides page with a pacing guide ready to use.',
      },
      templates: {
        title: 'Start from a template',
        text: 'Begin a plan from a ready-made unit or from one of your own, then change anything you like.',
        alt: 'The templates page with ready-made units.',
      },
      assistantForm: {
        title: 'Ask the AI assistant',
        text: 'Choose a worksheet, quiz or lesson plan, then the subject, grade, topic and language. Tick ESL support for material at English learners’ level, following WIDA and Puerto Rico standards.',
        alt: 'The AI assistant form with type, topic, grade and ESL support.',
      },
      assistantResult: {
        title: 'Review the draft',
        text: 'The draft is ready in seconds. Copy it, print it, have it read aloud, open it in Canva or save it to OneDrive.',
        alt: 'A worksheet drafted by the AI assistant.',
      },
      assistantSources: {
        title: 'Backed by trusted sources',
        text: 'Every draft is ready to use as it is. If you want, add links to trusted, child-safe websites such as NASA, Smithsonian and National Geographic that support it; anything they don’t confirm is listed for you to check.',
        alt: 'A worksheet with its sources from trusted websites and the statements to check.',
      },
      rubric: {
        title: 'Build rubrics',
        text: 'Start a rubric from scratch or have the AI draft one, then edit every criterion and level. Use it to grade written answers.',
        alt: 'A rubric with criteria and levels, ready to edit.',
      },
      presentation: {
        title: 'Draft a presentation',
        text: 'Give a topic and the number of slides, choose a theme, and edit each slide before you present.',
        alt: 'A presentation drafted by AI, open in the slide editor.',
      },
      presentationActivity: {
        title: 'Activity slides',
        text: 'The AI adds a warm-up and a quick check. Turn any slide into a poll, word cloud, open answer, drawing, quick check or self-check, and edit the question and choices.',
        alt: 'A slide with a quick check: a question and lettered choices, shown in the slide editor.',
      },
      presentationLive: {
        title: 'Present live',
        text: 'Students join with a PIN on their own devices and answer as you present: polls, word clouds, drawings and quick checks. You decide when to close answers and show results. Names stay off the big screen unless you turn them on.',
        alt: 'The teacher’s live lesson screen showing the class’s answers to a quick check.',
      },
      lessonSummary: {
        title: 'What did my class misunderstand?',
        text: 'After a live lesson, the AI reads the answers and drafts what the class seems to have misunderstood, with the evidence and an idea to reteach it. It sees students only as numbers; you see their first names. A private draft, never a grade.',
        alt: 'The AI’s draft of what a class misunderstood in a live lesson, with the students’ first names next to each point.',
      },
      presentationExport: {
        title: 'Present it anywhere',
        text: 'Present from the browser, download PowerPoint, send it to Google Classroom and Slides, open it in Canva, or save it to OneDrive.',
        alt: 'A presentation’s options to send it to Google Classroom, Canva and OneDrive.',
      },
      prepStart: {
        title: 'One sentence, a whole week',
        text: 'Type what you are teaching this week. The Prep Agent drafts the plan, slides and worksheets for each day, a Friday quiz and a note for families.',
        alt: 'The Prep Agent form with one sentence describing the week.',
      },
      prepReview: {
        title: 'You review before anything goes out',
        text: 'Read each piece, keep or drop it, and edit the email to families. Nothing is published or sent until you say so.',
        alt: 'The Prep Agent review with the week’s plan, worksheets, quiz and family email.',
      },
      assignmentList: {
        title: 'All your assignments in one place',
        text: 'Assignments in the menu lists each class’s assignments with their due date, whether students can see them yet, and who has handed them in. Make a new one at the top and go straight to adding its questions.',
        alt: 'A class’s Assignments page: a new assignment form above a list of assignments with their due dates and hand-ins.',
      },
      pdfImport: {
        title: 'Turn a PDF into an online assignment',
        text: 'Upload a worksheet or test as a PDF. The AI reads its questions into an editor where you check each one before saving.',
        alt: 'Questions imported from a PDF, ready to check and save.',
      },
      studentLinks: {
        title: 'Share with student links',
        text: 'Each student gets a private link: no accounts or passwords to manage. You can replace or turn off a link at any time.',
        alt: 'The student links page with a link for each student.',
      },
      studentAnswer: {
        title: 'Students answer on any device',
        text: 'Students open their link on a phone, tablet or computer, answer, and hand in. Questions can be read aloud.',
        alt: 'A student answering an assignment on a phone.',
      },
      aiGrading: {
        title: 'The AI suggests, you decide',
        text: 'Choice questions score themselves. For written answers the AI suggests a score and feedback, and nothing counts until you confirm or change it.',
        alt: 'A student’s answer with an AI-suggested score waiting for the teacher to confirm.',
      },
      gradebook: {
        title: 'A gradebook that adds up',
        text: 'Weighted categories, each student’s overall grade, and only the grades you confirmed.',
        alt: 'The gradebook with categories and each student’s overall grade.',
      },
      reportCards: {
        title: 'Report cards in minutes',
        text: 'Add a comment for each student and download report cards as PDFs, one by one or for the whole class.',
        alt: 'Report cards with grades by category and a teacher’s comment.',
      },
      gameBuilder: {
        title: 'Build a game in minutes',
        text: 'Write your own questions or have the AI draft them, then pick from eleven modes such as quiz, time attack, matching, memory and crossword.',
        alt: 'The game builder with question cards.',
      },
      sortGroups: {
        title: 'Sort into groups',
        text: 'Students put each item in its group: on their own, as homework, or live, where everyone taps each item’s group on their phone. Afterwards they can practise just the groups they missed.',
        alt: 'The game builder in Sort into groups: the group “More than 1/2” with three fractions.',
      },
      questionTypes: {
        title: 'Typed, slider and poll questions',
        text: 'Besides multiple choice, students can type the answer (accents and capitals don’t matter), pick a number on a slider for close-enough points, or vote in a poll that gives no points. After a live game you see what they typed, without names.',
        alt: 'A question card switched to a slider, with its range, right number and margin.',
      },
      gameReview: {
        title: 'Students learn why',
        text: 'After a round, students see the questions they missed with the right answer and a short explanation of why.',
        alt: 'A student’s review after a game, with the right answers and explanations.',
      },
      practiseMistakes: {
        title: 'Practise only what was missed',
        text: 'After a round, students tap “Practise what I missed” to replay just those questions, again until all are right. Practice never changes a grade or score. It works after live games too.',
        alt: 'A student’s practice round with only the questions they missed.',
      },
      homework: {
        title: 'Homework games',
        text: 'Set any class game as homework with a due date. Students play it calmly from their link, as often as they like; families see it on their portal. You see who is done, late or not started, each student’s best score, and the questions most students missed. Grading stays off unless you turn it on.',
        alt: 'A homework progress page: students done or not started, best scores and the most missed questions.',
      },
      aiExplanations: {
        title: 'Explanations written for you',
        text: 'One click asks the AI to write a short “why” for every card that has none. You read and edit them before saving.',
        alt: 'AI-written explanations ready for the teacher to review.',
      },
      coverage: {
        title: 'See which standards you have covered',
        text: 'The coverage report shows how the class did on each standard you tagged, with one click to reteach what needs more work.',
        alt: 'The standards coverage report for a class.',
      },
      presentationStandards: {
        title: 'Slides count toward the plan too',
        text: 'Choose the classes and the standards a presentation teaches, and they show as planned on each class’s curriculum map. Nothing is marked as taught until you say so.',
        alt: 'A presentation’s classes and standards, chosen from the official list.',
      },
      curriculumMap: {
        title: 'See the whole year on one map',
        text: 'Every standard for the class’s grade: planned, taught, tested and learned. You mark what you taught with one tap, and school leaders set the month for each standard and see how many classes are at each step.',
        alt: 'A class’s curriculum map, with each standard planned, taught, tested or learned.',
      },
      liveLobby: {
        title: 'Start a live game',
        text: 'Put the game on the big screen. Students scan the QR code or type a 6-digit PIN, then tap their name from your roster. From their own page, one tap joins.',
        alt: 'The live game lobby with a QR code, the PIN and the students who joined.',
      },
      livePlayer: {
        title: 'Students play on their phones',
        text: 'Each student answers on their own device, against the clock, with points for speed and streaks.',
        alt: 'A student answering a live game question on a phone.',
      },
      liveSupports: {
        title: 'Supports come along',
        text: 'A student’s supports follow them into the game: easy-to-read letters, questions read aloud, a calculator, and full speed points for extra time. Only their own screen shows them.',
        alt: 'A live game question on a student’s phone, with a Listen button and easy-to-read letters.',
      },
      liveReveal: {
        title: 'Reveal, explain, keep going',
        text: 'After each question the big screen shows the right answer, how the class answered and why, then the leaderboard.',
        alt: 'The big screen showing the right answer, the class’s answers and the explanation.',
      },
      liveTeams: {
        title: 'Play in teams',
        text: 'Split the class into 2 to 6 colour teams. Each team scores its players’ average, so a smaller team can still win.',
        alt: 'The big screen ranking the colour teams by their average points.',
      },
      learningPath: {
        title: 'Personal learning paths',
        text: 'Draft a short series of lessons for one student on the topic they need. You edit it, then assign it to their link.',
        alt: 'A learning path drafted for one student, open in the editor.',
      },
      studentLesson: {
        title: 'Lessons at the student’s own pace',
        text: 'The student reads each lesson, answers a quick check, and sees their score. You see their progress.',
        alt: 'A student working through a lesson on a phone.',
      },
      insights: {
        title: 'Know who may need help',
        text: 'Each student’s page brings together grades, attendance and notes. An AI summary suggests next steps for you to consider.',
        alt: 'A student’s page with grades, attendance and an AI summary.',
      },
      announcements: {
        title: 'Post news for families',
        text: 'Post an announcement to the whole school or to one class. Families read it in their portal, and you can also email each family once, in their language.',
        alt: 'The announcements page with a field trip post for the whole school.',
      },
      schoolCalendar: {
        title: 'A school calendar families can follow',
        text: 'Add days with no school and school events. Families see the next 90 days in their portal and can add the calendar to their phone.',
        alt: 'The school calendar with a day with no school and a family event.',
      },
      lunchMenu: {
        title: 'The week’s lunch menu',
        text: 'Type each day’s lunch with its allergy notes, copy last week to save time, or upload the month’s menu as a PDF. Families see this week and next in their portal.',
        alt: 'The lunch menu page with a week of school lunches and allergy notes.',
      },
      familyForms: {
        title: 'Forms families send back',
        text: 'Post the handbook, forms and permission slips. Families download them and send back signed copies from their phone; you approve each one or ask for changes, and every opening is logged.',
        alt: 'The returns checklist with each student’s status for a permission slip.',
      },
      familyConsent: {
        title: 'Family consent with a typed signature',
        text: 'Ask families for a yes or no: a trip, photos, or how student information and AI tools are used. Families sign in their portal by typing their name; you see who answered, remind those still waiting, and download the record. Your school can also require consent before student links open, or before AI works on a student’s schoolwork.',
        alt: 'The answers to a photo-release request, with each family’s answer and signature.',
      },
      progressReports: {
        title: 'Progress reports families sign',
        text: 'Send every family a copy of their child’s report card in one click: teacher-confirmed grades, attendance and your comment, frozen as they were that day. Families read it in their portal and sign that they read it; you see who signed, remind the rest with a fresh link, and download the record.',
        alt: 'A sending of progress reports, with each student’s family marked signed or waiting.',
      },
      pickupList: {
        title: 'Contacts and the pickup list',
        text: 'Keep each child’s parents and emergency contacts, and print who may pick them up. Families check theirs in the portal, with numbers partly hidden.',
        alt: 'A printable pickup list showing who may collect each student and whom to call in an emergency.',
      },
      familyMessages: {
        title: 'Messages with families',
        text: 'Families write to their child’s teacher from their portal, and the teacher replies in the app. Email only says a message is waiting, never what it says.',
        alt: 'A conversation between a family and the teacher, with the reply box.',
      },
      parentPortal: {
        title: 'Keep families in the loop',
        text: 'Families open a private link to see confirmed grades and attendance. Weekly notes from the Prep Agent can go to each family in their own language.',
        alt: 'The parent portal on a phone with grades and attendance.',
      },
      subPacket: {
        title: 'Be ready for a substitute',
        text: 'The substitute packet gathers your schedule, roster, plans, routines and contacts, ready to print.',
        alt: 'A substitute packet with schedule, roster and routines.',
      },
      integrations: {
        title: 'Connect your tools',
        text: 'Connect Google Classroom, Google Drive, Microsoft OneDrive and Teams, Canva and your calendar. You choose what is shared, one tool at a time.',
        alt: 'The Connected tools page with Google, Microsoft and Canva.',
      },
      schoolSystems: {
        title: 'Your school’s course system',
        text: 'Schools can open TeacherHubPro inside Canvas, Schoology, Moodle and D2L Brightspace and send confirmed grades back, through the LTI 1.3 standard. Available on request.',
        alt: 'The school systems section of Connected tools.',
      },
      schoolOverview: {
        title: 'The school overview',
        text: 'School leaders see how each teacher uses the app and can turn AI features and student flags on or off for the school.',
        alt: 'The school overview with usage by teacher and school-wide switches.',
      },
      applyForm: {
        title: 'The online application',
        text: 'Families apply from a link on your website. The form opens with your school’s logo and name, thanks them in their own language, and works on any phone.',
        alt: 'The online application on a phone, with the school’s logo and name at the top.',
      },
      admissions: {
        title: 'Online applications',
        text: 'Share one link, and families apply online in their language: parents, home address and each child. You review each application, keep notes the family never sees, and accept or decline.',
        alt: 'An application with the student, the parents and the school’s status and notes.',
      },
      schoolUsers: {
        title: 'Manage your school’s users',
        text: 'Give teachers and administrators the right role, and move a class to another teacher when someone leaves.',
        alt: 'The school users page with roles.',
      },
      approvals: {
        title: 'A record of every AI decision',
        text: 'AI work reaches students and families only after a teacher approves it. The approvals record shows who approved what and when, without student names or grades.',
        alt: 'The approvals record listing what teachers approved.',
      },
      dataExport: {
        title: 'Your data stays yours',
        text: 'Download all of your school’s data at any time, or delete the school and its data yourself.',
        alt: 'The settings page with the school data download and deletion.',
      },
      languages: {
        title: 'Seven languages',
        text: 'Use the app in English, Spanish, French, Portuguese, German, Italian or Chinese. The AI writes in the language you choose.',
        alt: 'The settings page with the language picker.',
      },
      questionStandards: {
        title: 'Standards on every question',
        text: 'Tag each question with the standards it tests. The AI suggests them, and you approve.',
        alt: 'A question builder with standards tagged on each question.',
      },
      skillGroups: {
        title: 'See who needs what',
        text: 'Confirmed grades give every student a level on each standard. Classroom Intelligence groups the class into reteach, practice and demonstrated, with the evidence.',
        alt: 'A class’s skills page with students grouped by level for each standard.',
      },
      supportPlan: {
        title: 'Support plans for each group',
        text: 'For any group, the AI drafts a support plan with activities and minutes, and no student names. You edit and approve it, then make its worksheet or game.',
        alt: 'An AI draft of a support plan with a goal and timed activities.',
      },
      followUp: {
        title: 'Check that it worked',
        text: 'A follow-up check shows each student’s score before and after the plan. You record the outcome, and the Command Center counts the time saved.',
        alt: 'A support plan’s follow-up with scores before and after.',
      },
      learningProfile: {
        title: 'A profile for every student',
        text: 'Each student’s learning profile shows strengths, growth, support history and supports, built from confirmed grades only.',
        alt: 'A student’s learning profile with strengths and growth.',
      },
      learningSupports: {
        title: 'Supports, not labels',
        text: 'Tick what a student needs, never a label. Their pages then open with tools such as easy-to-read letters, one question at a time and read-aloud.',
        alt: 'A student’s supports, ticked by area of need.',
      },
      observations: {
        title: 'See what keeps coming up',
        text: 'Log what you see in a few taps, never a diagnosis. TeacherHubPro shows the pattern over time, suggests supports to try, and keeps every entry private to you.',
        alt: 'A teacher’s observation log with a weekly chart and supports to try.',
      },
      adaptedAssignment: {
        title: 'Adapted assignments',
        text: 'Ask for a version of an assignment for chosen students. They see it under the same title, with no label. Easier to access, never easier to pass.',
        alt: 'An assignment with an adapted version for chosen students.',
      },
      adaptedGame: {
        title: 'Adapted games',
        text: 'Chosen students play their own version of a game as homework, with no label, and their right answers still count.',
        alt: 'A game with an adapted version for chosen students.',
      },
      studyHelper: {
        title: 'A study helper for students',
        text: 'When you turn it on, students ask a study helper about their class’s topics on their own link. It stays on topic, and you can read every conversation.',
        alt: 'A student asking the study helper about fractions on a phone.',
      },
      projects: {
        title: 'Real-world projects',
        text: 'The AI drafts a real-world project with a rubric. You edit and assign it, and when students hand it in, the AI suggests a grade that you confirm.',
        alt: 'A real-world project draft with days, tasks and a rubric.',
      },
      familyCards: {
        title: 'Learning cards for families',
        text: 'The AI drafts a card that explains a skill in the family’s language. Families see it only after you check and share it.',
        alt: 'A family’s phone showing a card about a skill their child is learning.',
      },
      familySupports: {
        title: 'Families see what helps',
        text: 'Choose which supports a family sees. Their portal says what each one does at school, with a simple idea to try at home. You can stop sharing at any time.',
        alt: 'A family’s phone showing what helps their child, at school and at home.',
      },
      schoolLearning: {
        title: 'Learning across the school',
        text: 'Leaders see skill levels across classes from confirmed results, with no student names, and how they changed.',
        alt: 'The school learning dashboard with skill levels by class.',
      },
      impactReport: {
        title: 'Verified impact reports',
        text: 'Reports built only from confirmed records compare before and during, then publish as a sealed link you can share or turn off.',
        alt: 'A verified impact report comparing before and during.',
      },
      privacyCenter: {
        title: 'The privacy center',
        text: 'See how long data is kept and who opened each student record. A principal sees the school’s learning but opens no records outside their own classes.',
        alt: 'The privacy center with data kept and the access log.',
      },
      pilot: {
        title: 'A structured pilot',
        text: 'Set up a pilot with goals such as attendance or hours saved. A live panel tracks them, and Finish freezes the report.',
        alt: 'A school pilot with goals and progress so far.',
      },
      growthCoach: {
        title: 'Your private growth coach',
        text: 'Set goals and reflect on your lessons, and the coach suggests ideas to try. It is private: only you see it.',
        alt: 'A teacher’s growth coach with a goal and ideas to try.',
      },
      sharedLibrary: {
        title: 'Share with other teachers',
        text: 'Share rubrics and plans with your school or every teacher. Shared work is reviewed first, and you can copy what others share.',
        alt: 'The shared library with rubrics and plans from teachers.',
      },
      courseOutline: {
        title: 'A whole course from one title',
        text:
          'Type a title and choose the subject and grade. AI suggests the units and lessons with standards from your list, and you change anything you like.',
        alt: 'A course with its units and lessons, each with its standards.',
      },
      courseLesson: {
        title: 'Lessons that come with pictures',
        text:
          'AI writes the reading, an illustration and practice questions. Make a new picture with AI, draw a diagram or upload your own. Students see nothing until you say it is ready.',
        alt:
          'A course lesson open in the editor, with an illustration made by AI and the buttons to change it.',
      },
      courseStudent: {
        title: 'Students learn from a private link',
        text:
          'They read, look at the pictures and answer practice questions on any device, with no account. You see who finished each lesson.',
        alt: 'A course lesson with an illustration on a student’s phone.',
      },
    },
  },
};
