import type { MarketingMessages } from './marketing-types.ts';

// Der Text der öffentlichen Website auf Deutsch: Marketingseiten, der Website-Chat und die
// Rechtsseiten. Alles, was er sagt, muss heute auf die App zutreffen.

export const marketingDe: MarketingMessages = {
  marketing: {
    marketplace: {
      badgeAlt: 'Erhältlich im Google Workspace Marketplace',
      trademark:
        'Google Workspace Marketplace und das Google Workspace Marketplace-Logo sind Marken von Google LLC.',
    },
    nav: {
      label: 'Hauptmenü',
      demo: 'Demo',
      features: 'Funktionen',
      useCases: 'Für wen',
      pricing: 'Preise',
      freeTools: 'Gratis-Tools',
      contact: 'Kontakt',
      logIn: 'Anmelden',
      startTrial: 'Kostenlos testen',
    },
    footer: {
      tagline:
        'Das intelligente Betriebssystem für Bildung – für Lehrkräfte, Schulen und Familien mit Homeschooling.',
      product: 'Produkt',
      useCases: 'Anwendungsfälle',
      company: 'Unternehmen',
      legal: 'Rechtliches und Vertrauen',
      ai: 'KI-Funktionen',
      integrations: 'Integrationen',
      enterprise: 'Schulen und Bezirke',
      help: 'Hilfe',
      rights: '© {year} TeacherHubPro',
      follow: 'TeacherHubPro folgen',
      linkedin: 'TeacherHubPro auf LinkedIn',
      youtube: 'TeacherHubPro auf YouTube',
    },
    testimonials: {
      nancy:
        'TeacherHubPro hat mir geholfen, die Unterrichtsplanung zu vereinfachen, Aktivitäten im Klassenzimmer zu organisieren und weniger Zeit mit Verwaltungsaufgaben zu verbringen. Da ich all diese Werkzeuge auf einer Plattform habe, kann ich mehr Zeit für den Unterricht und die individuellen Lernbedürfnisse meiner Schüler aufwenden.',
      omayra:
        'TeacherHubPro bietet praktische Werkzeuge, die Klassenführung und Unterrichtsplanung effizienter machen. Die KI-gestützten Funktionen helfen mir, Unterrichtsmaterialien vorzubereiten, die Beteiligung der Schüler zu fördern und meine täglichen Aufgaben als Lehrkraft wirksamer zu bewältigen.',
      johana:
        'Ich habe die App geöffnet und den Bereich zum Erstellen mit KI ausprobiert: Ich habe eine Klasse angelegt, Standards ausgewählt, eine Aufgabe und ein Spiel erstellt und einiges mehr. Die App war leicht zu bedienen. Sie hat die Aufgaben schnell erstellt und ließ mich sie als PDF speichern. Mir ist aufgefallen, dass sie Noten, Punkteberichte und Präsentationen erstellt. Ich halte sie für eine gute App, die man Schulen anbieten kann, denn mit ihren KI-Werkzeugen ist sie auf der Höhe der Zeit.',
    },
    landing: {
      translatedFromSpanish: 'Aus dem Spanischen übersetzt',
      pilotCta: 'Pilotprojekt für Ihre Schule anfragen',
      pillarPlanTitle: 'Planen und gestalten',
      pillarPlanText:
        'Machen Sie aus einem Satz eine Woche mit Plänen, Folien und Arbeitsblättern, abgestimmt auf die Standards Ihrer Wahl.',
      pillarTeachTitle: 'Unterrichten und begeistern',
      pillarTeachText:
        'Präsentieren Sie live, während die Schüler auf ihren eigenen Geräten antworten, nutzen Sie 11 Arten von Lernspielen und erfassen Sie die Anwesenheit mit wenigen Klicks.',
      pillarGradeTitle: 'Bewerten und informieren',
      pillarGradeText:
        'Importieren Sie einen PDF-Test, bestätigen Sie die von der KI vorgeschlagenen Noten, drucken Sie Zeugnisse und teilen Sie bestätigte Noten mit den Familien.',
      testimonialsTitle: 'Was Lehrkräfte sagen',
      translatedNote: 'Aus dem Englischen übersetzt',
      teacherRole: 'Lehrkraft',
      metaTitle: 'TeacherHubPro: intelligentes Betriebssystem für Bildung',
      metaDescription:
        'Unterricht planen, bewerten, jedes Kind fördern und Familien einbeziehen, im intelligenten Betriebssystem für Bildung. Die KI entwirft, Sie entscheiden.',
      featuresTitle: 'Alles, was eine Unterrichtswoche braucht',
      featuresIntro: 'Ein verbundenes System für Planung, Unterricht, Bewertung und Familien.',
      howTitle: 'So funktioniert es',
      how1Title: 'Richten Sie Ihre Klassen ein',
      how1Text:
        'Legen Sie eine Klasse an und importieren Sie Ihre Klassenliste aus einer Tabelle oder aus Google Classroom.',
      how2Title: 'Lassen Sie die KI entwerfen',
      how2Text:
        'Fordern Sie einen Wochenplan, Folien, ein Arbeitsblatt, ein Quiz oder die Vorbereitung einer ganzen Woche an. Jedes Ergebnis ist ein Entwurf.',
      how3Title: 'Prüfen und verwenden',
      how3Text:
        'Bearbeiten Sie alles; dann unterrichten Sie, weisen zu, bewerten und teilen. Nichts erreicht Schülerinnen und Schüler oder Familien, bevor Sie es freigeben.',
      sourcesTitle: 'KI, der Sie vertrauen können – mit Quellen belegt',
      sources1Title: 'Durch vertrauenswürdige Quellen belegt',
      sources1Text:
        'Mit einem Klick erhält ein Arbeitsblatt Links zu vertrauenswürdigen, kindgerechten Websites wie NASA, Smithsonian, National Geographic und Khan Academy, die seine Fakten belegen.',
      sources2Title: 'Zeigt, was sich nicht bestätigen lässt',
      sources2Text:
        'Jede Aussage, die diese Websites nicht belegen, wird Ihnen zur Prüfung aufgelistet.',
      sources3Title: 'Sie haben das letzte Wort',
      sources3Text: 'Nichts erreicht die Lernenden, bevor Sie es freigeben.',
      whoTitle: 'Gemacht für',
      whoIntro:
        'Lehrkräfte im Klassenzimmer, Homeschooling-Familien, Nachhilfelehrkräfte und ganze Schulen.',
      trustTitle: 'Schülerdaten, sorgfältig behandelt',
      trustIntro:
        'Schülerinnen und Schüler sind minderjährig, und die App ist darauf ausgerichtet.',
      trust1:
        'Schülerinnen, Schüler und Eltern nutzen private Links statt Konten. Die Links sind zufällig, werden nur als Hashes gespeichert und können widerrufen werden.',
      trust2:
        'Jeder Datensatz gehört zu genau einer Schule, und nur die Lehrkräfte dieser Schule können darauf zugreifen.',
      trust3:
        'Die KI erhält nur, was eine Aufgabe braucht. Schüleranalysen erhalten Zahlen, niemals einen Namen.',
      trust4: 'KI-Noten und -Vorschläge bleiben Entwürfe, bis eine Lehrkraft sie bestätigt.',
      trustMore: 'Zum Trust Center',
      pricingTitle: 'Einfache Preise',
      pricingIntro:
        'Beginnen Sie mit einer kostenlosen {days}-tägigen Testphase. Keine Zahlungskarte nötig.',
      pricingSee: 'Alle Tarife ansehen',
      faqTitle: 'Fragen',
      faq1Q: 'Brauche ich für die Testphase eine Zahlungskarte?',
      faq1A:
        'Nein. Die Testphase gibt Ihnen 7 Tage lang vollen Zugriff; einen Tarif wählen Sie nur, wenn Sie weitermachen möchten.',
      faq2Q: 'Bewertet die KI für mich?',
      faq2A:
        'Sie schlägt Punktzahlen und Feedback für offene Antworten vor. Sie bestätigen jede Note, bevor sie zählt.',
      faq3Q: 'Welche Sprachen werden unterstützt?',
      faq3A:
        'TeacherHubPro ist vollständig in sieben Sprachen verfügbar: Englisch, Spanisch, Französisch, Portugiesisch, Deutsch, Italienisch und Chinesisch, und die KI schreibt in der Sprache Ihrer Wahl.',
      faq4Q: 'Funktioniert es mit Google Classroom?',
      faq4A:
        'Ja. Sie können Klassenlisten importieren, Aufgaben und Word-Dokumente veröffentlichen, Präsentationen als Google Slides senden und Google-Forms-Quizze erstellen.',
      faq5Q: 'Kann meine ganze Schule es nutzen?',
      faq5A:
        'Ja. Mit den Tarifen „Schule“ und „Bezirk“ fügen Sie einer Schule Lehrkräfte hinzu, mit Verwaltungsseiten und Massenimport.',
      faq6Q: 'Kann ich dem vertrauen, was die KI schreibt?',
      faq6A:
        'Sie können es prüfen. Mit einem Klick wird ein Arbeitsblatt durch Links zu vertrauenswürdigen, kindgerechten Websites belegt, die seine Fakten stützen, und was sie nicht bestätigen, wird markiert. Nichts erreicht die Lernenden, bevor Sie es freigeben.',
      ctaTitle: 'Probieren Sie es mit Ihren eigenen Klassen aus',
      ctaText:
        'Richten Sie in wenigen Minuten eine Klasse ein und lassen Sie die KI Ihre nächste Woche entwerfen.',
    },
    freeTools: {
      faq1Q: 'Sind diese Werkzeuge wirklich kostenlos?',
      faq1A:
        'Ja. Nutzen Sie den Notenrechner, den Zufallsgruppen-Generator und das Werkzeug „Bewertungsraster erstellen“ so oft Sie möchten, ohne Konto und ohne Testphase.',
      faq2Q: 'Speichern Sie, was ich eingebe?',
      faq2A:
        'Nein. Jedes Werkzeug läuft in Ihrem Browser, deshalb erreichen uns Namen, Noten und Rastertexte nie. Wenn Sie die Seite schließen, ist alles weg; drucken oder kopieren Sie also, was Sie behalten möchten.',
      faq3Q: 'Kann ich sie mit meiner Klasse nutzen?',
      faq3A:
        'Ja. Losen Sie Namen aus oder bilden Sie Gruppen an der Tafel, drucken Sie ein Raster zum Austeilen oder prüfen Sie eine gewichtete Note während eines Elterngesprächs.',
      faq4Q: 'Was bietet TeacherHubPro zusätzlich?',
      faq4A:
        'Der vollständige Arbeitsbereich bündelt Ihre Klassen, das Notenbuch, die Anwesenheit und die Zeugnisse, und seine KI entwirft Unterrichtspläne, Arbeitsblätter und Quizze, die Sie prüfen. Starten Sie eine kostenlose Testphase, um ihn auszuprobieren.',
      metaTitle: 'Kostenlose Tools: Noten, Gruppen, Raster',
      metaDescription:
        'Kostenlose Tools für Lehrkräfte, ohne Anmeldung: Rechner für gewichtete Noten, Zufallsgruppen, Namensauswahl und druckbare Bewertungsraster.',
      title: 'Kostenlose Tools für Lehrkräfte',
      intro: 'Sofort nutzbar, ohne Konto.',
      open: 'Öffnen',
      privacy:
        'Alles bleibt auf Ihrem Computer: Nichts, was Sie hier eingeben, wird an uns gesendet oder gespeichert.',
      more: 'Weitere kostenlose Tools',
      gradeName: 'Notenrechner',
      gradeMetaTitle: 'Notenrechner mit Gewichtung für Lehrkräfte: kostenlos',
      gradeMetaDescription:
        'Kostenloser Rechner für gewichtete Noten: Gewichtungen und Punkte eingeben, Endprozent, Buchstabennote und GPA sehen. Nichts verlässt Ihren Computer.',
      gradeSummary: 'Gewichtete Kategorien rein; Endprozent, Buchstabennote und GPA raus.',
      gradeIntro:
        'Fügen Sie jede Kategorie mit ihrem Gewicht hinzu und tippen Sie die Punkte ein. Die Endnote aktualisiert sich beim Tippen.',
      category: 'Kategorie {n}',
      name: 'Name',
      weight: 'Gewicht (%)',
      scores: 'Punkte',
      scoresHint: 'Eine pro Zeile, z. B. 18/20, 85 oder 92%.',
      unread: '{count} konnten nicht gelesen werden und zählen nicht.',
      addCategory: 'Kategorie hinzufügen',
      removeCategory: 'Kategorie entfernen',
      result: 'Endnote',
      average: 'Durchschnitt: {percent}%',
      noScores: 'Noch keine Punkte',
      letter: 'Buchstabennote',
      gpa: 'GPA (4,0-Skala)',
      empty: 'Tippen Sie Punkte ein, um die Note zu sehen.',
      weightWarning:
        'Die Gewichte ergeben {total}%, nicht 100%, daher zählt jede Kategorie im Verhältnis zu ihrem Gewicht.',
      gradeCta:
        'Das Notenbuch von TeacherHubPro rechnet das für jeden Schüler beim Eintragen aus und füllt die Zeugnisse.',
      groupName: 'Zufallsgruppen-Generator',
      groupMetaTitle: 'Zufallsgruppen-Generator und Namensauswahl: kostenlos',
      groupMetaDescription:
        'Klassenliste einfügen, Zufallsgruppen bilden oder eine Person zufällig auswählen. Kostenlos, ohne Anmeldung, die Namen bleiben auf Ihrem Computer.',
      groupSummary: 'Klassenliste einfügen, dann Zufallsgruppen bilden oder einen Namen ziehen.',
      groupIntro:
        'Fügen Sie die Namen ein, wählen Sie die Aufteilung und drücken Sie den Knopf. Erneut drücken für neue Gruppen.',
      names: 'Namen',
      namesHint: 'Einer pro Zeile oder durch Kommas getrennt.',
      namesCount: '{count} Namen',
      splitBy: 'Aufteilen nach',
      byCount: 'Anzahl der Gruppen',
      bySize: 'Personen pro Gruppe',
      howMany: 'Wie viele',
      make: 'Gruppen bilden',
      group: 'Gruppe {n}',
      pick: 'Namen ziehen',
      picked: 'Gezogen: {name}',
      groupCta:
        'In TeacherHubPro sind Ihre Klassenlisten schon da: für Anwesenheit, Noten und Live-Spiele.',
      rubricName: 'Bewertungsraster erstellen',
      rubricMetaTitle: 'Kostenloser Bewertungsraster-Generator für Lehrkräfte',
      rubricMetaDescription:
        'Erstellen Sie ein Bewertungsraster mit eigenen Kriterien und Stufen und drucken oder kopieren Sie es in ein Dokument. Kostenlos, ohne Anmeldung.',
      rubricSummary: 'Kriterien und Stufen in einem Raster zum Drucken oder Kopieren.',
      rubricIntro:
        'Benennen Sie Kriterien und Stufen, beschreiben Sie jedes Feld und drucken oder kopieren Sie dann das Raster.',
      rubricTitle: 'Titel des Rasters',
      rubricTitleDefault: 'Mein Bewertungsraster',
      print: 'Drucken',
      copy: 'Als Text kopieren',
      copied: 'Kopiert.',
      rubricCta:
        'TeacherHubPro entwirft Bewertungsraster mit KI, speichert sie und nutzt sie beim Bewerten von Aufsätzen.',
      faqTitle: 'Häufige Fragen',
      relatedTitle: 'Weitere kostenlose Tools für Lehrkräfte',
      gradeFaq1Q: 'Wie wird eine gewichtete Note berechnet?',
      gradeFaq1A:
        'Der Durchschnitt jeder Kategorie ist die erreichte Punktzahl geteilt durch die mögliche. Jeder Durchschnitt wird mit seiner Gewichtung multipliziert, und die Summe wird durch die Summe der Gewichtungen geteilt. Eine Kategorie ohne Noten zählt noch nicht; die anderen zählen im Verhältnis ihrer Gewichtung.',
      gradeFaq2Q: 'Welche Buchstabennoten und welchen GPA verwendet er?',
      gradeFaq2A:
        'A ist ab 90 %, B ab 80 %, C ab 70 % und D ab 60 %; unter 60 % ist F. Der GPA nutzt die 4,0-Skala: ab 90 % ist er 4,0, und innerhalb jeder Stufe zählt jeder Punkt ein Zehntel, also ergibt 85 % den Wert 3,5.',
      gradeFaq3Q: 'Müssen die Gewichtungen 100 % ergeben?',
      gradeFaq3A:
        'Nein. Ergeben sie mehr oder weniger, zählt jede Kategorie trotzdem im Verhältnis ihrer Gewichtung, und der Rechner zeigt Ihnen die Summe.',
      groupFaq1Q: 'Wie viele Namen kann ich verwenden?',
      groupFaq1A: 'Bis zu 200, einer pro Zeile oder durch Kommas getrennt.',
      groupFaq2Q: 'Kann ich Gruppen mit fester Größe bilden?',
      groupFaq2A:
        'Ja. Wählen Sie „Personen pro Gruppe“ für Gruppen einer bestimmten Größe oder „Anzahl der Gruppen“, um die Klasse in so viele Gruppen aufzuteilen. Drücken Sie die Taste erneut für eine neue Mischung.',
      groupFaq3Q: 'Werden die Namen irgendwo gespeichert?',
      groupFaq3A:
        'Nein. Die Gruppen entstehen in Ihrem Browser; nichts, was Sie einfügen, wird an uns gesendet oder gespeichert.',
      rubricFaq1Q: 'Was ist ein Bewertungsraster?',
      rubricFaq1A:
        'Eine Bewertungshilfe: eine Tabelle mit den bewerteten Kriterien an der Seite, den Leistungsstufen oben und einer Beschreibung jeder Stufe für jedes Kriterium.',
      rubricFaq2Q: 'Wie erstelle ich hier ein Raster?',
      rubricFaq2A:
        'Geben Sie einen Titel ein, benennen Sie Kriterien und Stufen und beschreiben Sie jedes Feld. Drücken Sie dann Drucken oder Als Text kopieren, um es in ein Dokument einzufügen.',
      rubricFaq3Q: 'Kann die KI das Raster für mich schreiben?',
      rubricFaq3A:
        'In TeacherHubPro ja: Die KI entwirft ein Raster, und Sie bearbeiten es, bevor Sie es verwenden. Dieses kostenlose Tool ist die manuelle Version, ohne Konto.',
    },
    home: {
      bestValue: 'Bestes Preis-Leistungs-Verhältnis',
      seeItWork: 'In Aktion ansehen',
      fullTour: 'Die ganze Tour ansehen, Schritt für Schritt',
      factTrial: '{days} Tage kostenlos testen',
      factNoCard: 'Keine Zahlungskarte nötig',
      factLanguages: '7 Sprachen',
      factSources: 'KI mit vertrauenswürdigen Quellen belegt',
      demoEyebrow: 'In Aktion ansehen',
      demoTitle: 'Ein Satz. Eine ganze Woche.',
      demoIntro:
        'Wählen Sie eine Aufgabe und sehen Sie TeacherHubPro dabei zu. Die KI erstellt Entwürfe, und nichts erreicht Schüler oder Familien, bevor Sie zustimmen.',
      demoLabel: 'Demo',
      sampleNote: 'Beispielklasse zur Veranschaulichung.',
      replay: 'Noch einmal',
      tabPrep: 'Meine Woche planen',
      tabGrade: 'Einen Test bewerten',
      tabGame: 'Live-Spiel starten',
      tabFamily: 'Familien informieren',
      prepTitle: 'Vorbereitungsagent',
      prepText:
        'Tippen Sie einen Satz. Sie erhalten einen Plan von Montag bis Freitag, Folien, Arbeitsblätter, ein Freitagsquiz und eine E-Mail an die Eltern, bereit zur Prüfung.',
      prepRule: 'Alles bleibt ein Entwurf, bis Sie es freigeben.',
      prepPrompt: 'Brüche für meine 4. Klasse, Woche vom 23. November',
      prepMon: 'Mo',
      prepTue: 'Di',
      prepWed: 'Mi',
      prepThu: 'Do',
      prepFri: 'Fr',
      prepDay1: 'Was ist ein Bruch?',
      prepDay2: 'Brüche am Zahlenstrahl',
      prepDay3: 'Gleichwertige Brüche',
      prepDay4: 'Brüche vergleichen',
      prepDay5: 'Wiederholung und Quiz',
      prepSlides: '5 Foliensätze',
      prepWorksheets: '5 Arbeitsblätter',
      prepQuiz: 'Freitagsquiz',
      prepEmail: 'E-Mail an die Eltern',
      draft: 'Entwurf',
      approved: 'Freigegeben',
      prepReview: 'Prüfen Sie jeden Teil, ändern Sie, was Sie möchten, und geben Sie frei.',
      prepApprove: 'Woche freigeben',
      prepDone:
        'Freigegeben. Folien und Arbeitsblätter sind bereit, und die E-Mail an die Eltern ist verschickt.',
      gradeTitle: 'Bewertung mit KI',
      gradeText:
        'Schüler antworten über einen privaten Link. Die KI schlägt eine Note vor und begründet sie, und Sie behalten oder ändern sie mit einem Klick.',
      gradeRule: 'Nur Noten, die Sie bestätigen, kommen ins Notenbuch und in die Zeugnisse.',
      gradeQuestionLabel: 'Frage 4 · Kurze Antwort',
      gradeQuestion: 'Warum brauchen wir einen gemeinsamen Nenner, bevor wir 1/3 und 1/4 addieren?',
      gradeAnswerLabel: 'Antwort des Schülers',
      gradeAnswer:
        'Weil die Teile unterschiedlich groß sind, kann man sie nicht einfach addieren. Man macht aus beiden Zwölftel, damit sie passen: 4/12 + 3/12 = 7/12.',
      gradeSuggestion: 'Vorschlag der KI',
      gradeReason1: 'Erklärt, warum die Teile gleich groß sein müssen',
      gradeReason2: 'Gemeinsamer Nenner und Summe richtig',
      gradeReason3: 'Könnte den Begriff „gleichwertige Brüche“ nennen',
      gradeKeep: '{score} behalten',
      gradeChange: 'Auf {score} ändern',
      gradeKept: 'Von Ihnen bestätigt · jetzt im Notenbuch',
      gradeChanged: 'Von Ihnen auf {score} geändert · jetzt im Notenbuch',
      gameTitle: 'Live-Spiele',
      gameText:
        'Starten Sie ein Spiel, zeigen Sie die PIN, und die Klasse macht mit Handy, Tablet oder Laptop mit. Die Punkte aktualisieren sich live.',
      gameRule: 'Schüler treten mit PIN und Namen bei. Ohne Konten.',
      gameJoin: 'Beitreten auf teacherhubpro.com/play',
      gameTeam1: 'Team Eule',
      gameTeam2: 'Team Fuchs',
      gameTeam3: 'Team Biene',
      gameQuestion: 'Was ist größer?',
      gameEqual: 'Beide sind gleich',
      gameUnsure: 'Nicht zu sagen',
      familyTitle: 'Familienportal',
      familyText:
        'Jede Familie erhält einen privaten Link nur zum Lesen, mit bestätigten Noten und Anwesenheit.',
      familyRule: 'Noten, die Sie nicht bestätigt haben, bleiben verborgen.',
      familyPortal: 'Familienportal · privater Link',
      familyQuiz: 'Quiz zu Brüchen',
      familyReading: 'Lesetagebuch, Woche 3',
      familyScience: 'Naturwissenschaftsprojekt',
      familyTest: 'Test zur Einheit',
      familyHidden: 'Sichtbar, sobald die Lehrkraft bestätigt',
      familyAttendance: 'Anwesenheit in diesem Halbjahr',
      prepRow1: 'Unterrichtsplan, Montag bis Freitag',
      prepRow2: 'Folien und Arbeitsblätter',
      prepRow3: 'E-Mail an die Eltern',
      ready: 'Fertig',
      waiting: 'Wartet auf Sie',
      languagesEyebrow: 'Sieben Sprachen, vollständig übersetzt',
      languagesWrites: 'Die KI schreibt in der Sprache, die Sie wählen:',
      languagesPick: 'Sprache wählen',
      pauseMotion: 'Animationen anhalten',
      playMotion: 'Animationen abspielen',
      hello: 'Hallo, Klasse!',
      sampleTitle: 'Arbeitsblatt zu Brüchen',
      toolsEyebrow: 'Funktioniert mit Ihren Tools',
      toolsTitle: 'Passt in Ihren Schulalltag',
      toolsIntro: 'Senden Sie Arbeiten an die Tools, die Ihre Schüler schon öffnen.',
      toolsReady: 'Sofort nutzbar',
      pathStep1: 'Die KI entwirft',
      pathText1: 'Noten, Pläne und Eltern-E-Mails beginnen als Entwürfe.',
      pathStep2: 'Sie prüfen',
      pathText2: 'Behalten, ändern oder verwerfen.',
      pathStep3: 'Sie geben frei',
      pathText3: 'Jede Freigabe wird mit Person und Zeitpunkt protokolliert.',
      pathStep4: 'Familien sehen es',
      pathText4: 'Nur bestätigte Noten erreichen Zeugnisse und Portale.',
      save: '{percent} % sparen',
      stickyText: 'Alle Tools {days} Tage kostenlos testen',
    },
    video: {
      title: 'TeacherHubPro in zwei Minuten',
      note: 'Auf Deutsch gesprochen, mit Untertiteln: Wählen Sie im Player „CC“.',
      scriptTitle: 'Den Text des Videos lesen',
    },
    feature: {
      lesson_planner: {
        title: 'Unterrichtsplaner',
        text: 'Wochenpläne nach den Standards Ihrer Wahl, von der KI entworfen und von Ihnen bearbeitet.',
      },
      courses: {
        title: 'Kurse',
        text: 'Ganze Kurse mit Einheiten, Lektionen, Bildern und Übungsfragen, von der KI entworfen und von Ihnen geprüft.',
      },
      ai_assistant: {
        title: 'KI-Assistent',
        text: 'Arbeitsblätter, Quizze, Zusammenfassungen und Aktivitäten in Ihrer Sprache.',
      },
      presentations: {
        title: 'Präsentationen',
        text: 'Von der KI entworfene Folien, im Vollbild präsentiert, gedruckt oder an Google Classroom gesendet.',
      },
      gradebook: {
        title: 'Notenbuch und Zeugnisse',
        text: 'Gewichtete Kategorien, Aufgaben und Zeugnisse als PDF mit dem Logo Ihrer Schule.',
      },
      attendance: {
        title: 'Anwesenheit',
        text: 'Tägliche Anwesenheit mit Verspätungen, entschuldigten Tagen und Berichten.',
      },
      assignments: {
        title: 'Online-Tests und KI-Bewertung',
        text: 'Erstellen Sie Fragen oder importieren Sie einen PDF-Test; Schülerinnen und Schüler antworten über einen Link; Sie bestätigen die von der KI vorgeschlagenen Noten.',
      },
      games: {
        title: 'Spiele und Live-Spiele',
        text: 'Lernspiele in vielen Modi und Live-Klassenspiele, denen Schülerinnen und Schüler mit einer PIN beitreten.',
      },
      learning: {
        title: 'Lernpfade',
        text: 'Von der KI entworfene Lektionen mit Lernkontrollen, über private Links an Schülerinnen und Schüler zugewiesen.',
      },
      interventions: {
        title: 'Förderung und Fördermaßnahmen',
        text: 'Sehen Sie, wer Hilfe braucht, geben Sie einen Förderplan frei und prüfen Sie, ob er gewirkt hat.',
      },
      families: {
        title: 'Familienportal',
        text: 'Jede Familie erhält einen privaten Link mit Lesezugriff auf bestätigte Noten und die Anwesenheit.',
      },
      command_center: {
        title: 'Kommandozentrale',
        text: 'Die heutigen Klassen, was zu bewerten ist, Schülerinnen und Schüler, die Hilfe brauchen könnten, und Vorschläge.',
      },
      prep_agent: {
        title: 'Vorbereitungsagent',
        text: 'Aus einem Satz wird eine Woche: Plan, Folien, Arbeitsblätter, ein Freitagsquiz und eine Elternmail zur Prüfung.',
      },
      schools: {
        title: 'Für Schulen',
        text: 'Schuladministratoren verwalten Benutzer und Rollen; Massenimport von Lehrkräften und Schülerinnen und Schülern.',
      },
    },
    featuresPage: {
      howTitle: 'So funktioniert es',
      pointsTitle: 'Was Sie erhalten',
      relatedTitle: 'Verwandte Funktionen',
      tourLink: 'Alle Schritte in der Produkttour ansehen',
      faqTitle: 'Häufige Fragen',
      metaTitle: 'Funktionen: Planung, Noten und KI | TeacherHubPro',
      metaDescription:
        'Unterrichtsplanung, KI-Werkzeuge, Notenbuch, Förderung, Anwesenheit und Familien, im intelligenten Betriebssystem für Bildung.',
      title: 'Funktionen',
      intro: 'Alles arbeitet zusammen, vom ersten Unterrichtsplan bis zur Familie zu Hause.',
      learnMore: 'Mehr erfahren über {feature}',
      allFeatures: 'Alle Funktionen',
    },
    included: {
      title: 'Alles inklusive',
      intro: 'Alle Funktionen, die TeacherHubPro heute hat, in einer Liste.',
      prepAgent:
        'Vorbereitungsagent: Aus einem Satz wird eine Woche mit Unterrichtsplänen, Folien, Arbeitsblättern, einem Freitagsquiz und einer Elternmail, bereit zur Durchsicht',
      planner:
        'KI-Unterrichtsplaner mit den Standards von Common Core, Puerto Rico und Texas, den verfügbaren Listen für Washington, New Jersey und Montana oder der Liste Ihrer Schule, im einfachen oder klassischen Layout',
      courses:
        'Kurse: ganze Kurse mit Einheiten und Lektionen nach Ihren Standards, mit von der KI entworfenen Lesetexten, Bildern und Übungsfragen, geteilt über private Links',
      assistant:
        'KI-Assistent für Arbeitsblätter, Quizze, Zusammenfassungen und Aktivitäten, mit Unterstützung für Englischlernende (ESL)',
      presentations:
        'KI-Präsentationen im Vollbild zeigen, drucken, als PowerPoint herunterladen oder an Google Classroom senden',
      tests:
        'Online-Tests, die Schüler über einen privaten Link beantworten; Fragen selbst schreiben oder einen PDF-Test importieren',
      aiGrading: 'KI-Bewertung offener Antworten als Vorschläge, die die Lehrkraft bestätigt',
      gradebook: 'Gewichtetes Notenbuch und Zeugnisse als PDF mit dem Logo Ihrer Schule',
      attendance: 'Tägliche Anwesenheit mit Verspätungen, entschuldigten Fehlzeiten und Berichten',
      games:
        'Lernspiele in vielen Modi und Live-Spiele im Klassenzimmer, denen Schüler mit einer PIN beitreten',
      learning:
        'Lernpfade: von der KI entworfene Lektionen mit Lernkontrollen, über private Schülerlinks zugewiesen',
      families:
        'Elternportal: ein privater Link nur zum Lesen mit bestätigten Noten und Anwesenheit, dazu wöchentliche Updates per E-Mail',
      interventions:
        'Förderung: Gruppen nach Stufe bei jedem Standard, von der KI entworfene Förderpläne, die Sie freigeben, und Folgeprüfungen mit Ergebnissen vorher und nachher',
      commandCenter:
        'Kommandozentrale: die heutigen Stunden, was zu bewerten ist und welche Schüler Hilfe brauchen könnten',
      subPacket: 'Mappen für Vertretungslehrkräfte',
      listen: 'Anhören: Pläne und Materialien vorgelesen',
      google:
        'Google-Integration: Anmeldung mit Google, Google Classroom (Klassenlisten importieren, Aufgaben, Word-Dokumente und Präsentationen posten), Google-Forms-Quizze und Dateien in Ihrem eigenen Google Drive',
      canva:
        'Canva: Präsentationen und Arbeitsblätter im eigenen Canva-Konto als bearbeitbare Designs öffnen',
      microsoft:
        'Microsoft OneDrive: Präsentationen als PowerPoint und Arbeitsblätter als Word-Dateien im eigenen OneDrive speichern',
      teams:
        'Microsoft Teams für Schulen, die Teams im Unterricht nutzen: auf Anfrage Klassenlisten aus einer Teams-Klasse importieren und Aufgaben mit ihr teilen. Die IT-Administration Ihrer Schule genehmigt die Verbindung einmalig.',
      languages:
        'Sieben Sprachen: Englisch, Spanisch, Französisch, Portugiesisch, Deutsch, Italienisch und Chinesisch; die KI schreibt in der gewählten Sprache',
      privacy:
        'Keine Schüler- oder Elternkonten: private Links, nur als Hash gespeichert, widerrufbar und mit Ablaufdatum; entwickelt für FERPA und COPPA',
      aiDrafts:
        'Die KI schlägt vor, die Lehrkraft entscheidet: Noten, Einblicke und Elternmails bleiben Entwürfe, bis Sie sie freigeben',
      schools:
        'Für Schulen und Bezirke: Verwaltungsseiten, Rollen und Massenimport von Lehrkräften und Schülern',
      audiences: 'Für Lehrkräfte, Schulen, Nachhilfelehrer und Familien mit Homeschooling',
    },
    features: {
      'prep-agent': {
        faq1Q: 'Wie lange dauert das?',
        faq1A:
          'Der Agent arbeitet im Hintergrund und zeigt seinen Fortschritt Schritt für Schritt: zuerst den Plan, dann Folien und Arbeitsblätter, das Quiz und die E-Mail. Die Seite aktualisiert sich von selbst, sodass Sie weiterarbeiten können.',
        faq2Q: 'Können die Entwürfe Fehler enthalten?',
        faq2A:
          'Ja. KI-Entwürfe können Fehler enthalten, deshalb lesen Sie jeden Entwurf, bevor Sie ihn veröffentlichen. Standardcodes stammen aus den offiziellen Listen, und jedes Arbeitsblatt lässt sich mit einem Klick durch vertrauenswürdige Quellen belegen.',
        faq3Q: 'Was passiert nach dem Veröffentlichen?',
        faq3A:
          'Jeder Entwurf, den Sie behalten haben, wird in Ihrem Konto gespeichert, und Sie können ihn im gewohnten Editor bearbeiten wie alles, was Sie selbst erstellt haben.',
        faq4Q: 'Was, wenn der Agent vor dem Abschluss stehen bleibt?',
        faq4A:
          'Klicken Sie auf „Fortsetzen“, um dort weiterzumachen, wo er aufgehört hat, oder auf „Erneut versuchen“, um das Paket neu zu starten.',
        metaDescription:
          'Schreiben Sie einen Satz über die nächste Woche. Der Vorbereitungsagent entwirft Plan, Folien, Arbeitsblätter, ein Freitagsquiz und eine Elternmail zur Prüfung.',
        metaTitle: 'Vorbereitungsagent: eine Unterrichtswoche aus einem Satz',
        title: 'Vorbereitungsagent',
        description:
          'Aus einem Satz wird eine Woche: Plan, Folien, Arbeitsblätter, ein Freitagsquiz und eine Elternmail zur Prüfung.',
        intro:
          'Schreiben Sie einen Satz über die nächste Woche. Der Vorbereitungsagent entwirft die ganze Woche, während Sie etwas anderes tun, und nichts geht hinaus, bevor Sie es freigeben.',
        p1Title: 'Ein Satz, eine ganze Woche',
        p1Text:
          'Wählen Sie die Klasse, die Woche und die Anzahl der Stunden. Sagen Sie, worum es in der Woche geht, etwa „Einheit 3 Geschichte: der Amerikanische Bürgerkrieg“, und wählen Sie Fach, Klassenstufe und Sprache der Entwürfe.',
        p2Title: 'Alles, was die Woche braucht',
        p2Text:
          'Ein Wochenplan, Folien und ein Arbeitsblatt für jede Stunde, ein Freitagsquiz in der Notenbuchkategorie Ihrer Wahl und eine E-Mail an die Familien. Lassen Sie weg, was Sie nicht brauchen.',
        p3Title: 'Sie geben frei, bevor etwas hinausgeht',
        p3Text:
          'Haken Sie an, was Sie behalten möchten, lesen Sie jeden Entwurf und bearbeiten Sie die E-Mail an die Familien. Nichts wird veröffentlicht oder verschickt, bevor Sie es freigeben.',
        p4Title: 'Familien in ihrer eigenen Sprache',
        p4Text:
          'Die KI kann die E-Mail in die Sprache jeder Familie übersetzen. Sie prüfen jede Übersetzung vor dem Versand; Familien ohne Übersetzung erhalten Ihre E-Mail so, wie Sie sie geschrieben haben.',
      },
      games: {
        faq1Q: 'Brauchen Schülerinnen und Schüler ein Konto?',
        faq1A:
          'Nein. Bei einem Live-Spiel treten sie mit einer PIN bei und wählen ihren Namen aus Ihrer Klassenliste. Um im eigenen Tempo zu üben, spielen sie über ihren privaten Schülerlink.',
        faq2Q: 'Können Spiele als Noten zählen?',
        faq2A:
          'Ja, wenn Sie das möchten. Runden, die Schülerinnen und Schüler über ihren Link spielen, können mit dem besten, dem ersten oder dem durchschnittlichen Ergebnis zählen, und diese Noten warten auf Ihre Bestätigung. Live-Spiele dienen zum Üben und werden nie zu Noten.',
        faq3Q: 'Können Schülerinnen und Schüler auf dem Handy spielen?',
        faq3A:
          'Ja. Die Spiele laufen im Browser auf Handys, Tablets und Computern, ohne dass etwas installiert werden muss.',
        faq4Q: 'In welchen Sprachen können Spiele sein?',
        faq4A:
          'Die KI entwirft Spielinhalte in der Sprache Ihrer Wahl: Englisch, Spanisch, Französisch, Portugiesisch, Deutsch, Italienisch oder Chinesisch.',
        metaDescription:
          'Elf Spielmodi mit einer Erklärung zu jeder Antwort, Auswertung nach Standards und Live-Klassenspiele, denen Schüler mit einer PIN beitreten.',
        metaTitle: 'Lernspiele und Live-Spiele für den Unterricht',
        title: 'Spiele und Live-Spiele',
        description:
          'Lernspiele in vielen Modi und Live-Klassenspiele, denen Schülerinnen und Schüler mit einer PIN beitreten.',
        intro:
          'Machen Sie aus jedem Thema in wenigen Minuten ein Spiel, und spielen Sie es gemeinsam auf dem großen Bildschirm oder lassen Sie die Klasse selbstständig üben.',
        p1Title: 'Elf Spielmodi',
        p1Text:
          'Quiz, Gegen die Zeit, Wahr oder falsch, Lückentext, Karteikarten, Zuordnen, Memory, Wortsuche, Kreuzworträtsel, Reihenfolge sowie In Gruppen sortieren. Schreiben Sie die Fragen selbst oder lassen Sie die KI sie entwerfen.',
        p2Title: 'Ein „Warum“ zu jeder Antwort',
        p2Text:
          'Nach einer Runde sehen Schülerinnen und Schüler, was sie falsch hatten, mit der richtigen Antwort und einer kurzen Erklärung. Die KI kann die Erklärungen entwerfen; Sie lesen und bearbeiten sie.',
        p3Title: 'Live-Spiele auf dem großen Bildschirm',
        p3Text:
          'Schülerinnen und Schüler treten mit einer 6-stelligen PIN bei und tippen auf ihren Namen in Ihrer Klassenliste. Sie antworten auf dem eigenen Gerät, mit Punkten für Tempo und Serien, und der große Bildschirm zeigt, wie die Klasse geantwortet hat.',
        p4Title: 'Abdeckung der Standards',
        p4Text:
          'Versehen Sie Fragen mit Standards und sehen Sie, wie die Klasse bei jedem abgeschnitten hat. Mit einem Klick greifen Sie noch einmal auf, was mehr Übung braucht.',
      },
      'learning-paths': {
        faq1Q: 'Fließen die Ergebnisse der Lernkontrollen ins Notenbuch ein?',
        faq1A:
          'Nein. Lernpfade dienen nur zum Üben, deshalb gelangen Ergebnisse der Lernkontrollen nie ins Notenbuch.',
        faq2Q: 'Kann ich einen Lernpfad drucken?',
        faq2A: 'Ja. Drucken Sie jeden Lernpfad, auf Wunsch mit Lösungsschlüssel.',
        faq3Q: 'Was wird an die KI gesendet?',
        faq3A:
          'Nur, was die Aufgabe braucht. Eingaben und Arbeiten der Lernenden werden nie protokolliert, und die Einschätzung zu einem Kind wird nur anhand von Zahlen entworfen.',
        faq4Q: 'Was passiert mit einem älteren Lernpfad?',
        faq4A:
          'Wenn Sie in einem Fach einen neuen Lernpfad zuweisen, wird der vorherige Lernpfad des Kindes in diesem Fach archiviert, sodass es immer den aktuellen sieht.',
        metaDescription:
          'Kurze, von der KI entworfene Lektionen mit Lernkontrollen auf dem Niveau jedes Kindes, von der Lehrkraft geprüft und über einen privaten Link zugewiesen.',
        metaTitle: 'Persönliche Lernpfade für alle Schülerinnen und Schüler',
        title: 'Lernpfade',
        description:
          'Von der KI entworfene Lektionen mit Lernkontrollen, über private Links an Schülerinnen und Schüler zugewiesen.',
        intro:
          'Geben Sie jedem Kind eine kurze Reihe von Lektionen auf seinem Niveau, und erkennen Sie, wer Hilfe brauchen könnte, bevor es sich in den Noten zeigt.',
        p1Title: 'Für jedes Kind entworfen',
        p1Text:
          'Wählen Sie ein Kind oder die ganze Klasse, dazu Fach, Klassenstufe und Anzahl der Lektionen. Die KI entwirft für jedes Kind einen Lernpfad auf seinem Niveau; lassen Sie das Thema leer, um dort anzuknüpfen, wo jedes Kind gerade steht.',
        p2Title: 'Sie prüfen, bevor die Lernenden ihn sehen',
        p2Text:
          'Bearbeiten Sie den Lesetext, das Lernziel und jede Kontrollfrage, und weisen Sie den Lernpfad dann zu. Er erscheint erst nach der Zuweisung auf dem privaten Link des Kindes.',
        p3Title: 'Passt sich beim Lernen an',
        p3Text:
          'Die Lernenden lesen jede Lektion, beantworten eine kurze Lernkontrolle und sehen ihr Ergebnis. Der nächste Lernpfad passt sich an ihre Ergebnisse an, über fünf Niveaustufen in jedem Fach.',
        p4Title: 'Einblicke zu jedem Kind',
        p4Text:
          'Die Seite jedes Kindes bündelt Noten, Anwesenheit und Notizen, und eine KI-Zusammenfassung schlägt nächste Schritte vor, die Sie in Betracht ziehen können.',
      },
      'command-center': {
        faq1Q: 'Muss ich etwas einrichten?',
        faq1A:
          'Nein. Die Kommandozentrale füllt sich mit Ihren Klassen, Stundenplänen, Anwesenheiten, Aufgaben und Unterrichtsplänen, während Sie TeacherHubPro nutzen.',
        faq2Q: 'Wer sieht die Liste der Schülerinnen und Schüler, die Hilfe brauchen könnten?',
        faq2A:
          'Sie erscheint nur in der App für Lehrkräfte. Schülerinnen, Schüler und Familien sehen sie nie.',
        faq3Q: 'Was ist Schüler 360?',
        faq3A:
          'Eine Seite pro Kind mit Durchschnitt, Anwesenheit, fehlenden Arbeiten, einer Zeitleiste und Ihren privaten Notizen.',
        faq4Q: 'Funktioniert sie auf dem Handy?',
        faq4A: 'Ja. TeacherHubPro läuft im Browser auf Handys, Tablets und Computern.',
        metaDescription:
          'Die heutigen Klassen, Anwesenheit, zu bewertende Arbeiten, Lernende, die Hilfe brauchen könnten, und die Stunden der Woche auf einem Dashboard.',
        metaTitle: 'Kommandozentrale: Ihr Unterrichtstag auf einen Blick',
        title: 'Kommandozentrale',
        description:
          'Die heutigen Klassen, was zu bewerten ist, Schülerinnen und Schüler, die Hilfe brauchen könnten, und Vorschläge.',
        intro:
          'Die heutigen Klassen, Anwesenheit, Arbeiten zum Bewerten, Kinder, die Hilfe brauchen könnten, und Ihre nächsten Stunden, zusammen auf einem Bildschirm.',
        p1Title: 'Die heutigen Klassen',
        p1Text:
          'Jede Klasse, die heute Unterricht hat, mit Stunde, Anzahl der Schülerinnen und Schüler und dem Stand der Anwesenheit, dazu eine Schaltfläche, um sie zu erfassen.',
        p2Title: 'Was zu bewerten ist',
        p2Text:
          'Abgegebene Arbeiten, die auf Sie warten, Aufgaben ohne Note und Überfälliges, jeweils nur einen Klick entfernt.',
        p3Title: 'Lernende, die Hilfe brauchen könnten',
        p3Text:
          'Eine Liste aus schwachen und ungenügenden Noten, fehlenden Arbeiten, Fehlzeiten und Verspätungen, damit Sie früh reagieren können. Sie ist ein Hinweis für Sie, nie eine Einstufung, die Schülerinnen, Schüler oder Familien sehen.',
        p4Title: 'Vorschläge und was als Nächstes ansteht',
        p4Text:
          'Vorschläge, markiert als dringend, bald oder bei Gelegenheit, Ihre Stunden der nächsten 7 Tage und ein Hinweis, wenn eine Wochenvorbereitung zur Prüfung bereitsteht.',
      },
      'online-tests': {
        faq1Q: 'Sehen Schülerinnen und Schüler die von der KI vorgeschlagene Note?',
        faq1A:
          'Nein. Ein Vorschlag bleibt ein Entwurf, bis Sie ihn bestätigen oder ändern. Nur bestätigte Noten gelangen ins Notenbuch, in Zeugnisse und zu den Familien.',
        faq2Q: 'Wird mein hochgeladenes PDF aufbewahrt?',
        faq2A: 'Nein. Das PDF wird gelöscht, sobald seine Fragen ausgelesen sind.',
        faq3Q: 'Was, wenn jemand seinen Schülerlink weitergibt?',
        faq3A:
          'Schalten Sie den Link ab oder ersetzen Sie ihn durch einen neuen. Der alte Link funktioniert sofort nicht mehr.',
        faq4Q: 'Werden Arbeiten der Lernenden an die KI gesendet?',
        faq4A:
          'Nur, was die Bewertung braucht. Namen werden nicht gesendet, wenn sie nicht nötig sind, und Eingaben sowie Arbeiten der Lernenden werden nicht protokolliert.',
        metaDescription:
          'Machen Sie aus einem PDF-Test eine Online-Aufgabe, teilen Sie sie über private Schülerlinks und bestätigen Sie die von der KI vorgeschlagenen Noten.',
        metaTitle: 'Online-Tests mit Bewertungsvorschlägen der KI',
        title: 'Online-Tests und KI-Bewertung',
        description:
          'Erstellen Sie Fragen oder importieren Sie einen PDF-Test; Schülerinnen und Schüler antworten über einen Link; Sie bestätigen die von der KI vorgeschlagenen Noten.',
        intro:
          'Machen Sie aus Ihrem vorhandenen Test eine Online-Aufgabe, und nutzen Sie Ihre Korrekturzeit für die Antworten, die Sie wirklich brauchen.',
        p1Title: 'Vom PDF zum Online-Test',
        p1Text:
          'Laden Sie ein Arbeitsblatt oder einen Test als PDF hoch. Die KI überträgt die Fragen in einen Editor, in dem Sie jede einzelne vor dem Speichern prüfen. Oder schreiben Sie die Fragen selbst.',
        p2Title: 'Private Schülerlinks',
        p2Text:
          'Jedes Kind erhält einen privaten Link, ohne Konten oder Passwörter. Jede Antwort ist dem richtigen Kind in Ihrer Klassenliste zugeordnet, und Sie können einen Link jederzeit ersetzen oder abschalten.',
        p3Title: 'Auf jedem Gerät, auch vorgelesen',
        p3Text:
          'Die Lernenden antworten auf Handy, Tablet oder Computer und geben ab. Fragen können vorgelesen werden, für Schülerinnen und Schüler, die besser durch Zuhören lernen.',
        p4Title: 'Die KI schlägt vor, Sie entscheiden',
        p4Text:
          'Auswahlfragen werden automatisch bewertet. Bei schriftlichen Antworten schlägt die KI Punkte und Feedback vor, und nichts zählt, bevor Sie es bestätigen oder ändern.',
      },
      interventions: {
        faq1Q: 'Woher weiß es, wer Hilfe braucht?',
        faq1A:
          'Durch feste Regeln, nicht durch KI. Ordnen Sie Ihren Fragen Standards zu und bestätigen Sie die Noten. Die neuesten Aufgaben zu einem Standard bestimmen jede Stufe: ab 80 % beherrscht, 70 bis 79 % üben, unter 70 % neu erklären.',
        faq2Q: 'Sieht die KI die Namen meiner Schüler?',
        faq2A:
          'Nein. Für einen Förderplan sieht sie den Standard, die Größe der Gruppe, die Spanne der Ergebnisse, die am häufigsten falsch beantworteten Fragen und die Bereiche, in denen jemand Hilfen hat, nie Namen.',
        faq3Q: 'Was, wenn es zu wenig Informationen über ein Kind gibt?',
        faq3A:
          'Das Kind wird unter „Noch nicht genug Nachweise“ geführt, bis Sie weitere Noten zu diesem Standard bestätigen. TeacherHubPro rät nie eine Stufe.',
        faq4Q: 'Stellt TeacherHubPro Diagnosen?',
        faq4A:
          'Nein. Sie wählen, was einem Kind hilft, und notieren, was Sie beobachten. Es gibt nie eine Diagnose oder ein Etikett, und jede Entscheidung liegt bei Ihnen.',
        metaDescription:
          'Sehen Sie bei jedem Standard, wer Hilfe braucht, geben Sie einen KI-Förderplan frei und vergleichen Sie die Ergebnisse vorher und nachher.',
        metaTitle: 'Förderpläne und Fördermaßnahmen für die Klasse',
        title: 'Förderung und Fördermaßnahmen',
        description:
          'Gruppen nach Stufe, Förderpläne, die Sie freigeben, und eine Prüfung, ob sie gewirkt haben.',
        intro:
          'Sehen Sie, welche Kinder Hilfe brauchen, handeln Sie mit einem Plan, den Sie freigeben, und prüfen Sie, ob er gewirkt hat.',
        p1Title: 'Sehen, wer was braucht',
        p1Text:
          'Bestätigte Noten teilen die Klasse bei jedem Standard ein: gezielte Förderung, Festigung oder Vertiefung, mit den Belegen für jede Stufe.',
        p2Title: 'Ein Plan, der sofort nutzbar ist',
        p2Text:
          'Die KI entwirft ein Ziel, eine Strategie und Aktivitäten mit Zeitangaben für die Gruppe. Sie bearbeiten und geben ihn frei und erstellen dann Arbeitsblatt, Quiz oder Spiel.',
        p3Title: 'Hilfen statt Etiketten',
        p3Text:
          'Schalten Sie Werkzeuge ein, die ein Kind braucht, etwa gut lesbare Schrift, eine Frage nach der anderen und Vorlesen, oder geben Sie eine angepasste Version einer Aufgabe oder eines Spiels.',
        p4Title: 'Prüfen, ob es gewirkt hat',
        p4Text:
          'Wählen Sie eine Folgeprüfung, vergleichen Sie das Ergebnis jedes Kindes vor und nach dem Plan und halten Sie fest, wie es gelaufen ist.',
      },
      'family-portal': {
        faq1Q: 'Brauchen Familien ein Konto?',
        faq1A:
          'Nein. Jede Familie erhält einen privaten Link, den Sie jederzeit ersetzen oder abschalten können.',
        faq2Q: 'In welchen Sprachen ist das Portal verfügbar?',
        faq2A:
          'Englisch, Spanisch, Französisch, Portugiesisch, Deutsch, Italienisch und Chinesisch. Ankündigungen und Wochennotizen können außerdem jeder Familie in ihrer Sprache per E-Mail geschickt werden.',
        faq3Q: 'Können Familien die von der KI vorgeschlagenen Noten sehen?',
        faq3A: 'Nein. Familien sehen nur Noten, die Sie bestätigt haben.',
        faq4Q: 'Kann ich ausdrucken, wer ein Kind abholen darf?',
        faq4A:
          'Ja. Hinterlegen Sie für jedes Kind die Eltern und Notfallkontakte, und drucken Sie die Abholliste. Familien prüfen ihre Angaben im Portal, mit teilweise verdeckten Telefonnummern.',
        metaDescription:
          'Familien sehen bestätigte Noten, Anwesenheit, Schulnachrichten, Formulare und Nachrichten über einen privaten Link, ganz ohne Konto.',
        metaTitle: 'Elternportal: Noten, Anwesenheit und Schulnachrichten',
        title: 'Familienportal',
        description:
          'Jede Familie erhält einen privaten Link mit Lesezugriff auf bestätigte Noten und die Anwesenheit.',
        intro:
          'Machen Sie Familien zum Teil des Lernens: bestätigte Noten, Neues aus der Schule, Nachrichten und Ideen für zu Hause, in ihrer Sprache und ohne Konten.',
        p1Title: 'Noten und Anwesenheit',
        p1Text:
          'Jede Familie sieht die bestätigten Noten und die Anwesenheit ihres Kindes. Von der KI vorgeschlagene Noten erscheinen erst, wenn Sie sie bestätigen.',
        p2Title: 'Schulnachrichten an einem Ort',
        p2Text:
          'Ankündigungen, der Schulkalender für die nächsten 90 Tage, der Speiseplan mit Allergiehinweisen sowie Formulare und Einverständniserklärungen, alles im Portal.',
        p3Title: 'Unterschriften und Einverständnis',
        p3Text:
          'Familien unterschreiben Formulare, Einverständniserklärungen und Zeugnisse auf dem Handy, indem sie ihren Namen eintippen. Sie sehen, wer geantwortet hat, erinnern die übrigen und laden den Nachweis herunter.',
        p4Title: 'Nachrichten an die Lehrkraft',
        p4Text:
          'Familien schreiben der Lehrkraft ihres Kindes aus dem Portal, und die Lehrkraft antwortet in der App. E-Mails melden nur, dass eine Nachricht wartet, nie ihren Inhalt.',
      },
      courses: {
        faq1Q: 'Kann ich meine eigenen Standards verwenden?',
        faq1A:
          'Ja. Wählen Sie die Standardliste für den Kurs, auch die Ihrer eigenen Schule. Die KI verwendet nur echte Codes aus dieser Liste.',
        faq2Q: 'Zählen die Übungsfragen als Note?',
        faq2A:
          'Nein. Sie dienen nur zum Üben, und die richtigen Antworten erscheinen nach dem Ende der Lektion.',
        faq3Q: 'Wie viele Bilder kann die KI erstellen?',
        faq3A:
          'Bis zu 30 Illustrationen pro Lehrkraft im Monat. Für Diagramme und eigene Bilder gibt es kein Monatslimit.',
        faq4Q: 'Kann ich einen Kurs im nächsten Jahr wieder verwenden?',
        faq4A:
          'Ja. Kopieren Sie den Kurs für eine andere Klasse oder ein anderes Jahr und ändern Sie, was Sie möchten.',
        metaDescription:
          'Aus einem Titel wird ein ganzer Kurs: Die KI entwirft Einheiten, Lektionen, Bilder und Übungsfragen nach Ihren Standards, und Sie prüfen alles.',
        metaTitle: 'KI-Kurse erstellen für Lehrkräfte',
        title: 'Kurse',
        description: 'Ganze Kurse mit Bildern und Übungsfragen, geteilt über einen privaten Link.',
        intro:
          'Erstellen Sie aus einem einzigen Titel einen ganzen Kurs. Die KI schlägt Einheiten und Lektionen vor, und Sie entscheiden, was Ihre Klasse sieht.',
        p1Title: 'Ein ganzer Kurs aus einem Titel',
        p1Text:
          'Geben Sie einen Titel ein und wählen Sie Fach und Klassenstufe. Die KI schlägt Einheiten und Lektionen mit Standards aus Ihrer Liste vor, oder Sie schreiben eigene.',
        p2Title: 'Lektionen mit Bildern und Übungen',
        p2Text:
          'Die KI schreibt den Lesetext, eine Illustration und Übungsfragen. Sie können auch ein Diagramm zeichnen, ein eigenes Bild hochladen und Ihre Präsentationen, Aufgaben und Spiele hinzufügen.',
        p3Title: 'Sie prüfen zuerst',
        p3Text:
          'Eine von der KI geschriebene Lektion bleibt verborgen, bis Sie sie freigeben. Fügen Sie mit einem Klick verlässliche Quellen hinzu, oder Ihre eigenen.',
        p4Title: 'Sehen, wer fertig ist',
        p4Text:
          'Die Klasse öffnet den Kurs über einen privaten Link und geht Lektion für Lektion vor. Sie sehen, wer jede beendet hat und wer Hilfe brauchen könnte.',
      },
      'lesson-planning': {
        faq1Q: 'Welche Standards kann ich verwenden?',
        faq1A:
          'Common Core, Puerto Rico und Texas. Dazu Englisch, Mathematik und Sozialkunde für Washington, Englisch und Mathematik für New Jersey sowie Sozialkunde und Informatik für Montana. In jedem anderen Staat nutzen Sie Common Core oder fügen die Liste Ihrer Schule hinzu. Die Codes stammen aus den offiziellen Listen, und die KI erfindet nie einen.',
        faq2Q: 'Kann ich meine Pläne drucken?',
        faq2A:
          'Ja. Wählen Sie ein einfaches oder klassisches Planlayout und drucken Sie es oder speichern Sie es als PDF. Sie können auch eigene Vorlagen speichern und eine Woche kopieren.',
        faq3Q: 'Was, wenn mir der Entwurf der KI nicht gefällt?',
        faq3A:
          'Ändern Sie beliebige Teile, lassen Sie einen neuen Entwurf erstellen oder schreiben Sie den Plan selbst. Nichts wird gespeichert, bevor Sie es speichern.',
        faq4Q: 'Kann es eine ganze Woche für mich planen?',
        faq4A:
          'Ja. Der Vorbereitungsagent macht aus einem Satz über die nächste Woche Pläne, Folien, Arbeitsblätter, ein Freitagsquiz und eine E-Mail an die Familien, alles als Entwürfe zur Prüfung.',
        metaDescription:
          'Wochenpläne nach Common Core oder den Standards von Puerto Rico, Texas, Washington, New Jersey oder Montana, von der KI entworfen und von Ihnen bearbeitet.',
        metaTitle: 'Unterrichtsplanung mit KI und Standards',
        title: 'Unterrichtsplanung',
        description:
          'Wochenpläne nach Common Core oder den Standards von Puerto Rico, Texas, Washington, New Jersey oder Montana, von der KI entworfen und von Ihnen bearbeitet.',
        intro:
          'Planen Sie eine Woche in Minuten, folgen Sie Ihren Standards und sehen Sie das ganze Jahr auf einer Karte: geplant, unterrichtet, geprüft und gelernt.',
        p1Title: 'Wochenpläne und Pläne für Conversational English',
        p1Text:
          'Lernziele, Kompetenzen, Standards und Aktivitäten Tag für Tag, im Format, das Lehrkräfte bereits verwenden.',
        p2Title: 'Die KI entwirft, Sie entscheiden',
        p2Text:
          'Fordern Sie einen Entwurf für Ihr Fach, Ihre Klassenstufe und Ihr Thema an; nichts wird gespeichert, bis Sie es bearbeiten und speichern.',
        p3Title: 'Echte Standardcodes',
        p3Text:
          'Die Codes stammen aus der offiziellen Liste, die Sie wählen, oder aus der Liste Ihrer Schule. Sie werden geprüft, nie erfunden.',
        p4Title: 'Vorlagen, Ordner und Drucken',
        p4Text:
          'Speichern Sie Vorlagen, ordnen Sie Pläne in Ordnern, duplizieren Sie eine Woche, sehen Sie einen Kalender und drucken Sie oder speichern Sie als PDF.',
      },
      gradebook: {
        faq1Q: 'Kann ich die Notenkategorien meiner Schule verwenden?',
        faq1A:
          'Ja. Legen Sie für jede Klasse eigene Kategorien und Gewichtungen fest oder starten Sie mit den Standardkategorien. Die Durchschnitte folgen diesen Gewichtungen.',
        faq2Q: 'Was sehen die Familien?',
        faq2A:
          'Nur Noten, die Sie bestätigt haben. Von der KI vorgeschlagene Noten bleiben Entwürfe, bis Sie sie freigeben, und erscheinen daher nie in Zeugnissen oder Familienlinks.',
        faq3Q: 'Was steht in einem Zeugnis?',
        faq3A:
          'Die Noten jedes Kindes für das Halbjahr, mit dem Logo Ihrer Schule und Ihren Kommentaren, als PDF zum Drucken oder Teilen.',
        faq4Q: 'Funktioniert es mit Online-Tests?',
        faq4A:
          'Ja. Geschlossene Fragen werden automatisch bewertet, die KI schlägt Punkte für offene Antworten vor, und die von Ihnen bestätigten Punkte landen im Notenbuch.',
        metaDescription:
          'Ein Notenbuch mit gewichteten Kategorien und Aufgaben, das die von der Lehrkraft bestätigten Noten in Zeugnisse als PDF umwandelt.',
        metaTitle: 'Notenbuch und Zeugnisse für Lehrkräfte',
        title: 'Notenbuch und Zeugnisse',
        description: 'Gewichtete Kategorien, Aufgaben, Noten und Zeugnisse als PDF.',
        intro:
          'Noten, die so zusammengerechnet werden, wie Ihre Schule sie zählt, und die zeigen, wie jedes Kind bei jedem geprüften Standard vorankommt.',
        p1Title: 'Gewichtete Kategorien',
        p1Text:
          'Legen Sie Kategorien und Gewichtungen pro Klasse fest, oder beginnen Sie mit den Standardkategorien.',
        p2Title: 'Echte Punkte, echte Durchschnitte',
        p2Text:
          'Jede Aufgabe behält ihre eigene Höchstpunktzahl, und die Durchschnitte verwenden die Gewichtungen der Kategorien.',
        p3Title: 'Zeugnisse',
        p3Text:
          'Zeugnisse als PDF pro Semester, mit dem Logo Ihrer Schule und Kommentaren der Lehrkraft.',
        p4Title: 'Nur bestätigte Noten',
        p4Text:
          'Von der KI vorgeschlagene Noten bleiben Entwürfe; Zeugnisse und Familien sehen nur Noten, die Sie bestätigt haben.',
      },
      attendance: {
        faq1Q: 'Wie lange dauert die Anwesenheitskontrolle?',
        faq1A:
          'Ein paar Sekunden. Alle sind zunächst anwesend, Sie markieren also nur, wer fehlt, zu spät ist oder entschuldigt ist, bei Bedarf mit Minuten und einer Notiz.',
        faq2Q: 'Kann ich nach dem Absenden einen Fehler korrigieren?',
        faq2A:
          'Ja. Ein abgesendeter Tag ist gesperrt, damit er nicht versehentlich geändert wird. Öffnen Sie ihn wieder, korrigieren Sie ihn und senden Sie ihn erneut ab.',
        faq3Q: 'Zählt eine Verspätung als Fehlen?',
        faq3A:
          'Nein. Eine Verspätung zählt in der Anwesenheitsquote als anwesend, und der Bericht jedes Kindes zeigt Verspätungen und Fehlzeiten getrennt.',
        faq4Q: 'Können Familien die Anwesenheit sehen?',
        faq4A:
          'Ja. Der private Link zum Familienportal zeigt die Anwesenheit des Kindes zusammen mit den Noten, die Sie bestätigt haben.',
        metaDescription:
          'Tägliche Anwesenheit mit anwesend, abwesend, verspätet und entschuldigt, sowie Berichte.',
        metaTitle: 'Tägliche Anwesenheit einfach erfassen',
        title: 'Anwesenheit',
        description:
          'Tägliche Anwesenheit mit anwesend, abwesend, verspätet und entschuldigt, sowie Berichte.',
        intro: 'Erfassen Sie die Anwesenheit in Sekunden und erkennen Sie Muster im Zeitverlauf.',
        p1Title: 'Schnelle Tagesliste',
        p1Text:
          'Alle beginnen als anwesend; markieren Sie den Rest, mit Minuten der Verspätung und Notizen.',
        p2Title: 'Abschicken und wieder öffnen',
        p2Text: 'Ein abgeschickter Tag ist gesperrt, bis Sie ihn wieder öffnen.',
        p3Title: 'Berichte',
        p3Text:
          'Die Zählungen und die Anwesenheitsquote jedes Schülers bzw. jeder Schülerin über die von Ihnen gewählten Tage.',
        p4Title: 'Speist die Kommandozentrale',
        p4Text:
          'Fehltage und Verspätungen zählen für die Liste gefährdeter Schülerinnen und Schüler auf Ihrem Dashboard.',
      },
      'ai-tools': {
        faq1Q: 'Was kann die KI erstellen?',
        faq1A:
          'Arbeitsblätter, Quizze, Themenzusammenfassungen, Aktivitäten, Unterrichtspläne, Folien, Spielinhalte und Lektionen für Lernpfade, in der Sprache Ihrer Wahl.',
        faq2Q: 'Bewertet die KI meine Schülerinnen und Schüler?',
        faq2A:
          'Nein. Sie schlägt Punkte und Rückmeldungen für offene Antworten vor. Sie bestätigen oder ändern jeden Vorschlag, und nur bestätigte Noten zählen.',
        faq3Q: 'Werden Daten von Lernenden an die KI gesendet?',
        faq3A:
          'Nur, was die Aufgabe braucht. Namen werden nicht gesendet, wenn sie nicht nötig sind, und Eingaben sowie Arbeiten der Lernenden werden nicht protokolliert.',
        faq4Q: 'Kann es meinen Papiertest in einen Online-Test verwandeln?',
        faq4A:
          'Ja. Laden Sie den Test als PDF hoch. Die KI teilt ihn in Fragen auf, die Sie prüfen, bevor die Lernenden sie sehen, und das PDF wird nach dem Lesen gelöscht.',
        metaDescription:
          'Arbeitsblätter, Quizze, Zusammenfassungen, Aktivitäten, Folien, Spiele und Bewertungsvorschläge.',
        metaTitle: 'KI-Werkzeuge für Arbeitsblätter, Quizze und Folien',
        title: 'KI-Werkzeuge',
        description:
          'Arbeitsblätter, Quizze, Zusammenfassungen, Aktivitäten, Folien, Spiele und Bewertungsvorschläge.',
        intro:
          'KI, die von Ihrem Thema, Ihrer Klassenstufe und Ihren Standards ausgeht und jede Entscheidung Ihnen überlässt.',
        p1Title: 'KI-Assistent',
        p1Text:
          'Arbeitsblätter, Quizze, Themenzusammenfassungen, Aktivitäten und Unterrichtspläne in der Sprache Ihrer Wahl. Belegen Sie jedes Arbeitsblatt mit einem Klick durch vertrauenswürdige Quellen.',
        p2Title: 'Vom PDF zum Online-Test',
        p2Text:
          'Laden Sie einen Test als PDF hoch; die KI teilt ihn in Fragen auf, die Sie prüfen, bevor Schülerinnen und Schüler sie sehen.',
        p3Title: 'Bewertungsvorschläge',
        p3Text:
          'Die KI schlägt Punktzahlen und Feedback für offene Antworten vor; Sie bestätigen oder ändern jeden Vorschlag.',
        p4Title: 'Anhören',
        p4Text:
          'Lassen Sie Texte vorlesen, für Schülerinnen und Schüler, die besser durch Zuhören lernen.',
      },
      presentations: {
        faq1Q: 'Kann ich die Folien der KI bearbeiten?',
        faq1A:
          'Ja. Ändern Sie jeden Text, wählen Sie Layouts für Titel, Inhalt, zwei Spalten oder Zitat, und fügen Sie Designs, Emojis und Übergänge hinzu.',
        faq2Q: 'Kann ich sie in Google Slides, Canva oder PowerPoint nutzen?',
        faq2A:
          'Senden Sie eine Präsentation als Google Slides an einen Google-Classroom-Kurs, öffnen Sie sie in Ihrem eigenen Canva-Konto als bearbeitbares Design oder speichern Sie sie als PowerPoint in OneDrive.',
        faq3Q: 'Kann ich aus TeacherHubPro heraus präsentieren?',
        faq3A:
          'Ja. Präsentieren Sie im Vollbild im Browser, präsentieren Sie live, während Schülerinnen und Schüler auf ihren eigenen Geräten antworten, oder drucken Sie eine Folie pro Seite.',
        faq4Q: 'In welchen Sprachen können die Folien sein?',
        faq4A:
          'Die KI schreibt die Folien in der Sprache Ihrer Wahl: Englisch, Spanisch, Französisch, Portugiesisch, Deutsch, Italienisch oder Chinesisch.',
        metaDescription:
          'Von der KI entworfene Folien, bearbeitet, präsentiert, gedruckt oder an Google Classroom gesendet.',
        metaTitle: 'KI-Präsentationen und Folien für den Unterricht',
        title: 'Präsentationen',
        description:
          'Von der KI entworfene Folien, bearbeitet, präsentiert, gedruckt oder an Google Classroom gesendet.',
        intro: 'Erstellen Sie in wenigen Minuten einen Foliensatz für die Stunde von morgen.',
        p1Title: 'Von der KI entworfen oder leer begonnen',
        p1Text:
          'Geben Sie Thema, Fach und Klassenstufe an, oder beginnen Sie mit einem leeren Foliensatz.',
        p2Title: 'Layouts und Designs',
        p2Text: 'Layouts für Titel, Inhalt, zwei Spalten und Zitat, Emojis, Designs und Übergänge.',
        p3Title: 'Live präsentieren, die Klasse antwortet',
        p3Text:
          'Präsentieren Sie im Vollbild, während Schülerinnen und Schüler mit einer PIN beitreten und auf ihren eigenen Geräten Umfragen, Wortwolken, Schnellchecks und Zeichnungen beantworten. Danach kann die KI eine Zusammenfassung dessen entwerfen, was die Klasse nicht verstanden hat.',
        p4Title: 'Google Slides in Classroom',
        p4Text:
          'Senden Sie eine Präsentation als Google-Slides-Foliensatz, den Schülerinnen und Schüler ansehen können, an einen Google-Classroom-Kurs.',
      },
      workflow: {
        faq1Q: 'Wie füge ich meine Lernenden hinzu?',
        faq1A:
          'Importieren Sie eine Klassenliste aus einer CSV-Datei oder aus Google Classroom und legen Sie dann den Stundenplan jeder Klasse fest.',
        faq2Q: 'Was ist die Kommandozentrale?',
        faq2A:
          'Ihr tägliches Dashboard: die heutigen Stunden, was noch zu bewerten ist, Lernende, die Hilfe brauchen könnten, und die nächsten Stunden.',
        faq3Q: 'Was ist Schüler 360?',
        faq3A:
          'Eine Seite pro Kind mit Durchschnitt, Anwesenheit, fehlenden Arbeiten, einer Zeitleiste und Ihren privaten Notizen.',
        faq4Q: 'Was macht der Vorbereitungsagent?',
        faq4A:
          'Sie schreiben einen Satz über die nächste Woche. Er entwirft Pläne, Folien, Arbeitsblätter, ein Freitagsquiz und eine E-Mail an die Familien, und nichts wird veröffentlicht, bevor Sie es geprüft haben. Jedes Arbeitsblatt lässt sich mit einem Klick durch vertrauenswürdige Quellen belegen.',
        metaDescription:
          'Klassen, Klassenlisten, ein tägliches Dashboard, Schüler 360 und der Vorbereitungsagent.',
        metaTitle: 'Lehrkraftfreundlicher Arbeitsablauf',
        title: 'Lehrkraftfreundlicher Arbeitsablauf',
        description:
          'Klassen, Klassenlisten, ein tägliches Dashboard, Schüler 360 und der Vorbereitungsagent.',
        intro: 'Weniger Klicken, mehr Unterrichten.',
        p1Title: 'Klassen und Klassenlisten',
        p1Text:
          'Klassen mit Stundenplänen, und Klassenlisten aus einer CSV-Datei oder Google Classroom.',
        p2Title: 'Kommandozentrale',
        p2Text:
          'Die heutigen Klassen, was noch zu bewerten ist, Schülerinnen und Schüler, die Hilfe brauchen könnten, und anstehende Stunden.',
        p3Title: 'Schüler 360',
        p3Text:
          'Der Durchschnitt eines Schülers bzw. einer Schülerin, die Anwesenheit, fehlende Arbeiten, eine Zeitleiste und Ihre privaten Notizen.',
        p4Title: 'Vorbereitungsagent',
        p4Text:
          'Schreiben Sie einen Satz über die nächste Woche und prüfen Sie eine ganze Woche an Entwürfen, bevor Sie veröffentlichen.',
      },
    },
    ai: {
      metaTitle: 'KI-Funktionen für Lehrkräfte | TeacherHubPro',
      metaDescription:
        'Was die KI von TeacherHubPro entwirft, was sie erhält und warum immer die Lehrkraft entscheidet.',
      title: 'Die KI entwirft, Lehrkräfte entscheiden',
      intro:
        'Jede KI-Funktion in TeacherHubPro erstellt einen Entwurf. Sie prüfen, bearbeiten und geben frei, bevor irgendetwas Schülerinnen und Schüler oder Familien erreicht.',
      listTitle: 'Was die KI entwerfen kann',
      planner: 'Wöchentliche Unterrichtspläne mit Codes aus den Standards Ihrer Wahl',
      assistant: 'Arbeitsblätter, Quizze, Zusammenfassungen und Aktivitäten',
      slides: 'Präsentationsfolien',
      extractor: 'Fragen für Online-Tests aus einem PDF',
      grader: 'Vorgeschlagene Punktzahlen und Feedback für offene Antworten',
      games: 'Spielinhalte für jeden Spielmodus',
      paths: 'Lektionen für Lernpfade mit Lernkontrollen',
      insight:
        'Eine kurze Einschätzung zu den Entwicklungen eines Schülers bzw. einer Schülerin, nur anhand von Zahlen',
      prep: 'Eine Woche mit Plänen, Folien, Arbeitsblättern, einem Quiz und einer Elternmail',
      principlesTitle: 'Wie wir KI einsetzen',
      principle1: 'KI-Ergebnisse sind immer Entwürfe, bis eine Lehrkraft sie freigibt.',
      principle2:
        'Die KI erhält nur die Felder, die eine Aufgabe braucht; Namen von Schülerinnen und Schülern werden nicht gesendet, wenn sie nicht nötig sind.',
      principle3:
        'Prompts, Schülerarbeiten und personenbezogene Daten werden nicht in Logs geschrieben.',
      principle4: 'Die KI schreibt in der Sprache, die die Lehrkraft wählt.',
      principle5:
        'Mit Quellen belegt: Arbeitsblätter des KI-Assistenten und des Vorbereitungsagenten können Links zu vertrauenswürdigen, kindgerechten Websites zeigen, die ihre Fakten belegen, und jede Aussage markieren, die diese Websites nicht bestätigen.',
      governance: 'Lesen Sie unsere Seite zur KI-Governance',
    },
    useCasesPage: {
      faqTitle: 'Häufige Fragen',
      faq1Q: 'Welchen Tarif soll ich wählen?',
      faq1A:
        'Eine Lehrkraft, Nachhilfelehrkraft oder Homeschooling-Familie nutzt den Einzeltarif. Schulen wählen den Schultarif ab 10 Lehrkräften, Bezirke den Bezirkstarif ab 100. Jeder Tarif enthält alle Funktionen.',
      faq2Q: 'Brauchen Lernende oder Eltern ein Konto?',
      faq2A:
        'Nein. Lernende öffnen ihre Arbeit über private Links, und Familien erhalten einen schreibgeschützten Portallink.',
      faq3Q: 'Kann ich es vor der Anmeldung ausprobieren?',
      faq3A:
        'Ja. Öffnen Sie 24 Stunden lang eine Beispielschule mit einer erfundenen Klasse, ohne Anmeldung, oder starten Sie eine kostenlose Testphase ohne Karte.',
      faq4Q: 'Welche Sprachen gibt es?',
      faq4A:
        'Englisch, Spanisch, Französisch, Portugiesisch, Deutsch, Italienisch und Chinesisch, vollständig übersetzt, und die KI schreibt in der Sprache Ihrer Wahl.',
      metaDescription:
        'Wie Lehrkräfte, Homeschooling-Familien, Nachhilfelehrkräfte und Schulen mit TeacherHubPro planen, bewerten und Fortschritte teilen.',
      metaTitle: 'Für wen ist TeacherHubPro? Lehrkräfte, Schulen, Familien',
      title: 'Anwendungsfälle',
      intro: 'TeacherHubPro für die Art, wie Sie unterrichten.',
    },
    // Courses, as the homeschool page shows them.
    homeCourses: {
      cardTitle: 'Kurse mit Bildern',
      cardText:
        'Ein ganzer Kurs für Ihr Kind: Die KI schreibt die Lektionen mit Bildern und Übungsfragen, und Sie entscheiden, was Ihr Kind sieht.',
      title: 'Ein ganzer Kurs für Ihr Kind, bereit zum Unterrichten',
      intro:
        'Wählen Sie ein Thema und die Klassenstufe Ihres Kindes. Die KI erstellt den Kurs mit Standards, Bildern und Übungsfragen, und Sie prüfen jede Lektion.',
      faqQ: 'Kann ich einen ganzen Kurs für mein Kind erstellen?',
      faqA: 'Ja. Geben Sie einen Titel ein, wählen Sie Fach und Klassenstufe, und die KI schlägt Einheiten und Lektionen vor. Sie schreibt jede Lektion mit einer Illustration und Übungsfragen. Sie können alles ändern, eigene Bilder verwenden, Quellen hinzufügen und sehen, welche Lektionen Ihr Kind beendet hat.',
    },
    useCases: {
      'classroom-teachers': {
        faq1Q: 'Brauchen meine Lernenden ein Konto?',
        faq1A:
          'Nein. Lernende öffnen ihre Arbeit über einen privaten Link, und Familien erhalten einen schreibgeschützten Portallink. Links werden nur als Hashes gespeichert, laufen ab und können widerrufen werden.',
        faq2Q: 'Funktioniert es mit Google Classroom?',
        faq2A:
          'Ja. Importieren Sie Klassenlisten aus Google Classroom und senden Sie Präsentationen als Google Slides an einen Kurs.',
        faq3Q: 'Kann ich Wiederholungsspiele erstellen?',
        faq3A:
          'Ja. Lernspiele in vielen Modi und Live-Spiele für die Klasse, denen die Lernenden mit einer PIN beitreten.',
        faq4Q: 'Welchen Tarif brauche ich?',
        faq4A:
          'Eine Lehrkraft nutzt den Einzeltarif, monatlich oder jährlich. Jeder Tarif enthält alle Funktionen, und die kostenlose Testphase braucht keine Karte.',
        metaDescription:
          'Unterrichtspläne, Anwesenheit, Notenbuch und Zeugnisse, KI-Bewertungsvorschläge, die Sie bestätigen, und Links für Familien – alles an einem Ort.',
        metaTitle: 'TeacherHubPro für Lehrkräfte im Klassenzimmer',
        title: 'Lehrkräfte im Klassenzimmer',
        description: 'Pläne, Anwesenheit, Noten und Familien für Lehrkräfte im Klassenzimmer.',
        intro:
          'Erledigen Sie Planung und Papierkram, und stecken Sie Ihre Energie in den Unterricht.',
        n1Title: 'Schneller planen',
        n1Text:
          'Wochenpläne, Folien und Arbeitsblätter, von der KI entworfen und bereit zum Anpassen.',
        n2Title: 'Mit weniger Aufwand bewerten',
        n2Text:
          'Online-Tests über einen Link, automatische Bewertung geschlossener Fragen, KI-Vorschläge für offene.',
        n3Title: 'Familien auf dem Laufenden halten',
        n3Text: 'Private Familienlinks zeigen bestätigte Noten und die Anwesenheit.',
      },
      homeschool: {
        faq1Q: 'Kann ich die Nachweise für unser Homeschooling führen?',
        faq1A:
          'Ja. Anwesenheit, Noten und Zeugnisse als PDF bleiben an einem Ort, bereit zum Drucken oder Teilen.',
        faq2Q: 'Brauchen meine Kinder ein Konto?',
        faq2A:
          'Nein. Sie öffnen Kurse, Lektionen, Spiele und Lernpfade über einen privaten Link, den Sie widerrufen können.',
        faq3Q: 'Kann ich mehrere Klassenstufen unterrichten?',
        faq3A:
          'Ja. Legen Sie für jedes Kind oder Fach eine Klasse an und lassen Sie die KI Pläne und Material für jede Klassenstufe erstellen.',
        faq4Q: 'Was ist ein Lernpfad?',
        faq4A:
          'Eine Reihe kurzer Lektionen mit Überprüfungen, von der KI entworfen und von Ihnen geprüft, bevor Ihr Kind beginnt.',
        metaDescription:
          'Das intelligente Betriebssystem für Bildung zu Hause: Kurse mit Bildern, Unterrichtspläne, Anwesenheit, Noten und Fortschritt, alles verbunden.',
        metaTitle: 'TeacherHubPro für Homeschooling-Familien',
        title: 'Homeschooling-Familien',
        description:
          'Pläne, Kurse mit Bildern, Nachweise und Fortschritt für Homeschooling-Familien.',
        intro:
          'Das intelligente Betriebssystem für Ihr Homeschooling: Kurse, Pläne, Nachweise und Fortschritt, alles verbunden.',
        n1Title: 'Ein Plan für jede Woche',
        n1Text: 'Wochenpläne für jedes Fach und jede Klassenstufe, mit den Standards Ihrer Wahl.',
        n2Title: 'Nachweise, die Sie vorzeigen können',
        n2Text: 'Anwesenheit, Noten und Zeugnisse an einem Ort.',
        n3Title: 'Lernen im eigenen Tempo',
        n3Text:
          'Von der KI entworfene Lernpfade und Spiele, die Ihre Kinder über einen privaten Link öffnen.',
      },
      tutors: {
        faq1Q: 'Kann ich Material für jedes Fach vorbereiten?',
        faq1A:
          'Ja. Lassen Sie Arbeitsblätter, Quizze oder Folien nach Thema, Fach und Niveau erstellen, in der Sprache, in der Ihr Kind lernt.',
        faq2Q: 'Wie üben Lernende zwischen den Stunden?',
        faq2A:
          'Senden Sie einen privaten Link zu einem Test, einem Spiel oder einem Lernpfad. Die Lernenden brauchen kein Konto, und Sie sehen ihre Ergebnisse.',
        faq3Q: 'Wie sehen Eltern den Fortschritt?',
        faq3A:
          'Teilen Sie einen schreibgeschützten Familienlink, der nur die von Ihnen bestätigten Ergebnisse zeigt.',
        faq4Q: 'Welcher Tarif passt für Nachhilfe?',
        faq4A:
          'Der Einzeltarif deckt eine Nachhilfelehrkraft mit allen Funktionen ab, monatlich oder jährlich, nach einer kostenlosen Testphase ohne Karte.',
        metaDescription:
          'Arbeitsblätter, Quizze und Spiele mit KI erstellen, Übungen per Link teilen, ganz ohne Schülerkonten, und den Fortschritt aller Lernenden verfolgen.',
        metaTitle: 'Materialien und Übungen für Nachhilfe',
        title: 'Nachhilfelehrkräfte',
        description: 'Materialien, Übung und Fortschritt für Nachhilfelehrkräfte.',
        intro: 'Bereiten Sie Stunden schnell vor und zeigen Sie Fortschritte klar.',
        n1Title: 'Materialien auf Abruf',
        n1Text: 'Arbeitsblätter, Quizze und Folien für jedes Thema und jedes Niveau.',
        n2Title: 'Üben zwischen den Stunden',
        n2Text: 'Weisen Sie Tests, Spiele und Lernpfade über Links zu; keine Schülerkonten nötig.',
        n3Title: 'Fortschritt für Eltern',
        n3Text: 'Teilen Sie einen Familienlink mit Lesezugriff und bestätigten Ergebnissen.',
      },
      schools: {
        faq1Q: 'Wie fügen wir Lehrkräfte und Lernende hinzu?',
        faq1A:
          'Importieren Sie sie aus CSV-Dateien, die Zeile für Zeile geprüft werden, bevor etwas angelegt wird, oder lassen Sie Lehrkräfte ihre Listen aus Google Classroom holen.',
        faq2Q: 'Wer kann die Daten der Lernenden sehen?',
        faq2A:
          'Die Daten jeder Schule bleiben in dieser Schule. Lehrkräfte sehen ihre eigenen Klassen, und die Schuladmins verwalten Nutzer und Rollen.',
        faq3Q: 'Was, wenn eine Lehrkraft die Schule verlässt?',
        faq3A:
          'Schuladmins können die Klassen dieser Lehrkraft an eine andere Lehrkraft derselben Schule übergeben, ohne alles neu einzurichten.',
        faq4Q: 'Was macht die KI mit den Daten der Lernenden?',
        faq4A:
          'Sie erstellt nur Entwürfe und erhält nur die Felder, die die Aufgabe braucht. Eingaben und Arbeiten der Lernenden werden nicht protokolliert, und Lehrkräfte geben jeden Entwurf frei.',
        metaDescription:
          'Ein intelligentes Betriebssystem für die ganze Schule: Verwaltung, Massenimport, Lernfortschritt aller Klassen und Export der Schuldaten.',
        metaTitle: 'TeacherHubPro für Schulen und Schulbezirke',
        title: 'Schulen',
        description:
          'Ein verbundenes System für alle Lehrkräfte, mit Verwaltungsseiten und dem Lernfortschritt der ganzen Schule.',
        intro:
          'Ein intelligentes Betriebssystem für die ganze Schule, in dem Schülerdaten an der Schule bleiben.',
        n1Title: 'Verwaltungsseiten',
        n1Text:
          'Schuladministratoren sehen ihre Benutzer, ändern Rollen und übergeben Klassen von einer Lehrkraft an eine andere.',
        n2Title: 'Massenimport',
        n2Text: 'Importieren Sie Lehrkräfte und Klassenlisten aus Tabellen.',
        n3Title: 'Tarif „Schule“',
        n3Text: 'Preis pro Lehrkraft, jährlich abgerechnet, ab 10 Lehrkräften.',
      },
    },
    pricingPage: {
      faq4Q: 'Enthält jeder Tarif alle Funktionen?',
      faq4A:
        'Ja. Einzel-, Schul- und Bezirkstarif enthalten dieselben Funktionen. Sie unterscheiden sich nur darin, wie viele Lehrkräfte sie abdecken und wie abgerechnet wird.',
      faq5Q: 'Zahlen Lernende oder Familien etwas?',
      faq5A: 'Nein. Lernende und Familien nutzen private Links statt Konten und zahlen nie etwas.',
      faq6Q: 'Kann unsere Schule es zuerst testen?',
      faq6A:
        'Ja. Jede Lehrkraft kann eine kostenlose Testphase ohne Karte starten oder die Beispielschule 24 Stunden lang öffnen. Schreiben Sie uns für eine Demo für Ihr Kollegium.',
      metaTitle: 'Preise für Lehrkräfte und Schulen | TeacherHubPro',
      metaDescription:
        'Tarife „Einzelperson“, „Schule“ und „Bezirk“, mit einer kostenlosen 7-tägigen Testphase und ohne Zahlungskarte.',
      title: 'Preise',
      intro:
        'Jeder Tarif enthält alle Funktionen. Beginnen Sie mit einer kostenlosen {days}-tägigen Testphase; keine Zahlungskarte nötig.',
      minimum: 'Ab {count} Lehrkräften',
      start: 'Kostenlos testen',
      contactSales: 'Kontakt aufnehmen',
      faqTitle: 'Fragen zu den Preisen',
      faq1Q: 'Was passiert, wenn die Testphase endet?',
      faq1A:
        'Ihre Daten bleiben erhalten. Um die App weiter zu nutzen, wählen Sie einen Tarif auf der Seite „Tarife und Abrechnung“.',
      faq2Q: 'Wie funktionieren die Tarife „Schule“ und „Bezirk“?',
      faq2A:
        'Sie zahlen pro Lehrkraft, jährlich abgerechnet: „Schule“ ab 10 Lehrkräften, „Bezirk“ ab 100.',
      faq3Q: 'Wie bezahle ich?',
      faq3A:
        'Zahlungen werden von Stripe abgewickelt. TeacherHubPro sieht oder speichert niemals Kartennummern.',
    },
    integrationsPage: {
      metaTitle: 'Integrationen: Google, Canva, Microsoft | TeacherHubPro',
      metaDescription:
        'Google-Anmeldung, Google Classroom, Forms, Drive und Slides, Canva, Microsoft OneDrive, Stripe und E-Mail.',
      title: 'Integrationen',
      intro:
        'Die Dienste, mit denen TeacherHubPro heute zusammenarbeitet, über ihre offiziellen APIs.',
    },
    enterprisePage: {
      faqTitle: 'Häufige Fragen',
      faq1Q: 'Wie funktioniert die Abrechnung für eine Schule?',
      faq1A:
        'Sie zahlen pro Lehrkraft, jährlich abgerechnet: Schule ab 10 Lehrkräften, Bezirk ab 100. Zahlungen laufen über Stripe, und TeacherHubPro sieht nie Kartennummern.',
      faq2Q: 'Wo werden unsere Daten gespeichert?',
      faq2A:
        'In einer einzigen Datenbank in Virginia, USA, betrieben von unserem Hosting-Anbieter Render. Links für Lernende und Familien werden nur als Hashes gespeichert, und Google-Tokens sind verschlüsselt.',
      faq3Q: 'Unterschreiben Sie unsere Datenschutzvereinbarung?',
      faq3A:
        'Ja. Wir können das National Data Privacy Agreement (NDPA) des Student Data Privacy Consortium unterzeichnen oder die eigene Vereinbarung Ihres Bezirks prüfen.',
      faq4Q: 'Können wir die Daten unserer Schule herunterladen oder löschen?',
      faq4A:
        'Ja. Schuladmins können alle Schuldaten als Tabellen in einer ZIP-Datei herunterladen oder alles nach einer Wartezeit von 30 Tagen löschen, die abgebrochen werden kann.',
      metaTitle: 'Schulen und Bezirke | TeacherHubPro',
      metaDescription:
        'Das intelligente Betriebssystem für Schulen und Bezirke: Verwaltung, Massenimport, Lernfortschritt aller Klassen und Tarife pro Lehrkraft.',
      title: 'Für Schulen und Bezirke',
      intro:
        'Alle Lehrkräfte verbunden, der Lernfortschritt jeder Klasse im Blick, und Schülerdaten bleiben in Ihrer Schule.',
      p1Title: 'Verwaltungsseiten',
      p1Text:
        'Sehen Sie alle Benutzer Ihrer Schule, ändern Sie Rollen, senden Sie Passwort-Links und übergeben Sie Klassen.',
      p2Title: 'Massenimport',
      p2Text:
        'Lehrkräfte und Klassenlisten aus CSV-Dateien, Zeile für Zeile geprüft, bevor etwas angelegt wird.',
      p3Title: 'Datenschutz durch Technikgestaltung',
      p3Text:
        'Daten pro Schule getrennt, gehashte Schüler- und Familienlinks, verschlüsselte Google-Tokens und eine KI, die nur entwirft.',
      p4Title: 'Tarife pro Lehrkraft',
      p4Text: '„Schule“ ab 10 Lehrkräften und „Bezirk“ ab 100, jährlich abgerechnet.',
      cta: 'Sprechen Sie mit uns über Ihre Schule',
    },
    contactPage: {
      pilotMessage:
        'Wir möchten TeacherHubPro an unserer Schule ausprobieren. Bitte informieren Sie uns über ein Pilotprojekt.',
      metaTitle: 'Kontakt: Fragen, Demos und Hilfe | TeacherHubPro',
      metaDescription:
        'Fragen, eine Demo für Ihre Schule oder Hilfe: Schreiben Sie dem TeacherHubPro-Team.',
      title: 'Kontakt',
      intro:
        'Fragen, eine Demo für Ihre Schule oder Hilfe mit Ihrem Konto: Wir lesen jede Nachricht.',
      name: 'Ihr Name',
      email: 'E-Mail',
      organization: 'Schule oder Organisation (optional)',
      role: 'Ich bin',
      phone: 'Telefon (optional)',
      interest: 'Ich interessiere mich für',
      message: 'Nachricht',
      consent: 'Wir verwenden diese Angaben nur, um Ihnen zu antworten. Wir verkaufen sie niemals.',
      send: 'Senden',
      sent: 'Vielen Dank. Wir melden uns bald bei Ihnen.',
    },
    roles: {
      teacher: 'Lehrkraft',
      homeschool: 'Homeschooling-Elternteil',
      tutor: 'Nachhilfelehrkraft',
      school_admin: 'Schuladministrator/in',
      principal: 'Schulleitung',
      district: 'Bezirksleitung',
      parent: 'Elternteil',
      other: 'Sonstiges',
    },
    interests: {
      features: 'Funktionen',
      pricing: 'Preise',
      demo: 'Eine Demo',
      school: 'Einen Tarif für meine Schule',
      enterprise: 'Einen Tarif für einen Bezirk',
      support: 'Hilfe mit meinem Konto',
      other: 'Etwas anderes',
    },
    helpPage: {
      metaTitle: 'Hilfe-Center und häufige Fragen | TeacherHubPro',
      metaDescription: 'Starten Sie mit TeacherHubPro und finden Sie Antworten auf häufige Fragen.',
      title: 'Hilfe',
      intro: 'Beginnen Sie hier, oder schreiben Sie uns über die Kontaktseite.',
      startTitle: 'Erste Schritte',
      step1: 'Registrieren Sie sich mit Ihrer E-Mail-Adresse oder Ihrem Google-Konto.',
      step2:
        'Legen Sie eine Klasse an und importieren Sie Ihre Klassenliste aus einer CSV-Datei oder aus Google Classroom.',
      step3: 'Richten Sie Notenkategorien ein und erfassen Sie Ihre erste Anwesenheit.',
      step4:
        'Bitten Sie die KI um einen Wochenplan, oder den Vorbereitungsagenten um eine ganze Woche.',
      videosTitle: 'Video-Anleitungen',
      videosIntro:
        'Kurze Videos mit Sprecher und Untertiteln, eines für jeden Bereich von TeacherHubPro. In der App finden Sie oben auf jeder Seite „So geht’s“.',
      faqTitle: 'Häufige Fragen',
      faq1Q: 'Wie erhalten Schülerinnen und Schüler ihre Aufgaben?',
      faq1A:
        'Sie erstellen aus einer Aufgabe private Links pro Schüler bzw. Schülerin; diese öffnen sie ohne Konto.',
      faq2Q: 'Wie sehen Familien den Fortschritt?',
      faq2A:
        'Senden Sie jeder Familie einen privaten Portal-Link mit Lesezugriff; er zeigt nur Noten, die Sie bestätigt haben.',
      faq3Q: 'Ich habe mein Passwort vergessen.',
      faq3A:
        'Nutzen Sie „Passwort vergessen?“ auf der Anmeldeseite; wir senden Ihnen einen einmaligen Link per E-Mail.',
      faq4Q: 'Wie verbinde ich Google Classroom?',
      faq4A:
        'Öffnen Sie „Verbundene Tools“, wählen Sie „Google Classroom verbinden“ und dann Ihr Lehrkraftkonto.',
    },
    chat: {
      open: 'Mit Ed chatten',
      close: 'Chat schließen',
      title: 'Ed, der KI-Assistent von TeacherHubPro',
      intro:
        'Hallo! Ich bin Ed, ein KI-Assistent. Ich kann Fragen zu den Funktionen und Preisen von TeacherHubPro beantworten.',
      rolePrompt: 'Was beschreibt Sie am besten?',
      interestPrompt: 'Worüber möchten Sie mehr erfahren?',
      placeholder: 'Geben Sie Ihre Frage ein',
      send: 'Senden',
      you: 'Sie',
      ed: 'Ed',
      thinking: 'Ed schreibt…',
      failed:
        'Entschuldigung, darauf konnte ich nicht antworten. Versuchen Sie es erneut, oder nutzen Sie die Kontaktseite.',
      limit:
        'Dieser Chat hat sein Limit erreicht. Bitte nutzen Sie die Kontaktseite, um das Team zu erreichen.',
      leadPrompt:
        'Möchten Sie, dass sich das Team bei Ihnen meldet? Hinterlassen Sie Ihre Angaben.',
      leadOpen: 'Meine Angaben hinterlassen',
      leadSent: 'Danke! Das Team meldet sich bei Ihnen.',
      aiNote:
        'Die Antworten stammen von einer KI und können falsch sein; maßgeblich sind die Preise auf der Seite „Preise“.',
    },
    leads: {
      title: 'Interessenten',
      intro:
        'Personen, die ihre Daten im Website-Chat oder im Kontaktformular hinterlassen haben, und Lehrkräfte, die ein Konto angelegt haben.',
      score_high: 'Hoch',
      score_medium: 'Mittel',
      score_low: 'Niedrig',
      source_chat: 'Chat',
      source_contact: 'Kontaktformular',
      source_signup: 'Registrierung',
      channel_google: 'Google-Suche',
      channel_bing: 'Bing-Suche',
      channel_other_search: 'Eine andere Suchmaschine',
      channel_ai_chat: 'Ein KI-Chat (ChatGPT, Gemini…)',
      channel_linkedin: 'LinkedIn',
      channel_youtube: 'YouTube',
      channel_facebook: 'Facebook',
      channel_instagram: 'Instagram',
      channel_x: 'X (Twitter)',
      channel_email: 'Eine E-Mail',
      channel_other_site: 'Eine andere Website',
      channel_campaign: 'Ein markierter Link',
      channel_direct: 'Adresse eingegeben oder Lesezeichen',
      foundVia: 'Hat uns gefunden über: {channel}',
      foundUnknown: 'Wie sie uns gefunden haben: unbekannt',
      arrivalCampaign: 'Kampagne „{name}“',
      arrivalPage: 'erste Seite {page}',
      status_new: 'Neu',
      status_contacted: 'Kontaktiert',
      status_closed: 'Abgeschlossen',
      search: 'Nach Name, E-Mail oder Organisation suchen',
      score: 'Priorität',
      source: 'Quelle',
      status: 'Status',
      all: 'Alle',
      filter: 'Filtern',
      empty: 'Noch keine Interessenten.',
      received: 'Eingegangen',
      saveStatus: 'Status speichern',
      statusFor: 'Status für {name}',
    },
  },
  legal: {
    updated: 'Zuletzt aktualisiert: {date}',
    contact: 'Fragen zu dieser Seite? Schreiben Sie uns über die Kontaktseite.',
    privacy: {
      metaDescription:
        'Welche Daten TeacherHubPro speichert, warum, und wie Informationen von Lehrkräften, Lernenden und Familien geschützt und gelöscht werden.',
      metaTitle: 'Datenschutzerklärung: so schützen wir Ihre Daten',
      title: 'Datenschutzerklärung',
      description: 'Welche Daten TeacherHubPro speichert, warum und wie sie geschützt werden.',
      s1Title: 'Für wen sie gilt',
      s1Text:
        'Diese Erklärung gilt für Lehrkräfte, Schulpersonal und Homeschooling-Eltern, die TeacherHubPro nutzen, sowie für die Schüler- und Familiendaten, die sie eingeben. Schülerinnen, Schüler und Familien legen keine Konten an; sie nutzen private Links, die eine Lehrkraft ihnen gibt.',
      s2Title: 'Was wir speichern',
      s2Text:
        'Kontodaten (Name, E-Mail, Schule, Sprache), was Lehrkräfte erstellen (Klassen, Pläne, Aufgaben, Noten, Anwesenheit, Notizen) und was Schülerinnen und Schüler über ihre Links einreichen. Schülerdatensätze enthalten nur, was eine Funktion braucht: Namen, eine optionale Schülernummer, eine optionale E-Mail-Adresse der Eltern, optionale Nachteilsausgleiche und optional die Sprache, die die Familie liest. Eine Schule kann außerdem eigene Lehrpläne hochladen: Schulmaterial, keine Schülerdaten. Ihr Text bleibt gespeichert, bis die Schule sie entfernt (die hochgeladene Datei wird gelöscht, sobald ihr Text gelesen ist), und wird nur mit Anfragen, die ihn nutzen, an den KI-Anbieter gesendet.',
      s3Title: 'Wie wir sie verwenden',
      s3Text:
        'Nur, um den Dienst für die Schule oder Lehrkraft zu betreiben, die sie eingegeben hat. Wir verkaufen keine personenbezogenen Daten und verwenden Schülerdaten nicht für Werbung.',
      s4Title: 'An wen wir sie weitergeben',
      s4Text:
        'An Dienstleister, die die App betreiben: unseren Hosting- und Datenbankanbieter, Stripe für Zahlungen, einen E-Mail-Anbieter für Nachrichten, Anthropic (Claude) für KI-Entwürfe, OpenAI für vorgelesene Audioinhalte, Google, wenn eine Lehrkraft Google Classroom verbindet, Canva, wenn eine Lehrkraft Canva verbindet (nur die Präsentation oder das Arbeitsblatt, das sie dort öffnet, niemals Daten von Schülerinnen und Schülern), und Microsoft, wenn eine Lehrkraft Microsoft verbindet (nur die Dateien, die sie in OneDrive speichert, niemals Daten von Schülerinnen und Schülern). Jeder erhält nur, was seine Aufgabe braucht.',
      s5Title: 'Wo Daten gespeichert werden',
      s5Text:
        'Alle Daten, auch hochgeladene Dateien, werden in einer Datenbank in Virginia, USA, gespeichert, die unser Hosting-Anbieter Render betreibt.',
      s6Title: 'Wie sie geschützt werden',
      s6Text:
        'Passwörter werden als Einweg-Hashes gespeichert. Sitzungs-, Schüler-, Familien- und Passwort-Links sind zufällig und werden nur als Hashes gespeichert. Google-Classroom-, Canva- und Microsoft-Tokens sind verschlüsselt. Jeder Datensatz gehört zu genau einer Schule und ist nur für die Benutzer dieser Schule erreichbar. Auch der Kalenderlink einer Lehrkraft ist zufällig und wird nur als Hash gespeichert: Er zeigt nur die Titel von Plänen und Aufgaben mit ihren Daten, nie Informationen über Schülerinnen und Schüler, und die Lehrkraft kann ihn in den Einstellungen ersetzen oder ausschalten. Verbindungen nutzen TLS 1.3 mit einem Post-Quanten-Schlüsselaustausch (ML-KEM), und gespeicherte Tokens sind mit AES-256 verschlüsselt; beides ist darauf ausgelegt, künftigen Quantencomputern standzuhalten.',
      s7Title: 'Aufbewahrung und Löschung von Daten',
      s7Text:
        'Daten bleiben gespeichert, solange das Konto aktiv ist. Hochgeladene PDFs werden gelöscht, sobald sie gelesen wurden. Website-Chats werden nach 30 Tagen gelöscht. Für eine Kopie oder die Löschung Ihrer Daten schreiben Sie an privacy@teacherhubpro.com. Die Administratoren der Schule und der Kontoinhaber können das auch selbst unter Einstellungen tun: „Alle Schuldaten herunterladen“ liefert eine ZIP-Datei mit Tabellen, und „Alle Schuldaten löschen“ löscht alles nach einer Frist von 30 Tagen, die sich abbrechen lässt. Endet der Vertrag einer Schule, geben wir ihr auf Anfrage ihre Daten als Dateien zurück, löschen sie danach aus dem Dienst und bestätigen das schriftlich.',
      s8Title: 'Wenn etwas schiefgeht',
      s8Text:
        'Wenn eine Sicherheitsverletzung die Daten Ihrer Schule betrifft, informieren wir Sie innerhalb von 72 Stunden nach der Entdeckung: was passiert ist, welche Daten betroffen sind und was wir dagegen tun.',
      s9Title: 'Für Schulen und Schulbezirke',
      s9Text:
        'Schulen und Schulbezirke können mit uns das National Data Privacy Agreement (NDPA) des Student Data Privacy Consortium unterzeichnen, die Standardvereinbarung, die viele US-Schulbezirke bereits nutzen. Wenn Ihr Schulbezirk eine eigene Vereinbarung hat, schicken Sie sie uns, und wir prüfen sie. Schreiben Sie an privacy@teacherhubpro.com, um zu beginnen.',
      s10Title: 'Google-Nutzerdaten',
      s10Text:
        'Die Nutzung und Weitergabe von Informationen, die TeacherHubPro über Google-APIs erhält, folgt der Google API Services User Data Policy (Richtlinie zu Nutzerdaten für Google API-Dienste), einschließlich der Anforderungen zur eingeschränkten Nutzung (Limited Use). Wir verwenden Google-Daten (Ihren Namen und Ihre E-Mail für die Google-Anmeldung, Ihre Google Classroom-Kurse und -Listen sowie die Google Drive- und Google Forms-Dateien, die die App für Sie erstellt) nur, um die von Ihnen gewünschten Funktionen bereitzustellen, und wir verkaufen sie nie und nutzen sie nie für Werbung. Wir verwenden Google-Nutzerdaten nicht, um allgemeine KI- oder Machine-Learning-Modelle zu entwickeln, zu verbessern oder zu trainieren.',
      s11Title: 'Kontakt',
      s11Text:
        'Fragen zum Datenschutz, Vereinbarungen und Datenanfragen: privacy@teacherhubpro.com.',
    },
    terms: {
      metaDescription:
        'Die Bedingungen für TeacherHubPro: der Dienst, Ihr Konto, KI-Entwürfe, Tarife und Zahlung, Ihre Inhalte und wie sich diese Bedingungen ändern.',
      metaTitle: 'Nutzungsbedingungen für Lehrkräfte und Schulen',
      title: 'Nutzungsbedingungen',
      description: 'Die Bedingungen für die Nutzung von TeacherHubPro.',
      s1Title: 'Der Dienst',
      s1Text:
        'TeacherHubPro ist eine Web-App für den Unterricht: Planung, Klassen, Anwesenheit, Noten, Aufgaben, KI-Werkzeuge für Entwürfe und Familienportale.',
      s2Title: 'Ihr Konto',
      s2Text:
        'Konten sind für Erwachsene: Lehrkräfte, Schulpersonal, Nachhilfelehrkräfte und Eltern. Schülerinnen und Schüler haben keine Konten; sie nutzen die privaten Links, die ihre Lehrkraft teilt. Halten Sie Ihr Passwort sicher, nutzen Sie die App für Lehren und Lernen und befolgen Sie die Regeln zur zulässigen Nutzung. Sie sind verantwortlich für die Inhalte, die Sie erstellen, und die Schülerdaten, die Sie eingeben, sowie dafür, dass Sie berechtigt sind, sie einzugeben.',
      s3Title: 'KI-Entwürfe',
      s3Text:
        'KI-Funktionen erstellen Entwürfe, die Fehler enthalten können. Sie prüfen und genehmigen sie vor der Verwendung; Noten und Berichte zählen erst, wenn Sie sie bestätigen.',
      s4Title: 'Tarife und Zahlung',
      s4Text:
        'Neue Konten erhalten eine kostenlose 7-tägige Testphase. Kostenpflichtige Tarife verlängern sich bis zur Kündigung; die Preise stehen auf der Seite „Preise“. Zahlungen werden von Stripe abgewickelt.',
      s5Title: 'Ihre Inhalte',
      s5Text:
        'Sie behalten die Rechte an dem, was Sie erstellen. Sie erlauben uns, es nur zu speichern und zu verarbeiten, um den Dienst für Sie zu betreiben.',
      s6Title: 'Änderungen',
      s6Text:
        'Wir können diese Bedingungen aktualisieren; das Datum der neuesten Fassung zeigen wir auf dieser Seite an.',
    },
    cookies: {
      metaDescription:
        'Welche Cookies TeacherHubPro nutzt und warum: die nötigen, eines, das speichert, wie Sie die Website fanden, und der Chat.',
      metaTitle: 'Cookies: was TeacherHubPro nutzt und warum',
      title: 'Cookies',
      description: 'Die Cookies, die TeacherHubPro verwendet.',
      s1Title: 'Keine Werbe-Cookies',
      s1Text:
        'TeacherHubPro nutzt einige Cookies, um zu funktionieren, und eines, das speichert, wie Sie die Website zuerst gefunden haben. Wir nutzen keine Werbe-Cookies, und nichts folgt Ihnen auf andere Websites.',
      s2Title: 'Die Cookies',
      s2Text:
        'thp_session hält Sie angemeldet (30 Tage). thp_oauth_state schützt die Google-Anmeldung und die Verbindung mit Classroom, während sie stattfinden. thp_tz merkt sich Ihre Zeitzone, damit „heute“ Ihr Heute ist. thp_tour_seen merkt sich, dass Sie die Willkommenstour geschlossen haben. thp_arrival speichert, wie Sie die Website zuerst gefunden haben, etwa über eine Google-Suche oder einen LinkedIn-Beitrag, ohne etwas über Sie (90 Tage); wenn Sie uns schreiben oder ein Konto erstellen, wird es mit Ihrer Nachricht oder Ihrem Konto gespeichert. Es wird nicht gesetzt, wenn Ihr Browser Global Privacy Control sendet.',
      s3Title: 'Der Website-Chat',
      s3Text:
        'Der Website-Chat speichert seinen Gesprächsschlüssel nur in Ihrem Browser-Tab, und er endet, wenn Sie den Tab schließen.',
    },
    accessibility: {
      metaDescription:
        'Wie TeacherHubPro die Standards für Barrierefreiheit erfüllt und was noch fehlt.',
      metaTitle: 'Erklärung zur Barrierefreiheit',
      title: 'Barrierefreiheit',
      description:
        'Wie TeacherHubPro die Standards für Barrierefreiheit erfüllt und was noch fehlt.',
      s1Title: 'Unser Standard',
      s1Text:
        'TeacherHubPro ist darauf ausgelegt, WCAG 2.2 Stufe AA zu erfüllen, die neueste Fassung des Standards, den US-Schulen erfüllen sollen. Unser Bericht zur Barrierefreiheit (VPAT), der jede Anforderung durchgeht, ist öffentlich: Der Link steht unten.',
      s2Title: 'Wie wir prüfen',
      s2Text:
        'Jede Seite, die eine Lehrkraft, ein Kind oder eine Familie erreichen kann, wird bei jeder Änderung automatisch auf WCAG 2.2 A und AA geprüft, auf Englisch und Spanisch und auf einem Bildschirm in Handygröße. Die Tests prüfen auch, dass sich Text weiter auseinanderziehen lässt, ohne abgeschnitten zu werden, dass eine Schaltfläche mit Fokus nie hinter einer anderen verborgen ist und dass die wichtigsten Aufgaben allein mit der Tastatur funktionieren.',
      s3Title: 'Was hilft',
      s3Text:
        'Beschriftete Formulare, Überschriften und Bereiche; starker Textkontrast am Bildschirm und Ausdrucke schwarz auf weiß; eine Schaltfläche „Animationen anhalten“ auf der Startseite und weniger Bewegung, wenn Ihr Gerät das wünscht; KI-Material in einer anderen Sprache ist gekennzeichnet, damit Screenreader es mit der richtigen Stimme lesen; die ganze Oberfläche in sieben Sprachen; und eine Anhören-Schaltfläche, die Lerneinheiten, Präsentationen und Aufgabenfragen vorliest.',
      s4Title: 'Noch nicht fertig',
      s4Text:
        'Der PDF-Download der Zeugnisse ist nicht für Screenreader getaggt; die Druckseite der Zeugnisse ist es, wenn Sie sie im Browser als PDF speichern. Mit Menschen, die Screenreader nutzen, haben wir noch nicht getestet. Seiten anderer Anbieter, etwa die Stripe-Zahlung und die Google-Anmeldung, folgen ihrer eigenen Barrierefreiheit.',
      s5Title: 'Sagen Sie es uns',
      s5Text:
        'Wenn etwas schwer zu bedienen ist, schreiben Sie uns über die Kontaktseite und nennen Sie die Seite und was passiert ist.',
      reportLink: 'Unseren vollständigen Bericht zur Barrierefreiheit (VPAT) lesen',
      reportShort: 'Bericht zur Barrierefreiheit (VPAT)',
      reportMetaTitle: 'Konformitätsbericht zur Barrierefreiheit (VPAT) von TeacherHubPro',
      reportMetaDescription:
        'Der Bericht zur Barrierefreiheit von TeacherHubPro nach der Vorlage VPAT 2.5: jede Anforderung von WCAG 2.2 A und AA und wie die App sie erfüllt.',
      reportIntro:
        'Dieser Bericht ist auf Englisch, in der Sprache, in der Schulen ihn anfordern. Sie dürfen ihn drucken und weitergeben.',
    },
    acceptableUse: {
      metaDescription:
        'Wofür TeacherHubPro verwendet werden darf: für den Unterricht. Was nicht erlaubt ist und was passiert, wenn Regeln gebrochen werden.',
      metaTitle: 'Richtlinie zur zulässigen Nutzung',
      title: 'Zulässige Nutzung',
      description: 'Wofür TeacherHubPro verwendet werden darf und wofür nicht.',
      s1Title: 'Nutzen Sie es für den Unterricht',
      s1Text:
        'Nutzen Sie TeacherHubPro, um zu planen, zu unterrichten, zu bewerten und mit Familien zu kommunizieren.',
      s2Title: 'Nicht erlaubt',
      s2Text:
        'Geben Sie keine Schülerdaten ein, die Sie nicht weitergeben dürfen, versuchen Sie nicht, auf die Daten einer anderen Schule zuzugreifen, teilen Sie private Schüler- oder Familienlinks nicht öffentlich, überlasten oder greifen Sie den Dienst nicht an, verwenden Sie die KI-Werkzeuge nicht, um schädliche, rechtswidrige oder sachfremde Inhalte zu erstellen, und nutzen Sie den Dienst nicht als Schülerin oder Schüler, um Ihre eigenen Schulaufgaben zu erledigen.',
      s3Title: 'Bei Regelverstößen',
      s3Text:
        'Wir können den Zugang sperren, wenn er Schülerinnen und Schüler, Schulen oder den Dienst gefährdet.',
    },
    ferpa: {
      metaDescription:
        'Wie TeacherHubPro Bildungsunterlagen nach FERPA behandelt: wer Zugriff hat und warum sie für nichts anderes verwendet werden.',
      metaTitle: 'FERPA und Bildungsunterlagen von Lernenden',
      title: 'FERPA',
      description: 'Wie TeacherHubPro mit Bildungsunterlagen umgeht.',
      s1Title: 'Bildungsunterlagen',
      s1Text:
        'Noten, Anwesenheit, Aufgaben und Notizen, die Lehrkräfte eingeben, sind Bildungsunterlagen. Wir verarbeiten sie nur, um den Dienst für die Schule oder Lehrkraft bereitzustellen, nach deren Weisung.',
      s2Title: 'Zugriff',
      s2Text:
        'Die Unterlagen sind nur für Benutzer der Schule erreichbar, zu der sie gehören. Familien sehen die bestätigten Noten und die Anwesenheit ihres eigenen Kindes über einen privaten Link.',
      s3Title: 'Keine andere Verwendung',
      s3Text: 'Wir verkaufen keine Bildungsunterlagen und verwenden sie nicht für Werbung.',
    },
    coppa: {
      metaDescription:
        'Wie TeacherHubPro die Daten von Kindern nach COPPA schützt: keine Schülerkonten, nur die nötigen Daten und die Rechte der Eltern.',
      metaTitle: 'Datenschutz für Kinder (COPPA)',
      title: 'Datenschutz für Kinder (COPPA)',
      description: 'Wie TeacherHubPro die Daten von Kindern schützt.',
      s1Title: 'Keine Schülerkonten',
      s1Text:
        'Schülerinnen und Schüler registrieren sich nicht und geben uns keine personenbezogenen Daten direkt. Lehrkräfte, Schulen und Eltern geben die Daten ein, die eine Funktion braucht, und Schülerinnen und Schüler nutzen private Links.',
      s2Title: 'Nur, was nötig ist',
      s2Text:
        'Wir erheben nur, was eine Funktion braucht, senden der KI nur, was eine Aufgabe braucht, und verwenden die Daten von Kindern niemals für Werbung.',
      s3Title: 'Eltern',
      s3Text:
        'Eltern können die Lehrkraft oder Schule ihres Kindes bitten, die Daten ihres Kindes einzusehen oder zu löschen, oder uns über die Kontaktseite schreiben.',
    },
    aiGovernance: {
      metaDescription:
        'Die Regeln für die KI von TeacherHubPro: nur Entwürfe, so wenig Daten wie nötig, keine erfundenen Fakten, Offenheit über KI und ihre Anbieter.',
      metaTitle: 'KI-Governance und verantwortungsvolle KI',
      title: 'KI-Governance',
      description: 'Die Regeln, denen die KI-Funktionen von TeacherHubPro folgen.',
      s1Title: 'Nur Entwürfe',
      s1Text:
        'KI-Noten, Schüleranalysen, Pläne, Vorbereitungspakete und Elternmails sind Entwürfe, bis eine Lehrkraft sie freigibt. Zeugnisse, die Gesamtnote im Notenbuch und Familienportale zeigen nur von der Lehrkraft bestätigte Noten.',
      s2Title: 'Möglichst wenig Daten',
      s2Text:
        'Jede KI-Aufgabe erhält nur die Felder, die sie braucht. Schüleranalysen erhalten Zahlen und Aufgabentitel, keine Namen. Prompts, Schülerarbeiten und personenbezogene Daten werden nicht in Logs geschrieben.',
      s3Title: 'Keine erfundenen Fakten',
      s3Text:
        'Die KI wird angewiesen, keine Noten, Anwesenheiten, Standardcodes, Preise oder Funktionen zu erfinden, und ihre Antworten werden geprüft: Zum Beispiel müssen Standardcodes existieren, und der Website-Chat darf nur echte Preise nennen.',
      s4Title: 'Ehrlich über KI',
      s4Text: 'Der Website-Chat ist ein KI-Assistent und sagt das, wenn er gefragt wird.',
      s5Title: 'Anbieter',
      s5Text:
        'KI-Entwürfe werden mit Claude von Anthropic erstellt; vorgelesene Audioinhalte mit OpenAI. Nach ihren Geschäftsbedingungen nutzt keines der beiden Unternehmen diese Daten zum Training seiner Modelle, und beide löschen sie innerhalb von 30 Tagen, außer sie müssen sie zur Prüfung von Missbrauch oder von Gesetzes wegen länger aufbewahren.',
    },
    trust: {
      metaDescription:
        'Wie TeacherHubPro Schulen, Lehrkräfte, Lernende und Familien schützt: Daten Minderjähriger, getrennte Schulen, Passwörter, KI-Grenzen und Verträge.',
      metaTitle: 'Trust Center: Sicherheit und Datenschutz',
      title: 'Trust Center',
      description:
        'Wie TeacherHubPro Schulen, Lehrkräfte, Schülerinnen und Schüler und Familien schützt.',
      s1Title: 'Für Daten von Minderjährigen gebaut',
      s1Text:
        'Schülerinnen, Schüler und Familien nutzen private Links statt Konten. Die Links sind zufällig, werden nur als Hashes gespeichert, können widerrufen werden und laufen ab.',
      s2Title: 'Trennung nach Schulen',
      s2Text:
        'Jeder Datensatz gehört zu genau einer Schule, und jede Aktion prüft die Schule und die Rolle des Benutzers.',
      s3Title: 'Geheimnisse und Passwörter',
      s3Text:
        'Passwörter werden gehasht; Google-Tokens sind verschlüsselt; Geheimnisse werden nie in Logs geschrieben; der Code wird bei jeder Änderung auf geleakte Geheimnisse geprüft. Verbindungen nutzen TLS 1.3 mit einem Post-Quanten-Schlüsselaustausch (ML-KEM), und gespeicherte Tokens sind mit AES-256 verschlüsselt; beides ist darauf ausgelegt, künftigen Quantencomputern standzuhalten.',
      s4Title: 'KI mit Grenzen',
      s4Text:
        'Die KI entwirft nur, erhält nur, was eine Aufgabe braucht, und wird auf erfundene Fakten geprüft. Siehe die Seite zur KI-Governance.',
      s5Title: 'Vereinbarungen',
      s5Text:
        'Sie brauchen eine Datenschutzvereinbarung für Schülerdaten oder haben eine Sicherheitsfrage für Ihre Schule? Lesen Sie die Datenschutzerklärung oder schreiben Sie an privacy@teacherhubpro.com.',
      whitePaperLink:
        'Whitepaper: Wie TeacherHubPro Schülerdaten schützt und KI sicher einsetzt (PDF, auf Englisch)',
    },
  },
};
