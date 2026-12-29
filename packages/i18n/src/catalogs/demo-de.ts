import type { DemoMessages } from './marketing-types.ts';

// Die Produkttour auf Deutsch.
export const demoDe: DemoMessages = {
  demo: {
    metaTitle: 'TeacherHubPro-Demo: jede Funktion, Schritt für Schritt',
    metaDescription:
      'Eine geführte Tour durch TeacherHubPro mit echten Bildschirmen: Unterrichtspläne, Anwesenheit, Bewerten mit KI, Spiele, Live-Spiele, Elternportale und mehr.',
    title: 'TeacherHubPro Schritt für Schritt entdecken',
    intro:
      'Eine geführte Tour durch die ganze App in {steps} Schritten, mit echten Bildschirmen. Alle Schülerinnen und Schüler, die Sie sehen, sind erfunden.',
    contents: 'Kapitel',
    chapterNumber: 'Kapitel {n}',
    enlarge: 'Screenshot in voller Größe öffnen: {title}',
    youtube: 'Weitere Videos auf unserem YouTube-Kanal',
    player: {
      label: 'Video: {title}',
      fallback: 'Dieser Browser kann das Video nicht abspielen.',
      playVideo: 'Video abspielen',
      play: 'Abspielen',
      pause: 'Pause',
      mute: 'Ton aus',
      unmute: 'Ton an',
      captionsOn: 'Untertitel an',
      captionsOff: 'Untertitel aus',
      speed: 'Tempo: {rate}×',
      pictureInPicture: 'Bild im Bild',
      fullscreen: 'Vollbild',
      exitFullscreen: 'Vollbild verlassen',
      position: 'Position im Video',
      keys: 'Tasten: Leertaste spielt oder pausiert, die Pfeile springen 5 Sekunden, M Ton aus, C Untertitel, F Vollbild.',
      chipLanguages: '{count} Sprachen',
      chipCaptions: 'Untertitel',
      chipRealScreens: 'Echte App-Ansichten',
    },
    madeUp:
      'Alle Namen, Klassen und Noten auf diesen Screenshots sind erfunden. Die KI-Entwürfe hat die KI der App geschrieben, und sie werden so gezeigt, wie sie entstanden sind.',
    video: {
      introTitle: 'TeacherHubPro in zwei Minuten',
      outroTitle: '{days} Tage kostenlos testen',
      fullTitle: 'Die ganze Tour in einem Video',
      fullText: 'Alle {count} Kapitel in {minutes} Minuten. Wählen Sie ein Kapitel, um direkt dorthin zu springen.',
      madeUp: 'Alle gezeigten Schülerinnen und Schüler sind erfunden.',
    },
    // What the films say and show: the overview’s story, then each chapter’s opening question.
    story: {
      clock: '23:47',
      paper1: 'Unterrichtspläne',
      paper2: 'Tests korrigieren',
      paper3: 'Nachrichten von Familien',
      paper4: 'Zeugnisse',
      paper5: 'Montag',
      nightSay:
        'Es ist Sonntagabend. Unterricht planen. Tests korrigieren. Familien warten auf eine Antwort. Und der Montag ist fast da.',
      nightShow: 'Sonntagabend',
      dawnSay:
        'Stellen Sie sich vor: Sie öffnen Ihren Laptop, und Ihre Woche nimmt schon Form an. Das ist TeacherHubPro.',
      dawnShow: 'Was, wenn Ihre Woche schon Form annähme?',
      prepSay: 'Schreiben Sie einen Satz, und der Prep-Agent entwirft Ihre ganze Woche.',
      sentence: 'Brüche am Zahlenstrahl, mit einem Test am Freitag',
      piece1: 'Plan',
      piece2: 'Folien',
      piece3: 'Arbeitsblätter',
      piece4: 'Test',
      piece5: 'Elternbrief',
      prepShow: 'Ein Satz. Die ganze Woche.',
      reviewSay: 'Sie lesen, Sie ändern, und nichts geht hinaus, bevor Sie es freigeben.',
      reviewShow: 'Nichts geht ohne Sie hinaus',
      standardsSay:
        'Sehen Sie Ihr ganzes Jahr auf einer Karte: jeder Standard geplant, unterrichtet, geprüft und gelernt.',
      standardsShow: 'Ihr ganzes Jahr auf einer Karte',
      createSay:
        'Arbeitsblätter, Tests und Bewertungsraster, in Sekunden entworfen für Ihre Klassenstufe und Ihr Thema.',
      createShow: 'In Sekunden fertig',
      lessonSay: 'Machen Sie aus einer Stunde Folien, und alle antworten auf dem eigenen Gerät.',
      lessonShow: 'Alle antworten',
      playSay:
        'Dann wird die Wiederholung zum Spiel. Die Antworten kommen von den Handys, und die ganze Klasse spielt gemeinsam.',
      playShow: 'Die ganze Klasse spielt',
      revealSay: 'Nach jeder Frage zeigt der große Bildschirm die richtige Antwort, und warum.',
      revealShow: 'Die richtige Antwort, und warum',
      gradingSay:
        'Wenn die Arbeiten da sind, schlägt die KI Punkte und Rückmeldung vor. Jede Entscheidung treffen Sie.',
      gradingShow: 'Die KI schlägt vor. Sie entscheiden.',
      skillsSay: 'Sehen Sie, wer weitergehen kann, und wer Sie morgen braucht.',
      skillsShow: 'Sehen Sie, wer Sie braucht',
      familiesSay: 'Familien sehen alles über einen privaten Link, ganz ohne Konto.',
      familiesShow: 'Familien bleiben nah dran',
      languagesSay: 'Und das alles in sieben Sprachen.',
      languagesShow: 'Sieben Sprachen',
      leadersSay: 'Für die Schulleitung: die ganze Schule klar im Blick.',
      leadersShow: 'Ihre ganze Schule im Blick',
      finaleSay:
        'Holen Sie sich Ihre Sonntagabende zurück. Testen Sie TeacherHubPro {days} Tage kostenlos, ohne Karte, auf teacherhubpro.com.',
    },
    hooks: {
      start: 'Was schaffen Sie in Ihrer ersten Minute?',
      classes: 'Wie viele Minuten kostet Sie die Anwesenheit?',
      planning: 'Was, wenn Planen weniger vom Wochenende nähme?',
      assistant: 'Brauchen Sie ein Arbeitsblatt für morgen?',
      presentations: 'Was, wenn alle Hände hochgingen?',
      prep: 'Was, wenn ein Satz Ihre ganze Woche vorbereitete?',
      assignments: 'Ein Stapel Arbeiten zu korrigieren, heute Abend?',
      gradebook: 'Sind am Freitag die Zeugnisse fällig?',
      students: 'Wer braucht Sie morgen am meisten?',
      games: 'Was, wenn Üben sich wie Spielen anfühlte?',
      live: 'Wann hat Ihre Klasse zuletzt über Brüche gejubelt?',
      learning: 'Was, wenn jedes Kind seinen eigenen Weg hätte?',
      families: 'Wissen die Familien, wie die Woche war?',
      substitutes: 'Morgen krank, und nichts ist bereit?',
      connections: 'Nutzen Sie schon Google, Microsoft oder Canva?',
      schools: 'Was passiert wirklich an Ihrer Schule?',
      growth: 'Wer hilft der Lehrkraft beim Wachsen?',
      courses: 'Und wenn ein ganzer Kurs mit einem Titel beginnt?',
    },
    chapters: {
      start: {
        title: 'Erste Schritte',
        intro: 'In einer Minute registriert, und Sie starten mit einer fertigen Beispielklasse.',
      },
      classes: {
        title: 'Klassen, Klassenlisten und Anwesenheit',
        intro:
          'Übernehmen Sie Ihre Schülerinnen und Schüler aus einer Tabelle und erfassen Sie die Anwesenheit in Sekunden.',
      },
      planning: {
        title: 'Unterrichtsplanung',
        intro: 'Wochenpläne nach Common Core und den Standards von Puerto Rico, druckfertig.',
      },
      assistant: {
        title: 'KI-Assistent',
        intro:
          'Arbeitsblätter, Quizze und Bewertungsraster, entworfen für Ihre Klassenstufe und Ihr Thema. Sie bearbeiten und entscheiden.',
      },
      presentations: {
        title: 'Präsentationen',
        intro:
          'Von der KI entworfene Folien, bereit zum Präsentieren oder zum Öffnen in Google Slides, Canva oder OneDrive.',
      },
      prep: {
        title: 'Prep-Agent',
        intro:
          'Aus einem Satz wird eine ganze Woche, und Sie prüfen alles, bevor etwas hinausgeht.',
      },
      assignments: {
        title: 'Aufgaben und Bewerten mit KI',
        intro:
          'Machen Sie aus einer PDF eine Online-Aufgabe, teilen Sie sie per Link und bestätigen Sie die von der KI vorgeschlagenen Noten.',
      },
      gradebook: {
        title: 'Notenbuch und Zeugnisse',
        intro:
          'Gewichtete Kategorien, Halbjahre und Zeugnisse, aus den Noten, die Sie bestätigt haben.',
      },
      students: {
        title: 'Jede Schülerin und jeden Schüler kennen',
        intro:
          'Sehen Sie die Fähigkeiten jedes Kindes, gruppieren Sie die Klasse nach Bedarf und planen Sie Förderung, die Sie freigeben.',
      },
      games: {
        title: 'Lernspiele',
        intro: 'Elf Spielmodi, mit einer Erklärung zu jeder Antwort und Auswertung nach Standards.',
      },
      live: {
        title: 'Live-Spiele im Klassenzimmer',
        intro:
          'Gemeinsam auf der großen Leinwand spielen, während die Klasse auf dem Handy antwortet.',
      },
      learning: {
        title: 'Adaptives Lernen und Schüleranalysen',
        intro: 'Persönliche Lernpfade und frühe Hinweise darauf, wer Hilfe brauchen könnte.',
      },
      families: {
        title: 'Elternportal',
        intro:
          'Familien sehen Noten, Anwesenheit und Neues aus der Schule über einen privaten Link, ganz ohne Konto.',
      },
      substitutes: {
        title: 'Vertretungsmappen',
        intro: 'Alles, was eine Vertretung braucht, mit einem Klick gedruckt.',
      },
      connections: {
        title: 'Verbundene Tools',
        intro: 'Funktioniert mit Google, Microsoft, Canva und dem Kurssystem Ihrer Schule.',
      },
      schools: {
        title: 'Für Schulen und Bezirke',
        intro:
          'Nutzung, Einstellungen, ein Protokoll der KI-Freigaben und Ihre Daten, alles an einem Ort.',
      },
      growth: {
        title: 'Als Lehrkraft wachsen',
        intro:
          'Ein privater Coach und eine Bibliothek, die Lehrkräfte teilen, helfen Ihnen, immer besser zu werden.',
      },
      courses: {
        title: 'Kurse',
        intro:
          'Erstellen Sie einen ganzen Kurs mit Standards, Bildern und Übungsfragen und teilen Sie ihn über einen privaten Link.',
      },
    },
    steps: {
      signup: {
        title: 'Konto erstellen',
        text: 'Registrieren Sie sich mit Ihrer E-Mail-Adresse oder Ihrem Google-Konto. Ihre kostenlose Testphase beginnt sofort, ohne Kreditkarte.',
        alt: 'Die Registrierungsseite von TeacherHubPro mit Feldern für Name, E-Mail und Passwort.',
      },
      commandCenter: {
        title: 'Ihre Kommandozentrale',
        text: 'Jeden Morgen sehen Sie die heutigen Stunden, Arbeiten, die auf eine Bewertung warten, und Schülerinnen und Schüler, die Hilfe brauchen könnten, alles auf einem Bildschirm.',
        alt: 'Die Kommandozentrale mit den heutigen Stunden, zu bewertenden Arbeiten und einem Schüler, der Hilfe brauchen könnte.',
      },
      sampleClass: {
        title: 'Mit einer Beispielklasse ausprobieren',
        text: 'Ein Klick fügt eine Beispielklasse mit erfundenen Schülern, Noten und Anwesenheiten hinzu, damit Sie alles ausprobieren können, bevor Sie Ihre eigenen anlegen. Entfernen Sie sie, wann Sie möchten.',
        alt: 'Die Seite der Beispielklasse mit sechs erfundenen Schülern.',
      },
      trySample: {
        title: 'Ohne Anmeldung ausprobieren',
        text: 'Besucher öffnen mit einem Klick eine Beispielschule, ganz ohne Konto. Eine Leiste zeigt die verbleibende Zeit und die KI-Versuche; E-Mail, Zahlungen und Verbindungen bleiben aus, und nach 24 Stunden wird sie gelöscht.',
        alt: 'Die Startseite einer Beispielschule mit der Leiste für die verbleibende Zeit und die KI-Versuche.',
      },
      rosterImport: {
        title: 'Klassenliste importieren',
        text: 'Laden Sie eine Tabelle mit Vor- und Nachnamen hoch. Schülernummern, Eltern-E-Mails, Fördermaßnahmen und die Sprache der Familie sind optionale Spalten.',
        alt: 'Eine Klassenliste nach dem Import der Schüler aus einer Tabelle.',
      },
      accommodations: {
        title: 'Fördermaßnahmen an einem Ort',
        text: 'Notieren Sie die Fördermaßnahmen jedes Schülers einmal. Sie erscheinen dort, wo sie wichtig sind, etwa in der Vertretungsmappe, und bleiben Ihnen und Ihrer Schule vorbehalten.',
        alt: 'Das Bearbeitungsformular eines Schülers mit ausgefülltem Feld für Fördermaßnahmen.',
      },
      attendance: {
        title: 'Anwesenheit in Sekunden erfassen',
        text: 'Markieren Sie jeden Schüler als anwesend, abwesend, verspätet oder entschuldigt, tragen Sie die Minuten der Verspätung ein und speichern Sie den Tag.',
        alt: 'Die Anwesenheitsliste mit einem Status für jeden Schüler.',
      },
      attendanceReport: {
        title: 'Anwesenheit auf einen Blick',
        text: 'Der Anwesenheitsbericht zeigt für die gewählten Tage die Quote jedes Schülers sowie jede Abwesenheit und jede Verspätung.',
        alt: 'Der Anwesenheitsbericht mit der Anwesenheitsquote jedes Schülers.',
      },
      planner: {
        title: 'Die Woche mit Standards planen',
        text: 'Schreiben Sie Ihren Wochenplan Tag für Tag und wählen Sie Standards aus den offiziellen Listen von Common Core und Puerto Rico. Der Text jedes Codes füllt Ihre Erwartungen aus. Die App erfindet nie einen Standardcode.',
        alt: 'Der Wochenplaner mit geöffneter Auswahl der Standards von Puerto Rico.',
      },
      schoolStandards: {
        title: 'Die KI folgt Ihren Standards',
        text: 'Wählen Sie die Standardliste Ihrer Schule: Common Core, Texas oder Puerto Rico. Die KI entwirft Pläne, Materialien und Spiele nur mit offiziellen Codes aus dieser Liste.',
        alt: 'Das KI-Formular für Unterrichtspläne mit der Standardliste von Puerto Rico.',
      },
      findState: {
        title: 'Die Standards Ihres Bundesstaats finden',
        text: 'Wählen Sie Ihren Bundesstaat und sehen Sie, was zu tun ist. Texas, Washington, New Jersey, Montana und Puerto Rico haben enthaltene Standards. In jedem anderen Staat nutzen Sie US Common Core oder laden eigene Codes hoch.',
        alt: 'Die Einstellungen mit Texas und der enthaltenen Standardliste.',
      },
      ownStandards: {
        title: 'Eigene Standards Ihrer Schule verwenden',
        text: 'Fügen Sie die Liste Ihrer Schule aus Excel ein, etwa ein Religionsprogramm oder die Standards Ihres Bezirks. Jede Zeile wird vor dem Speichern geprüft, und die Liste bleibt nur für Ihre Schule sichtbar.',
        alt: 'Die eigene Standardliste einer Schule, jede Zeile geprüft und bereit zum Speichern.',
      },
      planPrint: {
        title: 'Im Format Ihrer Schule drucken',
        text: 'Drucken Sie Pläne im klassischen Format mit dem Briefkopf Ihrer Schule oder in einem schlichten einseitigen Format.',
        alt: 'Ein Wochenplan, druckfertig im klassischen Format.',
      },
      curriculum: {
        title: 'Den Lehrplan Ihrer Schule hinzufügen',
        text: 'Laden Sie die Stoffverteilungspläne Ihrer Schule hoch oder fügen Sie sie ein. Die KI folgt ihnen beim Entwerfen, damit die Entwürfe zu dem passen, was Ihre Schule unterrichtet.',
        alt: 'Die Seite zum Lehrplan der Schule mit einem einsatzbereiten Stoffverteilungsplan.',
      },
      templates: {
        title: 'Mit einer Vorlage beginnen',
        text: 'Beginnen Sie einen Plan mit einer fertigen Einheit oder einer eigenen und ändern Sie danach, was Sie möchten.',
        alt: 'Die Vorlagenseite mit fertigen Einheiten.',
      },
      assistantForm: {
        title: 'Den KI-Assistenten fragen',
        text: 'Wählen Sie Arbeitsblatt, Quiz oder Unterrichtsplan, dann Fach, Klassenstufe, Thema und Sprache. Mit ESL-Unterstützung entsteht Material auf dem Niveau von Englischlernenden, nach WIDA und den Standards von Puerto Rico.',
        alt: 'Das Formular des KI-Assistenten mit Art, Thema, Klassenstufe und ESL-Unterstützung.',
      },
      assistantResult: {
        title: 'Den Entwurf prüfen',
        text: 'Der Entwurf ist in Sekunden fertig. Kopieren, drucken oder vorlesen lassen, in Canva öffnen oder in OneDrive speichern.',
        alt: 'Ein vom KI-Assistenten entworfenes Arbeitsblatt.',
      },
      assistantSources: {
        title: 'Durch vertrauenswürdige Quellen belegt',
        text: 'Jeder Entwurf ist sofort einsetzbar. Wenn Sie möchten, fügen Sie Links zu vertrauenswürdigen, kindgerechten Websites wie NASA, Smithsonian und National Geographic hinzu, die ihn belegen; was sie nicht bestätigen, wird Ihnen zur Prüfung aufgelistet.',
        alt: 'Ein Arbeitsblatt mit seinen Quellen von vertrauenswürdigen Websites und den zu prüfenden Aussagen.',
      },
      rubric: {
        title: 'Bewertungsraster erstellen',
        text: 'Beginnen Sie ein Bewertungsraster von Grund auf oder lassen Sie die KI eines entwerfen, und bearbeiten Sie dann jedes Kriterium und jede Stufe. Damit bewerten Sie schriftliche Antworten.',
        alt: 'Ein Bewertungsraster mit Kriterien und Stufen, bereit zur Bearbeitung.',
      },
      presentation: {
        title: 'Eine Präsentation entwerfen',
        text: 'Geben Sie ein Thema und die Anzahl der Folien an, wählen Sie ein Design und bearbeiten Sie jede Folie, bevor Sie präsentieren.',
        alt: 'Eine von der KI entworfene Präsentation, geöffnet im Folieneditor.',
      },
      presentationActivity: {
        title: 'Aktivitätsfolien',
        text: 'Die KI fügt einen Einstieg und einen Schnellcheck hinzu. Machen Sie aus jeder Folie eine Umfrage, Wortwolke, freie Antwort, Zeichnung, einen Schnellcheck oder eine Selbsteinschätzung, und bearbeiten Sie Frage und Antwortmöglichkeiten.',
        alt: 'Eine Folie mit einem Schnellcheck: eine Frage und Antwortmöglichkeiten mit Buchstaben, im Folieneditor.',
      },
      presentationLive: {
        title: 'Live präsentieren',
        text: 'Die Schüler treten mit einer PIN auf ihrem eigenen Gerät bei und antworten, während Sie präsentieren: Umfragen, Wortwolken, Zeichnungen und Schnellchecks. Sie entscheiden, wann die Antworten geschlossen und die Ergebnisse gezeigt werden. Namen erscheinen nur auf dem großen Bildschirm, wenn Sie sie einschalten.',
        alt: 'Der Live-Unterrichtsbildschirm der Lehrkraft mit den Antworten der Klasse auf einen Schnellcheck.',
      },
      lessonSummary: {
        title: 'Was hat meine Klasse nicht verstanden?',
        text: 'Nach einem Live-Unterricht liest die KI die Antworten und entwirft, was die Klasse anscheinend nicht verstanden hat, mit Belegen und einer Idee, wie Sie es noch einmal erklären können. Sie sieht die Schüler nur als Nummern; Sie sehen ihre Vornamen. Ein privater Entwurf, nie eine Note.',
        alt: 'Der KI-Entwurf, was eine Klasse in einem Live-Unterricht nicht verstanden hat, mit den Vornamen der Schüler neben jedem Punkt.',
      },
      presentationExport: {
        title: 'Überall präsentieren',
        text: 'Präsentieren Sie im Browser, laden Sie PowerPoint herunter, senden Sie sie an Google Classroom und Slides, öffnen Sie sie in Canva oder speichern Sie sie in OneDrive.',
        alt: 'Die Optionen einer Präsentation zum Senden an Google Classroom, Canva und OneDrive.',
      },
      prepStart: {
        title: 'Ein Satz, eine ganze Woche',
        text: 'Schreiben Sie, was Sie diese Woche unterrichten. Der Prep-Agent entwirft für jeden Tag Plan, Folien und Arbeitsblätter, dazu ein Freitagsquiz und eine Nachricht an die Familien.',
        alt: 'Das Formular des Prep-Agents mit einem Satz, der die Woche beschreibt.',
      },
      prepReview: {
        title: 'Sie prüfen, bevor etwas hinausgeht',
        text: 'Lesen Sie jeden Teil, behalten oder verwerfen Sie ihn und bearbeiten Sie die E-Mail an die Familien. Nichts wird veröffentlicht oder gesendet, bevor Sie es sagen.',
        alt: 'Die Prüfansicht des Prep-Agents mit Wochenplan, Arbeitsblättern, Quiz und E-Mail an die Familien.',
      },
      assignmentList: {
        title: 'Alle Aufgaben an einem Ort',
        text: 'Aufgaben im Menü listet die Aufgaben jeder Klasse mit Abgabedatum, ob die Schüler sie schon sehen und wer sie abgegeben hat. Erstellen Sie oben eine neue und fügen Sie gleich ihre Fragen hinzu.',
        alt: 'Die Aufgabenseite einer Klasse: ein Formular für eine neue Aufgabe über der Liste der Aufgaben mit Daten und Abgaben.',
      },
      pdfImport: {
        title: 'Aus einer PDF eine Online-Aufgabe machen',
        text: 'Laden Sie ein Arbeitsblatt oder einen Test als PDF hoch. Die KI überträgt die Fragen in einen Editor, in dem Sie jede vor dem Speichern prüfen.',
        alt: 'Aus einer PDF importierte Fragen, bereit zum Prüfen und Speichern.',
      },
      studentLinks: {
        title: 'Mit Schülerlinks teilen',
        text: 'Jeder Schüler erhält einen privaten Link: keine Konten oder Passwörter zu verwalten. Sie können einen Link jederzeit ersetzen oder deaktivieren.',
        alt: 'Die Seite der Schülerlinks mit einem Link für jeden Schüler.',
      },
      studentAnswer: {
        title: 'Antworten auf jedem Gerät',
        text: 'Die Schüler öffnen ihren Link auf Handy, Tablet oder Computer, antworten und geben ab. Fragen können vorgelesen werden.',
        alt: 'Ein Schüler beantwortet eine Aufgabe auf dem Handy.',
      },
      aiGrading: {
        title: 'Die KI schlägt vor, Sie entscheiden',
        text: 'Auswahlfragen bewerten sich selbst. Bei schriftlichen Antworten schlägt die KI Punkte und Feedback vor, und nichts zählt, bevor Sie es bestätigen oder ändern.',
        alt: 'Die Antwort eines Schülers mit einer von der KI vorgeschlagenen Punktzahl, die auf die Bestätigung der Lehrkraft wartet.',
      },
      gradebook: {
        title: 'Ein Notenbuch, das aufgeht',
        text: 'Gewichtete Kategorien, die Gesamtnote jedes Schülers und nur die Noten, die Sie bestätigt haben.',
        alt: 'Das Notenbuch mit Kategorien und der Gesamtnote jedes Schülers.',
      },
      reportCards: {
        title: 'Zeugnisse in Minuten',
        text: 'Fügen Sie für jeden Schüler einen Kommentar hinzu und laden Sie die Zeugnisse als PDF herunter, einzeln oder für die ganze Klasse.',
        alt: 'Zeugnisse mit Noten nach Kategorie und einem Kommentar der Lehrkraft.',
      },
      gameBuilder: {
        title: 'Ein Spiel in Minuten erstellen',
        text: 'Schreiben Sie eigene Fragen oder lassen Sie die KI sie entwerfen, und wählen Sie dann aus elf Modi wie Quiz, Gegen die Zeit, Zuordnen, Memory und Kreuzworträtsel.',
        alt: 'Der Spieleditor mit Fragekarten.',
      },
      sortGroups: {
        title: 'In Gruppen sortieren',
        text: 'Die Schüler ordnen jedes Element seiner Gruppe zu: allein, als Hausaufgabe oder live, wobei alle auf dem Handy die Gruppe jedes Elements antippen. Danach können sie nur die verpassten Gruppen üben.',
        alt: 'Der Spiel-Editor in In Gruppen sortieren: die Gruppe „Mehr als 1/2“ mit drei Brüchen.',
      },
      questionTypes: {
        title: 'Fragen zum Eintippen, Schieberegler und Umfragen',
        text: 'Neben Multiple Choice können Schüler die Antwort eintippen (Akzente und Großschreibung spielen keine Rolle), auf einem Schieberegler eine Zahl wählen und Punkte bekommen, wenn sie nah dran sind, oder in einer Umfrage ohne Punkte abstimmen. Nach einem Live-Spiel sehen Sie, was eingetippt wurde, ohne Namen.',
        alt: 'Eine Fragekarte als Schieberegler, mit Bereich, richtiger Zahl und Toleranz.',
      },
      gameReview: {
        title: 'Die Klasse versteht, warum',
        text: 'Nach einer Runde sehen die Schüler die verpassten Fragen mit der richtigen Antwort und einer kurzen Erklärung, warum sie stimmt.',
        alt: 'Der Rückblick eines Schülers nach einem Spiel, mit den richtigen Antworten und Erklärungen.',
      },
      practiseMistakes: {
        title: 'Nur die Fehler üben',
        text: 'Nach einer Runde tippen Schüler auf „Meine Fehler üben“ und spielen nur diese Fragen erneut, bis alles stimmt. Üben ändert nie eine Note oder Punktzahl. Das geht auch nach Live-Spielen.',
        alt: 'Die Übungsrunde eines Schülers nur mit den falsch beantworteten Fragen.',
      },
      homework: {
        title: 'Spiele als Hausaufgabe',
        text: 'Geben Sie jedes Klassenspiel mit Abgabedatum als Hausaufgabe auf. Die Schüler spielen es in Ruhe über ihren Link, so oft sie möchten; Familien sehen es im Portal. Sie sehen, wer fertig, verspätet oder noch nicht begonnen hat, das beste Ergebnis jedes Schülers und die am häufigsten falsch beantworteten Fragen. Die Bewertung bleibt aus, solange Sie sie nicht einschalten.',
        alt: 'Die Fortschrittsseite einer Hausaufgabe: Schüler, die fertig sind oder noch nicht begonnen haben, beste Ergebnisse und die häufigsten Fehler.',
      },
      aiExplanations: {
        title: 'Erklärungen, für Sie geschrieben',
        text: 'Ein Klick, und die KI schreibt ein kurzes „Warum“ für jede Karte, die noch keines hat. Sie lesen und bearbeiten alles vor dem Speichern.',
        alt: 'Von der KI geschriebene Erklärungen, bereit zur Prüfung durch die Lehrkraft.',
      },
      coverage: {
        title: 'Sehen, welche Standards Sie abgedeckt haben',
        text: 'Der Bericht zur Abdeckung der Standards zeigt, wie die Klasse bei jedem markierten Standard abgeschnitten hat, und mit einem Klick wiederholen Sie, was mehr Übung braucht.',
        alt: 'Der Bericht zur Abdeckung der Standards für eine Klasse.',
      },
      presentationStandards: {
        title: 'Auch Folien zählen zur Planung',
        text: 'Wählen Sie die Klassen und die Standards einer Präsentation, und sie erscheinen auf der Lehrplankarte jeder Klasse als geplant. Nichts gilt als unterrichtet, bis Sie es sagen.',
        alt: 'Die Klassen und Standards einer Präsentation, aus der offiziellen Liste gewählt.',
      },
      curriculumMap: {
        title: 'Das ganze Jahr auf einer Karte',
        text: 'Alle Standards der Klassenstufe: geplant, unterrichtet, geprüft und gelernt. Sie markieren mit einem Tipp, was Sie unterrichtet haben, und die Schulleitung legt für jeden Standard den Monat fest und sieht, wie viele Klassen bei jedem Schritt sind.',
        alt: 'Die Lehrplankarte einer Klasse mit geplanten, unterrichteten, geprüften und gelernten Standards.',
      },
      liveLobby: {
        title: 'Ein Live-Spiel starten',
        text: 'Zeigen Sie das Spiel auf der großen Leinwand. Die Schüler scannen den QR-Code oder geben eine 6-stellige PIN ein und tippen auf ihren Namen aus Ihrer Klassenliste. Von der eigenen Seite aus genügt ein Tippen.',
        alt: 'Die Lobby des Live-Spiels mit QR-Code, PIN und den beigetretenen Schülern.',
      },
      livePlayer: {
        title: 'Gespielt wird auf dem Handy',
        text: 'Jeder Schüler antwortet auf dem eigenen Gerät, gegen die Uhr, mit Punkten für Tempo und Serien.',
        alt: 'Ein Schüler beantwortet eine Frage im Live-Spiel auf dem Handy.',
      },
      liveSupports: {
        title: 'Die Hilfen spielen mit',
        text: 'Die Hilfen eines Kindes begleiten es ins Spiel: gut lesbare Schrift, vorgelesene Fragen, ein Taschenrechner und bei mehr Zeitbedarf die vollen Tempopunkte. Zu sehen sind sie nur auf dem eigenen Gerät.',
        alt: 'Eine Live-Spielfrage auf dem Handy eines Kindes, mit Vorlesetaste und gut lesbarer Schrift.',
      },
      liveReveal: {
        title: 'Auflösen, erklären, weiterspielen',
        text: 'Nach jeder Frage zeigt die große Leinwand die richtige Antwort, wie die Klasse geantwortet hat und warum, danach die Bestenliste.',
        alt: 'Die große Leinwand mit der richtigen Antwort, den Antworten der Klasse und der Erklärung.',
      },
      liveTeams: {
        title: 'In Teams spielen',
        text: 'Teilen Sie die Klasse in 2 bis 6 Farbteams. Jedes Team erhält den Durchschnitt seiner Spieler, also kann auch ein kleines Team gewinnen.',
        alt: 'Der große Bildschirm mit den Farbteams, geordnet nach ihrem Punktedurchschnitt.',
      },
      learningPath: {
        title: 'Persönliche Lernpfade',
        text: 'Entwerfen Sie eine kurze Lektionsreihe für einen Schüler zu genau dem Thema, das er braucht. Sie bearbeiten sie und weisen sie dann seinem Link zu.',
        alt: 'Ein für einen Schüler entworfener Lernpfad, geöffnet im Editor.',
      },
      studentLesson: {
        title: 'Lektionen im eigenen Tempo',
        text: 'Der Schüler liest jede Lektion, beantwortet eine kurze Lernkontrolle und sieht sein Ergebnis. Sie sehen seinen Fortschritt.',
        alt: 'Ein Schüler arbeitet auf dem Handy eine Lektion durch.',
      },
      insights: {
        title: 'Wissen, wer Hilfe brauchen könnte',
        text: 'Die Seite jedes Schülers bündelt Noten, Anwesenheit und Notizen. Eine KI-Zusammenfassung schlägt nächste Schritte vor, die Sie abwägen können.',
        alt: 'Die Seite eines Schülers mit Noten, Anwesenheit und einer KI-Zusammenfassung.',
      },
      announcements: {
        title: 'Neuigkeiten für Familien veröffentlichen',
        text: 'Veröffentlichen Sie eine Ankündigung für die ganze Schule oder für eine Klasse. Familien lesen sie in ihrem Portal, und Sie können jeder Familie auch eine einzige E-Mail in ihrer Sprache senden.',
        alt: 'Die Seite mit Ankündigungen und einem Ausflug für die ganze Schule.',
      },
      schoolCalendar: {
        title: 'Ein Schulkalender für Familien',
        text: 'Tragen Sie schulfreie Tage und Veranstaltungen ein. Familien sehen die nächsten 90 Tage in ihrem Portal und können den Kalender zu ihrem Handy hinzufügen.',
        alt: 'Der Schulkalender mit einem schulfreien Tag und einem Familienabend.',
      },
      lunchMenu: {
        title: 'Der Speiseplan der Woche',
        text: 'Tragen Sie das Essen jedes Tages mit Hinweisen zu Allergien ein, kopieren Sie die letzte Woche, um Zeit zu sparen, oder laden Sie den Monatsplan als PDF hoch. Familien sehen diese und die nächste Woche in ihrem Portal.',
        alt: 'Der Speiseplan mit einer Woche Mittagessen und Hinweisen zu Allergien.',
      },
      familyForms: {
        title: 'Formulare, die Familien zurückschicken',
        text: 'Veröffentlichen Sie Schulordnung, Formulare und Einverständniserklärungen. Familien laden sie herunter und schicken unterschriebene Kopien vom Handy zurück; Sie genehmigen jede oder erbitten Änderungen, und jedes Öffnen wird protokolliert.',
        alt: 'Die Rücklaufliste mit dem Status jedes Kindes für eine Einverständniserklärung.',
      },
      familyConsent: {
        title: 'Einverständnis der Familien mit getippter Unterschrift',
        text: 'Bitten Sie Familien um ein Ja oder Nein: ein Ausflug, Fotos oder die Nutzung von Schülerdaten und KI-Werkzeugen. Familien unterschreiben im Portal, indem sie ihren Namen eingeben; Sie sehen, wer geantwortet hat, erinnern die übrigen und laden das Protokoll herunter. Ihre Schule kann auch eine Zustimmung verlangen, bevor sich Schülerlinks öffnen oder bevor KI mit den Arbeiten eines Kindes arbeitet.',
        alt: 'Die Antworten auf eine Foto-Einverständnisanfrage mit der Antwort und Unterschrift jeder Familie.',
      },
      progressReports: {
        title: 'Fortschrittsberichte, die Familien unterschreiben',
        text: 'Senden Sie jeder Familie mit einem Klick eine Kopie des Zeugnisses ihres Kindes: von Ihnen bestätigte Noten, Anwesenheit und Ihr Kommentar, so wie sie an diesem Tag waren. Die Familien lesen es im Portal und bestätigen mit ihrer Unterschrift, dass sie es gelesen haben; Sie sehen, wer unterschrieben hat, erinnern die übrigen mit einem neuen Link und laden den Nachweis herunter.',
        alt: 'Ein Versand von Fortschrittsberichten, bei dem die Familie jedes Kindes als unterschrieben oder ausstehend markiert ist.',
      },
      pickupList: {
        title: 'Kontakte und Abholliste',
        text: 'Hinterlegen Sie Eltern und Notfallkontakte jedes Kindes und drucken Sie, wer es abholen darf. Familien prüfen ihre Angaben im Portal, mit teilweise verborgenen Nummern.',
        alt: 'Eine druckbare Abholliste: wer jedes Kind abholen darf und wen man im Notfall anruft.',
      },
      familyMessages: {
        title: 'Nachrichten mit Familien',
        text: 'Familien schreiben der Lehrkraft ihres Kindes über ihr Portal, und die Lehrkraft antwortet in der App. Die E-Mail sagt nur, dass eine Nachricht wartet, nie, was darin steht.',
        alt: 'Ein Gespräch zwischen einer Familie und der Lehrkraft, mit dem Antwortfeld.',
      },
      parentPortal: {
        title: 'Familien auf dem Laufenden halten',
        text: 'Familien öffnen einen privaten Link und sehen bestätigte Noten und die Anwesenheit. Wöchentliche Nachrichten vom Prep-Agent können jede Familie in ihrer eigenen Sprache erreichen.',
        alt: 'Das Elternportal auf dem Handy mit Noten und Anwesenheit.',
      },
      subPacket: {
        title: 'Bereit für die Vertretung',
        text: 'Die Vertretungsmappe bündelt Stundenplan, Klassenliste, Pläne, Abläufe und Kontakte, druckfertig.',
        alt: 'Eine Vertretungsmappe mit Stundenplan, Klassenliste und Abläufen.',
      },
      integrations: {
        title: 'Ihre Tools verbinden',
        text: 'Verbinden Sie Google Classroom, Google Drive, Microsoft OneDrive und Teams, Canva und Ihren Kalender. Sie entscheiden, was geteilt wird, Tool für Tool.',
        alt: 'Die Seite Verbundene Tools mit Google, Microsoft und Canva.',
      },
      schoolSystems: {
        title: 'Das Kurssystem Ihrer Schule',
        text: 'Schulen können TeacherHubPro über den Standard LTI 1.3 in Canvas, Schoology, Moodle und D2L Brightspace öffnen und bestätigte Noten zurücksenden. Auf Anfrage verfügbar.',
        alt: 'Der Bereich für Schulsysteme unter Verbundene Tools.',
      },
      schoolOverview: {
        title: 'Die Schulübersicht',
        text: 'Die Schulleitung sieht, wie jede Lehrkraft die App nutzt, und kann KI-Funktionen und Schülerhinweise für die ganze Schule ein- oder ausschalten.',
        alt: 'Die Schulübersicht mit der Nutzung je Lehrkraft und schulweiten Schaltern.',
      },
      applyForm: {
        title: 'Die Online-Anmeldung',
        text: 'Familien melden sich über einen Link auf Ihrer Website an. Das Formular zeigt oben Logo und Namen Ihrer Schule, bedankt sich in der Sprache der Familie und funktioniert auf jedem Handy.',
        alt: 'Die Online-Anmeldung auf einem Handy, mit Logo und Namen der Schule oben.',
      },
      admissions: {
        title: 'Online-Anmeldungen',
        text: 'Teilen Sie einen Link, und Familien melden sich online in ihrer Sprache an: Eltern, Adresse und jedes Kind. Sie prüfen jede Anmeldung, machen Notizen, die die Familie nie sieht, und nehmen an oder lehnen ab.',
        alt: 'Eine Anmeldung mit dem Kind, den Eltern sowie Status und Notizen der Schule.',
      },
      schoolUsers: {
        title: 'Die Nutzer Ihrer Schule verwalten',
        text: 'Geben Sie Lehrkräften und Administratoren die passende Rolle und übertragen Sie eine Klasse an eine andere Lehrkraft, wenn jemand die Schule verlässt.',
        alt: 'Die Seite der Schulnutzer mit Rollen.',
      },
      approvals: {
        title: 'Ein Protokoll jeder KI-Freigabe',
        text: 'KI-Inhalte erreichen Schüler und Familien erst, nachdem eine Lehrkraft sie freigegeben hat. Das Freigabeprotokoll zeigt, wer was wann freigegeben hat, ohne Schülernamen oder Noten.',
        alt: 'Das Freigabeprotokoll mit den Freigaben der Lehrkräfte.',
      },
      dataExport: {
        title: 'Ihre Daten bleiben Ihre',
        text: 'Laden Sie jederzeit alle Daten Ihrer Schule herunter oder löschen Sie die Schule und ihre Daten selbst.',
        alt: 'Die Einstellungsseite mit Download und Löschung der Schuldaten.',
      },
      languages: {
        title: 'Sieben Sprachen',
        text: 'Nutzen Sie die App auf Englisch, Spanisch, Französisch, Portugiesisch, Deutsch, Italienisch oder Chinesisch. Die KI schreibt in der Sprache, die Sie wählen.',
        alt: 'Die Einstellungsseite mit der Sprachauswahl.',
      },
      questionStandards: {
        title: 'Standards an jeder Frage',
        text: 'Ordnen Sie jeder Frage die Standards zu, die sie prüft. Die KI schlägt sie vor, Sie geben frei.',
        alt: 'Ein Fragen-Editor mit Standards an jeder Frage.',
      },
      skillGroups: {
        title: 'Sehen, wer was braucht',
        text: 'Bestätigte Noten geben jedem Kind eine Stufe für jeden Standard. Der Klassen-Überblick gruppiert die Klasse in neu erklären, üben und beherrscht, mit den Belegen.',
        alt: 'Die Fähigkeiten-Seite einer Klasse mit Gruppen nach Stufe für jeden Standard.',
      },
      supportPlan: {
        title: 'Förderpläne für jede Gruppe',
        text: 'Für jede Gruppe entwirft die KI einen Förderplan mit Aktivitäten und Minuten, ohne Namen. Sie bearbeiten und geben ihn frei und erstellen dann das Arbeitsblatt oder Spiel.',
        alt: 'Ein KI-Entwurf eines Förderplans mit Ziel und zeitlich geplanten Aktivitäten.',
      },
      followUp: {
        title: 'Prüfen, ob es gewirkt hat',
        text: 'Eine Folgeprüfung zeigt das Ergebnis jedes Kindes vor und nach dem Plan. Sie tragen das Ergebnis ein, und die Kommandozentrale zählt die gesparte Zeit.',
        alt: 'Die Folgeprüfung eines Förderplans mit Ergebnissen vorher und nachher.',
      },
      learningProfile: {
        title: 'Ein Profil für jedes Kind',
        text: 'Das Lernprofil jedes Kindes zeigt Stärken, Fortschritt, Förderverlauf und Hilfen, nur aus bestätigten Noten.',
        alt: 'Das Lernprofil eines Kindes mit Stärken und Fortschritt.',
      },
      learningSupports: {
        title: 'Hilfen statt Etiketten',
        text: 'Kreuzen Sie an, was ein Kind braucht, nie ein Etikett. Seine Seiten öffnen sich dann mit Werkzeugen wie gut lesbarer Schrift, einer Frage nach der anderen und Vorlesen.',
        alt: 'Die Hilfen eines Kindes, nach Bereich angekreuzt.',
      },
      observations: {
        title: 'Erkennen, was sich wiederholt',
        text: 'Halten Sie mit wenigen Klicks fest, was Sie sehen, nie eine Diagnose. TeacherHubPro zeigt das Muster über die Zeit, schlägt Hilfen vor, und jeder Eintrag bleibt nur für Sie sichtbar.',
        alt: 'Das Beobachtungsprotokoll einer Lehrkraft mit Wochendiagramm und Hilfen zum Ausprobieren.',
      },
      adaptedAssignment: {
        title: 'Angepasste Aufgaben',
        text: 'Lassen Sie eine Fassung einer Aufgabe für ausgewählte Kinder erstellen. Sie sehen sie unter demselben Titel, ohne Etikett. Leichter zugänglich, nie leichter zu bestehen.',
        alt: 'Eine Aufgabe mit einer angepassten Fassung für ausgewählte Kinder.',
      },
      adaptedGame: {
        title: 'Angepasste Spiele',
        text: 'Ausgewählte Kinder spielen ihre eigene Fassung eines Spiels als Hausaufgabe, ohne Etikett, und ihre richtigen Antworten zählen weiterhin.',
        alt: 'Ein Spiel mit einer angepassten Fassung für ausgewählte Kinder.',
      },
      studyHelper: {
        title: 'Eine Lernhilfe für Kinder',
        text: 'Wenn Sie sie einschalten, fragen Kinder über ihren eigenen Link eine Lernhilfe zu den Themen ihrer Klasse. Sie bleibt beim Thema, und Sie können jedes Gespräch lesen.',
        alt: 'Ein Kind fragt die Lernhilfe auf dem Handy zu Brüchen.',
      },
      projects: {
        title: 'Projekte aus dem echten Leben',
        text: 'Die KI entwirft ein lebensnahes Projekt mit Bewertungsraster. Sie bearbeiten und vergeben es, und bei der Abgabe schlägt die KI eine Note vor, die Sie bestätigen.',
        alt: 'Ein Projektentwurf mit Tagen, Aufgaben und Bewertungsraster.',
      },
      familyCards: {
        title: 'Lernkarten für Familien',
        text: 'Die KI entwirft eine Karte, die eine Fähigkeit in der Sprache der Familie erklärt. Familien sehen sie erst, wenn Sie sie geprüft und geteilt haben.',
        alt: 'Das Handy einer Familie mit einer Karte zu einer Fähigkeit, die ihr Kind lernt.',
      },
      familySupports: {
        title: 'Familien sehen, was hilft',
        text: 'Wählen Sie, welche Hilfen eine Familie sieht. Ihr Portal erklärt, was jede in der Schule bewirkt, mit einer einfachen Idee für zu Hause. Sie können das Teilen jederzeit beenden.',
        alt: 'Das Handy einer Familie zeigt, was ihrem Kind in der Schule und zu Hause hilft.',
      },
      schoolLearning: {
        title: 'Lernen in der ganzen Schule',
        text: 'Die Schulleitung sieht die Fähigkeitsstufen aller Klassen aus bestätigten Ergebnissen, ohne Namen, und wie sie sich verändert haben.',
        alt: 'Das Lern-Dashboard der Schule mit Fähigkeitsstufen nach Klasse.',
      },
      impactReport: {
        title: 'Geprüfte Wirkungsberichte',
        text: 'Berichte nur aus bestätigten Daten vergleichen vorher und währenddessen und werden als versiegelter Link veröffentlicht, den Sie teilen oder abschalten können.',
        alt: 'Ein geprüfter Wirkungsbericht, der vorher und währenddessen vergleicht.',
      },
      privacyCenter: {
        title: 'Das Datenschutz-Center',
        text: 'Sehen Sie, wie lange Daten aufbewahrt werden und wer welche Schülerakte geöffnet hat. Die Schulleitung sieht das Lernen der Schule, öffnet aber keine Akten außerhalb eigener Klassen.',
        alt: 'Das Datenschutz-Center mit Aufbewahrung und Zugriffsprotokoll.',
      },
      pilot: {
        title: 'Ein strukturiertes Pilotprojekt',
        text: 'Richten Sie ein Pilotprojekt mit Zielen wie Anwesenheit oder gesparten Stunden ein. Eine Live-Ansicht verfolgt sie, und Abschließen friert den Bericht ein.',
        alt: 'Ein Pilotprojekt der Schule mit Zielen und dem bisherigen Stand.',
      },
      growthCoach: {
        title: 'Ihr privater Coach',
        text: 'Setzen Sie Ziele und reflektieren Sie Ihren Unterricht, und der Coach schlägt Ideen zum Ausprobieren vor. Er ist privat: nur Sie sehen ihn.',
        alt: 'Der Coach einer Lehrkraft mit einem Ziel und Ideen zum Ausprobieren.',
      },
      sharedLibrary: {
        title: 'Mit anderen Lehrkräften teilen',
        text: 'Teilen Sie Bewertungsraster und Pläne mit Ihrer Schule oder allen Lehrkräften. Geteiltes wird zuerst geprüft, und Sie können übernehmen, was andere teilen.',
        alt: 'Die gemeinsame Bibliothek mit Bewertungsrastern und Plänen von Lehrkräften.',
      },
      courseOutline: {
        title: 'Ein ganzer Kurs aus einem Titel',
        text:
          'Geben Sie einen Titel ein und wählen Sie Fach und Klassenstufe. Die KI schlägt Einheiten und Lektionen mit Standards aus Ihrer Liste vor, und Sie ändern, was Sie möchten.',
        alt: 'Ein Kurs mit seinen Einheiten und Lektionen, jede mit ihren Standards.',
      },
      courseLesson: {
        title: 'Lektionen, die schon Bilder haben',
        text:
          'Die KI schreibt den Lesetext, eine Illustration und Übungsfragen. Machen Sie ein neues Bild mit KI, zeichnen Sie ein Diagramm oder laden Sie Ihr eigenes hoch. Die Lernenden sehen nichts, bis Sie sagen, dass die Lektion fertig ist.',
        alt:
          'Eine Kurslektion im Editor, mit einer von der KI gemachten Illustration und den Knöpfen zum Ändern.',
      },
      courseStudent: {
        title: 'Lernende öffnen den Kurs über einen privaten Link',
        text:
          'Sie lesen, sehen die Bilder an und beantworten Übungsfragen auf jedem Gerät, ohne Konto. Sie als Lehrkraft sehen, wer jede Lektion beendet hat.',
        alt: 'Eine Kurslektion mit einer Illustration auf dem Handy eines Kindes.',
      },
    },
  },
};
