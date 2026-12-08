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
    suggested: {
      title: 'Vorgeschlagene Verbesserungen',
      intro:
        'Einmal pro Woche, nach der Website-Prüfung, entwirft der Assistent bessere Suchtitel und -beschreibungen für Blogbeiträge und kostenlose Materialien, die sie brauchen. Auf der Website ändert sich nichts, bis Sie auf Übernehmen klicken, und die Adresse eines Beitrags ändert sich nie. Jeder Durchlauf kostet etwa 2 Cent vom KI-Budget des Assistenten.',
      suggest: 'Jetzt Verbesserungen vorschlagen',
      started: 'Angefragt. Die Entwürfe erscheinen hier in wenigen Minuten.',
      drafting: 'Der Assistent schreibt gerade. Diese Seite aktualisiert sich von selbst.',
      overBudget:
        'Das KI-Budget dieses Monats ist aufgebraucht. Entwürfe gibt es wieder im nächsten Monat.',
      none: 'Keine Entwürfe offen. Die nächsten kommen nach der wöchentlichen Website-Prüfung, oder klicken Sie auf Jetzt Verbesserungen vorschlagen.',
      now: 'Jetzt',
      suggested: 'Vorschlag',
      titleLabel: 'Titel',
      descriptionLabel: 'Beschreibung',
      characters: '{count} Zeichen',
      why: 'Warum: {why}',
      use: 'Übernehmen',
      dismiss: 'Verwerfen',
      reason_title_short: 'Titel zu kurz',
      reason_title_long: 'Titel zu lang',
      reason_description_missing: 'Keine Beschreibung',
      reason_description_short: 'Beschreibung zu kurz',
      reason_description_long: 'Beschreibung zu lang',
      reason_low_clicks: 'Oft in Google gesehen, selten angeklickt',
    },
    audit: {
      title: 'Website-Prüfung',
      intro:
        'Einmal pro Woche liest der Assistent jede Seite der Sitemap so, wie Suchmaschinen es tun, und listet auf, was zu beheben ist. Außerdem prüft er, wie schnell die wichtigsten Seiten auf einem Handy laden.',
      run: 'Jetzt prüfen',
      started: 'Angefordert. Die Prüfung beginnt innerhalb einer Minute und dauert einige Minuten.',
      running: 'Die Prüfung läuft. Diese Seite aktualisiert sich von selbst.',
      never:
        'Noch keine Prüfung. Die erste läuft nach 5:00 Uhr (Zeit in Puerto Rico), oder klicken Sie auf Jetzt prüfen.',
      sampleNote:
        'Erfundene Seiten und Geschwindigkeiten zum Testen: Diese Kopie der App liest nicht die echte Website.',
      checked: 'Geprüft {time} · Geprüfte Seiten: {count}',
      sitemapFailed:
        'Die Sitemap konnte nicht gelesen werden, daher wurde keine Seite geprüft. Die nächste Prüfung versucht es erneut, oder klicken Sie auf Jetzt prüfen.',
      problems: 'Gefundene Probleme',
      none: 'Auf keiner Seite wurden Probleme gefunden.',
      pageCount: 'Seiten: {count}',
      more: 'Und {count} weitere.',
      speedTitle: 'Geschwindigkeit auf dem Handy',
      speedHint:
        'Aus Googles PageSpeed Insights. Werte ab 90 sind gut; der Hauptinhalt sollte innerhalb von 2,5 Sekunden erscheinen und die Layoutverschiebung unter 0,1 bleiben.',
      performance: 'Geschwindigkeitswert',
      seoScore: 'SEO-Wert',
      lcp: 'Hauptinhalt erscheint',
      cls: 'Layoutverschiebung',
      seconds: '{seconds} s',
      notChecked: 'Nicht geprüft',
      speedError_not_connected:
        'Nicht verbunden: Fügen Sie dem Worker in Render einen PageSpeed-Insights-Schlüssel (PAGESPEED_API_KEY) hinzu, um die Geschwindigkeit zu prüfen.',
      speedError_unauthorized:
        'Google hat den PageSpeed-Schlüssel abgelehnt. Prüfen Sie, ob die PageSpeed Insights API dafür aktiviert ist.',
      speedError_not_found: 'Google konnte diese Seiten nicht prüfen.',
      speedError_unavailable:
        'PageSpeed Insights hat nicht geantwortet. Die nächste Prüfung versucht es erneut.',
    },
    issues: {
      unreachable: 'Nicht geladen',
      error_status: 'Fehlerseite (z. B. 404)',
      noindex: 'Für Suchmaschinen verborgen',
      redirected: 'Sitemap-Adresse leitet weiter',
      canonical_elsewhere: 'Verweist Suchmaschinen auf eine andere Adresse',
      missing_title: 'Kein Titel',
      missing_description: 'Keine Beschreibung',
      duplicate_title: 'Gleicher Titel wie eine andere Seite',
      duplicate_description: 'Gleiche Beschreibung wie eine andere Seite',
      short_title: 'Titel zu kurz',
      long_title: 'Titel zu lang',
      short_description: 'Beschreibung zu kurz',
      long_description: 'Beschreibung zu lang',
      no_h1: 'Keine Hauptüberschrift',
      many_h1: 'Mehr als eine Hauptüberschrift',
      missing_lang: 'Keine Sprache angegeben',
      thin_content: 'Wenig Text',
      images_without_alt: 'Bilder ohne Beschreibung',
    },
    fixes: {
      unreachable:
        'Die Adresse hat nicht geantwortet. Öffnen Sie sie zur Kontrolle; es war vielleicht ein kurzer Ausfall.',
      error_status:
        'Die Sitemap enthält eine Adresse, die mit einem Fehler antwortet. Stellen Sie die Seite wieder her oder nehmen Sie sie aus der Sitemap.',
      noindex:
        'Die Seite bittet Suchmaschinen, sie nicht anzuzeigen. Für private Seiten in Ordnung, für eine öffentliche Seite nicht.',
      redirected:
        'Die Sitemap sollte die endgültige Adresse enthalten, nicht eine, die woandershin weiterleitet.',
      canonical_elsewhere:
        'Ihr Canonical-Tag nennt eine andere Seite, die Suchmaschinen stattdessen anzeigen.',
      missing_title: 'Suchergebnisse zeigen den Titel als blauen Link. Jede Seite braucht einen.',
      missing_description:
        'Suchmaschinen zeigen die Beschreibung unter dem Link. Schreiben Sie eine mit 70 bis 160 Zeichen.',
      duplicate_title:
        'Jede Seite braucht einen eigenen Titel, damit Suchmaschinen wissen, welche sie zeigen sollen.',
      duplicate_description:
        'Geben Sie jeder Seite eine eigene Beschreibung, die sagt, was darauf steht.',
      short_title:
        'Verwenden Sie 30 bis 60 Zeichen (auf Chinesisch etwa die Hälfte) mit den Wörtern, nach denen Menschen suchen.',
      long_title:
        'Suchergebnisse kürzen Titel nach etwa 60 Zeichen. Stellen Sie die wichtigen Wörter an den Anfang.',
      short_description:
        'Verwenden Sie 70 bis 160 Zeichen (auf Chinesisch etwa die Hälfte), die sagen, was die Seite bietet.',
      long_description: 'Suchergebnisse kürzen Beschreibungen nach etwa 160 Zeichen.',
      no_h1: 'Jede Seite sollte eine Hauptüberschrift (H1) haben, die sagt, worum es geht.',
      many_h1:
        'Behalten Sie eine Hauptüberschrift (H1) und machen Sie die anderen zu Zwischenüberschriften.',
      missing_lang:
        'Die Seite gibt ihre Sprache nicht an; das hilft Suchmaschinen, sie den richtigen Menschen zu zeigen.',
      thin_content:
        'Weniger als 200 Wörter. Seiten, die mehr erklären, ranken oft besser; ergänzen Sie Text, wo er den Lesern hilft.',
      images_without_alt:
        'Bilder brauchen eine kurze Beschreibung (Alt-Text) für Screenreader und die Bildersuche.',
    },
  },
  inbox: {
    nav: 'Posteingang',
    title: 'Posteingang',
    intro:
      'E-Mails Ihrer Interessenten und Kunden, jede mit einer Antwort, die der Assistent für Sie entworfen hat. Lesen Sie sie, ändern Sie, was Sie möchten, und senden Sie sie, oder verwerfen Sie die E-Mail. E-Mails aller anderen bleiben nur in Ihrem Postfach.',
    studentRule:
      'E-Mails, die einen bestimmten Schüler betreffen könnten oder nach Datenschutz, personenbezogenen Daten, Erstattungen oder Kündigungen fragen, werden markiert und der KI nie gezeigt: Beantworten Sie sie selbst.',
    notConnected:
      'Der Posteingang ist noch nicht verbunden. Sobald Ihr Postfach eine Kopie Ihrer E-Mails an Resend weiterleitet und der Resend-Webhook eingerichtet ist, erscheinen neue E-Mails hier.',
    empty: 'Keine E-Mails warten auf eine Antwort.',
    from: 'Von {name} <{email}>',
    sender_lead: 'Interessent',
    sender_customer: 'Kunde',
    received: 'Empfangen am {date}',
    theirEmail: 'Die E-Mail',
    flagged:
      'Könnte einen Schüler betreffen, daher hat die KI sie nicht gelesen. Schreiben Sie die Antwort selbst.',
    flagged_privacy:
      'Fragt nach Datenschutz oder personenbezogenen Daten, daher hat die KI sie nicht gelesen. Schreiben Sie die Antwort selbst.',
    flagged_refund:
      'Fragt nach einer Erstattung oder Kündigung, daher hat die KI sie nicht gelesen. Schreiben Sie die Antwort selbst.',
    waiting:
      'Kein Entwurf: Der Assistent war nicht erreichbar oder das KI-Budget dieses Monats ist aufgebraucht. Schreiben Sie Ihre Antwort unten.',
    drafted: 'Vom Assistenten entworfen. Prüfen Sie ihn vor dem Senden.',
    language: 'Sprache der Signatur',
    subject: 'Betreff',
    reply: 'Ihre Antwort',
    replyHint: 'Ihre Signatur wird unter der Antwort eingefügt. Antworten kommen in Ihr Postfach.',
    send: 'Antwort senden',
    dismiss: 'Verwerfen',
    sent: 'Antwort gesendet.',
    failed: 'Die Antwort konnte nicht gesendet werden. Versuchen Sie es in einer Minute erneut.',
    emptyBody: 'Schreiben Sie vor dem Senden eine Antwort.',
    closedTitle: 'Kürzlich beantwortet',
    status_replied: 'Beantwortet am {date}',
    status_dismissed: 'Verworfen am {date}',
  },
  social: {
    nav: 'Marketing',
    title: 'Marketing',
    intro:
      'Jeden Montag ab 8:00 Uhr (Zeit in Puerto Rico) entwirft der Assistent einen LinkedIn-Beitrag und einen YouTube-Community-Beitrag zu den Blogartikeln der Woche, auf Englisch und Spanisch. Er sagt nur, was in den Artikeln steht. Etwa 3 Cent pro Woche.',
    howTo:
      'LinkedIn und YouTube lassen kleine Unternehmen nicht automatisch posten: Kopieren Sie einen Beitrag, fügen Sie ihn im Netzwerk ein und markieren Sie ihn dann als gepostet.',
    draftNow: 'Jetzt entwerfen',
    started: 'Angefordert. Die Entwürfe erscheinen in wenigen Minuten hier.',
    overBudget:
      'Das KI-Budget dieses Monats ist aufgebraucht. Entwürfe gibt es wieder nächsten Monat.',
    drafting: 'Der Assistent entwirft die Beiträge dieser Woche…',
    empty:
      'Noch keine Entwürfe. Die ersten entstehen am Montag nach 8:00 Uhr, oder klicken Sie auf Jetzt entwerfen.',
    week: 'Woche vom {date}',
    copy: 'Text und Link kopieren',
    copied: 'Kopiert',
    markPosted: 'Als gepostet markieren',
    dismiss: 'Verwerfen',
    status_pending: 'Wartet',
    status_posted: 'Gepostet',
    status_dismissed: 'Verworfen',
  },
  outreach: {
    waitingCount:
      '{count} Interessenten von Schulen, Bezirken oder Unternehmen warten seit 3 Tagen oder länger auf eine Antwort.',
    waiting: 'Wartet auf Sie',
    draft: 'Anschreiben entwerfen',
    drafting: 'Der Assistent entwirft das Anschreiben…',
    drafted:
      'Vom Assistenten aus Vorname, Organisation, Rolle und Anfrage entworfen. Prüfen Sie es vor dem Senden.',
    failed: 'Der Assistent konnte dieses Anschreiben nicht entwerfen. Schreiben Sie es unten.',
    letterFor: 'Anschreiben an {name}',
    subject: 'Betreff',
    language: 'Sprache der Signatur',
    letter: 'Ihr Anschreiben',
    hint: 'Ihre Signatur wird darunter eingefügt. Beim Senden wird der Interessent als kontaktiert markiert.',
    send: 'Anschreiben senden',
    dismiss: 'Verwerfen',
    sentOn: 'Anschreiben gesendet am {date}',
    notice_sent: 'Anschreiben gesendet.',
    notice_failed:
      'Das Anschreiben konnte nicht gesendet werden. Versuchen Sie es in einer Minute erneut.',
    notice_emptyBody: 'Schreiben Sie vor dem Senden einen Betreff und einen Text.',
    notice_overBudget:
      'Das KI-Budget dieses Monats ist aufgebraucht. Schreiben Sie selbst oder versuchen Sie es nächsten Monat.',
  },
  health: {
    emailSubject: 'Wochenzahlen von TeacherHubPro: Woche ab {week}',
    emailIntro:
      'Hier sind die Zahlen der letzten Woche, aus Stripe, Anthropic, Bunny und Ihren Fixkosten.',
    emailNotKnown: 'unbekannt',
    emailWeekBefore: 'In der Woche davor blieben {amount} übrig.',
    emailSignups: 'Registrierungen letzte Woche',
    emailNotes: 'Hinweise des Geschäftsassistenten',
    emailButton: 'Geschäftslage öffnen',
    nav: 'Geschäftslage',
    title: 'Geschäftslage',
    intro:
      'Was Kunden bezahlt haben, was der Betrieb von TeacherHubPro gekostet hat und was übrig blieb, Woche für Woche. Die Zahlen werden jeden Morgen um 6:00 Uhr (Puerto-Rico-Zeit) gelesen.',
    refresh: 'Jetzt aktualisieren',
    refreshStarted: 'Die Zahlen werden neu gelesen. Laden Sie die Seite in einer Minute neu.',
    lastRefreshed: 'Zuletzt gelesen: {when}',
    neverRefreshed:
      'Noch nicht gelesen. Die ersten Zahlen kommen um 6:00 Uhr (Puerto-Rico-Zeit), oder klicken Sie auf Jetzt aktualisieren.',
    weeksTitle: 'Woche für Woche',
    colWeek: 'Woche ab',
    thisWeek: 'Diese Woche bisher',
    paid: 'Von Kunden bezahlt',
    fees: 'Stripe-Gebühren',
    refunds: 'Erstattungen',
    kept: 'Ihnen bleibt',
    claude: 'Claude (KI)',
    bunny: 'Bunny (Videos)',
    fixed: 'Fixkosten',
    profit: 'Übrig',
    profitIncomplete:
      '* Noch sind nicht alle Kosten verbunden, daher ist dies nicht das ganze Bild.',
    noWeeks: 'Noch keine Wochen.',
    sourcesTitle: 'Verbindungen',
    source_income: 'Stripe: was Kunden bezahlt haben',
    source_claude: 'Anthropic: die Claude-Rechnung',
    source_bunny: 'Bunny: die Video-Rechnung',
    status_live: 'Verbunden',
    status_sample: 'Beispiel',
    status_not_connected: 'Nicht verbunden',
    status_unavailable: 'Keine Antwort',
    status_starting: 'Beginnt morgen zu zählen',
    sampleNote:
      'Beispielzahlen sind erfunden, zum Testen. Echte Zahlen erscheinen, sobald der Schlüssel bei Render hinterlegt ist.',
    recurringTitle: 'Monatliche wiederkehrende Einnahmen',
    recurring: '{amount} im Monat aus {count} bezahlten Abonnements',
    recurringHint:
      'Was die aktiven Tarife jeden Monat einbringen; ein Jahrestarif zählt als ein Zwölftel.',
    channelsTitle: 'Woher die Registrierungen kommen',
    colChannel: 'Wie sie uns gefunden haben',
    colThisWeek: 'Diese Woche',
    colFourWeeks: 'Letzte 4 Wochen',
    colCustomers: 'Zahlen jetzt',
    channelUnknown: 'Unbekannt',
    noSignups: 'Noch keine Registrierungen.',
    fixedTitle: 'Monatliche Fixkosten',
    fixedHint:
      'Rechnungen, die sich nicht automatisch lesen lassen, etwa Render, Hostinger oder die Domain. Jede Woche zählt 12/52 des Monats.',
    fixedName: 'Name',
    fixedAmount: 'Monatsbetrag (US$)',
    fixedAdd: 'Kosten hinzufügen',
    fixedRemove: '{name} entfernen',
    fixedWeekly: '{amount} pro Woche insgesamt',
    fixedNone: 'Noch keine Fixkosten.',
  },
};
