import type { BusinessMessages } from './marketing-types.ts';

export const businessDe: BusinessMessages = {
  businessAssistant: {
    nav: 'Geschäftsassistent',
    title: 'Geschäftsassistent',
    intro:
      'Jeden Morgen nach 7:00 Uhr (Zeit in Puerto Rico) schreibt der Assistent eine kurze Übersicht aus den Zahlen der Plattform und schickt sie Ihnen per E-Mail. Er schlägt nur vor; Sie entscheiden. Er liest nie Daten von Schülerinnen und Schülern.',
    spend: 'KI-Ausgaben diesen Monat: {spent} von {cap}',
    writeNow: 'Heutige Übersicht jetzt schreiben',
    requested:
      'Angefordert. Die Übersicht erscheint in wenigen Minuten hier; laden Sie die Seite neu.',
    exists: 'Die heutige Übersicht ist schon geschrieben oder unterwegs.',
    overBudget:
      'Das KI-Budget dieses Monats ist aufgebraucht. Übersichten gibt es wieder im nächsten Monat.',
    none: 'Noch keine Übersichten. Die erste wird nach 7:00 Uhr geschrieben.',
    today: 'Heute',
    status_requested: 'Angefordert: wird in den nächsten Minuten geschrieben.',
    status_writing: 'Wird geschrieben…',
    status_failed:
      'Diese Übersicht konnte nicht geschrieben werden. Sie können sie erneut anfordern.',
    actions: 'Vorgeschlagene Schritte',
    open: '{page} öffnen',
    target_leads: 'Interessenten',
    target_schools: 'Schulen',
    target_users: 'Benutzer',
    target_blog: 'Blogbeiträge',
    target_seo: 'Suche (SEO)',
    cost: 'KI-Kosten: {cost}',
    history: 'Frühere Übersichten',
    emailSubject: 'Ihre TeacherHubPro-Morgenübersicht, {day}',
    emailIntro:
      'Hier ist die heutige Übersicht Ihres Geschäftsassistenten. Er schlägt nur vor; Sie entscheiden.',
    emailActions: 'Vorgeschlagene Schritte:',
    emailButton: 'Geschäftsassistent öffnen',
  },
  seo: {
    nav: 'Suche (SEO)',
    title: 'Suche (SEO)',
    intro:
      'Wie teacherhubpro.com in der Google- und Bing-Suche in den letzten 28 Tagen mit festen Zahlen abschneidet (Suchmaschinen brauchen etwa 3 Tage, bis sie feststehen), neben den 28 Tagen davor. Die Zahlen werden jeden Morgen nach 6:00 Uhr (Zeit in Puerto Rico) abgerufen.',
    refresh: 'Jetzt aktualisieren',
    refreshStarted: 'Angefordert. Die neuen Zahlen erscheinen hier in ein bis zwei Minuten.',
    refreshRunning: 'Zahlen werden abgerufen…',
    sample: 'Beispiel',
    sampleNote: 'Erfundene Zahlen zum Testen: Diese Suchmaschine ist hier nicht verbunden.',
    notConnected: 'Nicht verbunden',
    error_not_connected:
      'Tragen Sie den Schlüssel dieser Suchmaschine in Render ein, um ihre Zahlen zu sehen.',
    error_unauthorized:
      'Die Suchmaschine hat den Schlüssel abgelehnt. Prüfen Sie den Schlüssel in Render.',
    error_not_found:
      'Die Website ist nicht in diesem Konto, oder der Schlüssel hat keinen Zugriff darauf.',
    error_unavailable:
      'Die Suchmaschine hat nicht geantwortet. Die Zahlen werden morgen erneut abgerufen, oder klicken Sie auf Jetzt aktualisieren.',
    never:
      'Noch keine Zahlen. Sie werden nach 6:00 Uhr abgerufen, oder klicken Sie auf Jetzt aktualisieren.',
    period: '{from} bis {to}',
    collected: 'Abgerufen {time}',
    metric: 'Kennzahl',
    last28: 'Letzte 28 Tage',
    previous28: 'Die 28 Tage davor',
    change: 'Veränderung',
    clicks: 'Klicks',
    impressions: 'Mal angezeigt',
    clickRate: 'Klickrate',
    position: 'Durchschnittliche Position',
    queries: 'Häufigste Suchanfragen',
    pages: 'Häufigste Seiten',
    search: 'Suchanfrage',
    page: 'Seite',
    almost: 'Fast auf Seite 1',
    almostHint:
      'Suchanfragen auf Position 8 bis 20: Ein klarerer Titel, eine bessere Beschreibung oder ein paar hilfreiche Wörter mehr auf der Seite können sie auf Seite 1 oder dort nach oben bringen.',
    nothing: 'Noch nichts.',
    noPositions: 'Bing liefert hier noch keine Positionen.',
  },
};
