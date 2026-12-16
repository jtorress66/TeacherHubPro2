import type { GamesGuideMessages } from './marketing-types.ts';

// Der Spieleleitfaden (/help/games) und seine einseitige Übersicht, auf Deutsch.
export const gamesGuideDe: GamesGuideMessages = {
  gamesGuide: {
    metaTitle: 'Spieleleitfaden: So funktionieren die Spiele von TeacherHubPro',
    metaDescription:
      'Schritt für Schritt: ein Spiel erstellen, Schüler selbstständig spielen lassen, ein Live-Spiel mit Teams leiten, Fehler üben, Hausaufgaben aufgeben und entscheiden, was als Note zählt.',
    title: 'So funktionieren die Spiele',
    intro:
      'Alles über die Spiele von TeacherHubPro an einem Ort, Schritt für Schritt. Beginnen Sie mit dem Überblick und springen Sie dann zu dem Teil, den Sie brauchen.',
    contents: 'Auf dieser Seite',
    summaryLink: 'Einseitige Übersicht zum Ausdrucken',
    watchTour: 'Die Spiele-Tour ansehen',
    helpLink: 'Spieleleitfaden: So funktionieren die Spiele, Schritt für Schritt',
    appLink: 'So funktionieren die Spiele',

    bigPictureTitle: 'Der Überblick',
    bigPicture1:
      'Ein Spiel ist eine Reihe von Fragen oder Karten, die Sie einmal schreiben oder die die KI für Sie zum Prüfen schreibt. Ordnen Sie es einer Ihrer Klassen zu, damit deren Schüler es spielen können.',
    bigPicture2: 'Dasselbe Spiel lässt sich auf drei Arten nutzen:',
    way_own:
      'Selbstständig: Jeder Schüler öffnet seinen persönlichen Link (ohne Konto, ohne Passwort) und spielt, wann und so oft er möchte.',
    way_live:
      'Live im Unterricht: Sie zeigen eine PIN an der Tafel, die Schüler treten mit dem Handy bei und alle beantworten gleichzeitig dieselbe Frage, allein oder in Teams.',
    way_homework:
      'Als Hausaufgabe: Sie wählen ein Abgabedatum, die Schüler spielen über ihren Link, und Sie sehen, wer fertig ist, wer zu spät ist und welche Fragen am häufigsten falsch waren.',
    bigPicture3:
      'Ein Spiel ist Übung, bis Sie etwas anderes entscheiden: Nichts gelangt ins Notenbuch, solange Sie die Bewertung nicht einschalten und die Ergebnisse bestätigen. Übungsrunden zählen nie.',

    modesTitle: 'Die 11 Spielmodi',
    modesIntro:
      'Der Modus bestimmt, was die Schüler tun. Was Sie schreiben, bestimmt, welche Modi passen: Fragen, Aussagen, Sätze, Begriffe und Definitionen, Schritte oder Gruppen.',
    modeCol: 'Modus',
    doesCol: 'Was die Schüler tun',
    writeCol: 'Was Sie schreiben',
    practiseCol: 'Meine Fehler üben',
    liveCol: 'Live im Unterricht',
    yes: 'Ja',
    no: 'Nein',
    mode_quiz:
      'Jede Frage beantworten: eine Option wählen, die Antwort eintippen, auf eine Zahl schieben oder in einer Umfrage abstimmen.',
    mode_time_attack: 'Dieselben Fragen gegen eine 60-Sekunden-Uhr.',
    mode_true_false: 'Entscheiden, ob jede Aussage wahr oder falsch ist.',
    mode_fill_blanks: 'Das fehlende Wort in jedem Satz eintippen.',
    mode_flashcards: 'Jede Karte umdrehen und sagen, ob man sie wusste.',
    mode_matching: 'Jeden Begriff seiner Definition zuordnen.',
    mode_memory: 'Karten paarweise umdrehen, um jeden Begriff und seine Definition zu finden.',
    mode_word_search: 'Die Begriffe finden, die in einem Buchstabengitter versteckt sind.',
    mode_crossword: 'Ein Kreuzworträtsel anhand der Definitionen ausfüllen.',
    mode_sequence: 'Die Schritte in die richtige Reihenfolge bringen.',
    mode_drag_drop: 'Jedes Element seiner Gruppe zuordnen.',
    modesAll:
      'Wählen Sie „Alle Modi (die Schülerin / der Schüler wählt)“, dann wählen die Schüler jeden Modus, der zu Ihrem Inhalt passt. Ein Spiel mit Begriffen und Definitionen lässt sich so auch als Quiz spielen.',

    makeTitle: 'Ein Spiel erstellen',
    make1:
      'Öffnen Sie Spiele. Geben Sie unter „Spiel erstellen“ einen Titel ein und wählen Sie Modus und Klasse.',
    make2:
      'Schreiben Sie die Karten: eine Frage, Aussage, einen Satz, Begriff, Schritt oder eine Gruppe pro Karte. Oder wählen Sie „Als Text bearbeiten“ und fügen Sie eine pro Zeile ein.',
    make3:
      'Oder lassen Sie die KI schreiben: Geben Sie unter „Spiel mit KI schreiben“ ein Thema und die Zahl der Karten an. Sie lesen und bearbeiten jede Karte vor dem Speichern.',
    make4:
      'Fügen Sie einer Karte ein Bild hinzu, wenn es hilft, mit einer kurzen Beschreibung für alle, die es nicht sehen können. Verwenden Sie nie Fotos, auf denen Schüler zu sehen sind.',
    make5:
      'Versehen Sie die Karten mit den Standards, die sie üben, falls Ihre Schule Standards nutzt.',
    make6: 'Speichern Sie. Mit Vorschau spielen Sie es selbst: Vorschauen werden nie gespeichert.',
    makeTypes:
      'Fragekarten gibt es in vier Arten: Multiple Choice, Antwort eintippen (Sie geben die akzeptierten Antworten an), Schieberegler (eine Zahl, mit der erlaubten Abweichung) und Umfrage (keine richtige Antwort; wird nie gewertet).',
    makeExplanations:
      'Schüler lernen mehr, wenn sie das Warum sehen. Schreiben Sie zu jeder Karte eine kurze Erklärung, oder klicken Sie auf „KI Erklärungen schreiben lassen“: Die KI entwirft eine für jede Karte ohne Erklärung, und Sie bearbeiten sie vor dem Speichern.',

    ownTitle: 'Schüler spielen selbstständig',
    own1: 'Geben Sie den Schülern ihre Links: Öffnen Sie in der Klasse die Schülerlinks und erstellen Sie sie. Jeder Link öffnet die eigene Seite des Schülers; es gibt kein Konto und kein Passwort.',
    own2: 'Das Spiel erscheint unter Spiele auf der Seite jedes Schülers der Klasse des Spiels.',
    own3: 'Die Schüler antworten in ihrem Tempo. Am Ende sehen sie ihr Ergebnis und „Deine Antworten im Rückblick“: jede falsch beantwortete Frage mit der richtigen Antwort und ihrer Erklärung.',
    own4: '„Nochmal spielen“ startet eine neue Runde. Die Bestenliste zeigt nie vollständige Namen.',
    ownPractise:
      'Bei Quiz, Gegen die Zeit, Wahr oder falsch, Lückentext, Zuordnen und Karteikarten gibt es außerdem „Meine Fehler üben“: eine Runde nur mit den falschen Karten, bis alle richtig sind. Gegen die Zeit wird ohne Uhr geübt. Übungen werden nie gespeichert: Sie ändern weder ein Ergebnis noch eine Note noch eine Hausaufgabe.',
    ownAnswers:
      'Zählt ein Spiel als Note, die den besten Versuch oder den Durchschnitt behält, sehen die Schüler, welche Fragen falsch waren, aber nicht die richtigen Antworten, damit erneutes Spielen die Note nicht unfair verbessert. Mit „Erster Versuch“ oder ohne Bewertung sehen sie Antworten und Erklärungen.',

    liveTitle: 'Ein Live-Spiel leiten',
    liveIntro:
      'Live-Spiele funktionieren mit Quiz-, Wahr-oder-falsch- und In-Gruppen-sortieren-Spielen sowie mit „Alle Modi“-Spielen aus Fragen oder Aussagen.',
    live1:
      'Öffnen Sie Live-Spiele und wählen Sie das Spiel. Wählen Sie Live (alle antworten gleichzeitig, an Ihrer Tafel) oder Im eigenen Tempo (jede/r spielt im Unterricht für sich).',
    live2:
      'Für ein Live-Spiel können Sie eine Anzahl Teams wählen. Die Schüler werden beim Beitreten auf Teams verteilt, und die Tafel zeigt den Punktestand jedes Teams. Teams gibt es nur in Live-Spielen.',
    live3:
      'Starten Sie. Die Tafel zeigt die PIN und die Adresse. Die Schüler öffnen sie auf einem beliebigen Handy oder Computer, geben die PIN ein und tippen auf ihren Namen.',
    live4:
      'Wenn alle da sind, starten Sie die Fragen. Nach jeder Frage zeigt die Tafel die richtige Antwort und wie die Klasse geantwortet hat; Sie gehen weiter, wenn Sie bereit sind.',
    live5:
      'Am Ende sehen Sie die Endergebnisse, die Bestenliste und die Teamergebnisse. „Ansehen, was die Schüler eingetippt haben“ zeigt die eingetippten Antworten, und „Als Hausaufgabe aufgeben“ schickt das Spiel nach Hause.',
    live6: 'Danach bietet das Handy jedes Schülers „Meine Fehler üben“ an.',
    liveNote:
      'Live-Spiele dienen dem Lernen: Sie werden nie zu Noten. Die Seite jedes Spiels zeigt seine „Live-Auswertung“: die schwierigsten Fragen und die Trefferquote jedes Schülers.',

    homeworkTitle: 'Hausaufgaben',
    homework1:
      'Wählen Sie auf der Seite des Spiels unter Hausaufgaben das Abgabedatum (und eine Uhrzeit, sonst gilt das Ende des Tages) und klicken Sie auf „Als Hausaufgabe aufgeben“. Das Spiel braucht eine Klasse.',
    homework2:
      'Die Schüler sehen sie oben auf ihrer Link-Seite mit „Abgabe …“ und nach dem Spielen „Erledigt ✓“. Sie können sie so oft spielen, wie sie möchten, ohne Zeitlimit pro Frage.',
    homework3:
      'Nach dem Abgabedatum bleibt sie spielbar und wird als verspätet markiert. „Hausaufgabe schließen“ nimmt sie von den Seiten der Schüler und Familien, „Hausaufgabe wieder öffnen“ holt sie zurück, und „Hausaufgabe löschen“ entfernt nur die Hausaufgabe, nie das Spiel oder seine Spiele.',
    homework4:
      '„Fortschritt ansehen“ zeigt jeden Schüler als Erledigt, Verspätet erledigt oder Nicht begonnen, mit Versuchen, bestem Ergebnis und erstem Spiel, sowie die Fragen, die beim ersten Versuch am häufigsten falsch waren (nur Zahlen, keine Namen).',
    homework5:
      'Familien sehen sie im Portal mit dem Abgabedatum und ob sie erledigt ist, nie mit einem Ergebnis.',
    homeworkGrading:
      'Eine Hausaufgabe erzeugt von sich aus keine Note: Ob sie zählt, entscheidet die Bewertungseinstellung des Spiels, die als Nächstes erklärt wird.',

    gradingTitle: 'Noten',
    gradingIntro:
      'Bei jedem neuen Spiel ist die Bewertung aus. Schalten Sie sie nur ein, wenn ein Spiel zählen soll.',
    grading1:
      'Setzen Sie auf der Seite des Spiels unter Bewertung den Haken bei „Als Note zählen“, legen Sie Punkte und Notenbuch-Kategorie fest und wählen Sie, welcher Versuch zählt: Bester Versuch, Erster Versuch oder Durchschnitt der Versuche. Speichern Sie.',
    grading2:
      'Während die Schüler spielen, zeigt die Tabelle Ergebnisse für jeden eine vorläufige Note.',
    grading3:
      'Prüfen Sie die Noten, ändern Sie, was Sie möchten, und klicken Sie auf „Noten bestätigen“. Nur bestätigte Noten gelangen ins Notenbuch, in die Zeugnisse und ins Familienportal.',
    rulesTitle: 'Vier Regeln zum Merken:',
    rule1: 'Übungsrunden und Vorschauen zählen nie.',
    rule2: 'Live-Spiele werden nie zu Noten.',
    rule3:
      'Bei Bester Versuch oder Durchschnitt der Versuche sehen die Schüler nach einer Runde die richtigen Antworten nicht. Bei Erster Versuch sehen sie sie.',
    rule4:
      'Wenn Sie die Klasse eines Spiels ändern, wird die Bewertung ausgeschaltet: Die Note gehörte zur alten Klasse.',

    seeTitle: 'Was Schüler und Familien sehen',
    seeStudents: 'Schüler, auf ihrer Link-Seite:',
    student1:
      'Zuerst die Hausaufgaben mit Abgabedaten und „Erledigt ✓“; dann Aufgaben, Lernpfade und die Spiele der Klasse.',
    student2:
      'In einem Spiel: eine Frage nach der anderen, ihr Ergebnis, ihren Rückblick, „Nochmal spielen“ und „Meine Fehler üben“.',
    student3:
      'In einem Live-Spiel: die PIN, ihren Namen aus der Klassenliste, die Frage auf ihrem Handy und ihr Team.',
    seeFamilies:
      'Familien, im Familienportal: Spiele als Hausaufgabe mit Abgabedaten und ob sie erledigt sind, sowie eine Übersicht über die Spiele ihres Kindes. Noten aus Spielen erscheinen erst, wenn Sie sie bestätigen.',

    faqTitle: 'Häufige Fragen',
    q1: 'Ändert das Üben eine Note?',
    a1: 'Nein. Übungsrunden und Vorschauen werden nie gespeichert, sie ändern also nie ein Ergebnis, eine Note oder eine Hausaufgabe.',
    q2: 'Können Schüler eine Hausaufgabe nach dem Abgabedatum spielen?',
    a2: 'Ja. Sie ist als verspätet markiert, bis Sie sie schließen. Schließen Sie sie, um sie von den Seiten der Schüler zu nehmen.',
    q3: 'Warum kann ich keine Hausaufgabe aufgeben oder die Bewertung einschalten?',
    a3: 'Das Spiel braucht eine Klasse. Wählen Sie oben auf der Seite des Spiels eine aus und speichern Sie.',
    q4: 'Warum sehen meine Schüler nach einer Runde die richtigen Antworten nicht?',
    a4: 'Das Spiel zählt als Note, die den besten Versuch oder den Durchschnitt behält. Würden die Antworten gezeigt, könnte erneutes Spielen die Note verbessern. Wählen Sie Erster Versuch oder schalten Sie die Bewertung aus, um sie zu zeigen.',
    q5: 'Welche Spiele kann ich live spielen?',
    a5: 'Quiz-, Wahr-oder-falsch- und In-Gruppen-sortieren-Spiele sowie „Alle Modi“-Spiele aus Fragen oder Aussagen. Jedes Spiel lässt sich über Schülerlinks und als Hausaufgabe spielen.',
    q6: 'Brauchen Schüler ein Konto?',
    a6: 'Nein. Sie nutzen ihren persönlichen Link oder, in einem Live-Spiel, die PIN und ihren Namen.',
    q7: 'Was bewirkt „Alle Modi“?',
    a7: 'Die Schüler wählen jeden Modus, der zu Ihrem Inhalt passt. Ein Spiel mit Begriffen und Definitionen lässt sich auch als Quiz spielen.',
    q8: 'Wer sieht die Namen der Schüler?',
    a8: 'Sie. Bestenlisten zeigen nie vollständige Namen, die häufigsten Fehler zeigen Zahlen ohne Namen, und jede Familie sieht nur ihr eigenes Kind.',

    summaryTitle: 'Die Spiele auf einen Blick',
    summaryIntro:
      'Eine einseitige Übersicht des Spieleleitfadens, zum Ausdrucken oder Bereithalten.',
    summaryWays: 'Drei Arten zu spielen',
    summaryModes: 'Die 11 Modi',
    summaryGrades: 'Noten',
    summaryGradesOff:
      'Die Bewertung ist aus, bis Sie sie einschalten, und zählt erst, wenn Sie sie bestätigen.',
    summaryFull: 'Den ganzen Leitfaden lesen',
  },
};
