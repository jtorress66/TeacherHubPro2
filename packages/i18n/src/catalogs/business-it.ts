import type { BusinessMessages } from './marketing-types.ts';

export const businessIt: BusinessMessages = {
  businessAssistant: {
    nav: 'Assistente aziendale',
    title: 'Assistente aziendale',
    intro:
      'Ogni mattina dopo le 7:00 (ora di Porto Rico) l’assistente scrive un breve riepilogo dai numeri della piattaforma e glielo invia per email. Suggerisce soltanto; decide lei. Non legge mai informazioni sugli studenti.',
    spend: 'IA spesa questo mese: {spent} su {cap}',
    writeNow: 'Scrivi ora il riepilogo di oggi',
    requested: 'Richiesto. Il riepilogo comparirà qui tra pochi minuti; aggiorni la pagina.',
    exists: 'Il riepilogo di oggi è già scritto o in arrivo.',
    overBudget: 'Il budget IA di questo mese è esaurito. I riepiloghi riprendono il mese prossimo.',
    none: 'Ancora nessun riepilogo. Il primo viene scritto dopo le 7:00.',
    today: 'Oggi',
    status_requested: 'Richiesto: sarà scritto nei prossimi minuti.',
    status_writing: 'In scrittura…',
    status_failed: 'Non è stato possibile scrivere questo riepilogo. Può richiederlo di nuovo.',
    actions: 'Azioni suggerite',
    open: 'Apri {page}',
    target_leads: 'Contatti',
    target_schools: 'Scuole',
    target_users: 'Utenti',
    target_blog: 'Articoli del blog',
    target_seo: 'Ricerca (SEO)',
    cost: 'Costo IA: {cost}',
    history: 'Riepiloghi precedenti',
    emailSubject: 'Il suo riepilogo mattutino di TeacherHubPro, {day}',
    emailIntro:
      'Ecco il riepilogo di oggi del suo assistente aziendale. Suggerisce soltanto; decide lei.',
    emailActions: 'Azioni suggerite:',
    emailButton: 'Apri l’Assistente aziendale',
  },
  seo: {
    nav: 'Ricerca (SEO)',
    title: 'Ricerca (SEO)',
    intro:
      'Come va teacherhubpro.com nelle ricerche di Google e Bing negli ultimi 28 giorni con numeri consolidati (i motori di ricerca impiegano circa 3 giorni a consolidarli), accanto ai 28 giorni precedenti. I numeri vengono raccolti ogni mattina dopo le 6:00 (ora di Porto Rico).',
    refresh: 'Aggiorna ora',
    refreshStarted: 'Richiesto. I nuovi numeri compaiono qui entro un paio di minuti.',
    refreshRunning: 'Raccolta dei numeri…',
    sample: 'Esempio',
    sampleNote: 'Numeri inventati per i test: questo motore di ricerca non è collegato qui.',
    notConnected: 'Non collegato',
    error_not_connected:
      'Aggiungi la chiave di questo motore di ricerca in Render per vederne i numeri.',
    error_unauthorized:
      'Il motore di ricerca ha rifiutato la chiave. Controlla la chiave in Render.',
    error_not_found: 'Il sito non è in questo account, oppure la chiave non vi ha accesso.',
    error_unavailable:
      'Il motore di ricerca non ha risposto. I numeri vengono raccolti di nuovo domani, oppure premi Aggiorna ora.',
    never: 'Ancora nessun numero. Vengono raccolti dopo le 6:00, oppure premi Aggiorna ora.',
    period: 'Dal {from} al {to}',
    collected: 'Raccolti {time}',
    metric: 'Numero',
    last28: 'Ultimi 28 giorni',
    previous28: 'I 28 giorni precedenti',
    change: 'Variazione',
    clicks: 'Clic',
    impressions: 'Volte mostrato',
    clickRate: 'Percentuale di clic',
    position: 'Posizione media',
    queries: 'Ricerche principali',
    pages: 'Pagine principali',
    search: 'Ricerca',
    page: 'Pagina',
    almost: 'Quasi in prima pagina',
    almostHint:
      'Ricerche nelle posizioni da 8 a 20: un titolo più chiaro, una descrizione migliore o qualche parola utile in più nella pagina possono portarle in prima pagina o farle salire.',
    nothing: 'Ancora niente.',
    noPositions: 'Bing non fornisce ancora le posizioni qui.',
    suggested: {
      title: 'Miglioramenti suggeriti',
      intro:
        'Una volta a settimana, dopo il controllo del sito, l’assistente prepara titoli e descrizioni di ricerca migliori per gli articoli del blog e le risorse gratuite che ne hanno bisogno. Sul sito non cambia nulla finché non premi Usa questa, e l’indirizzo di un articolo non cambia mai. Ogni esecuzione costa circa 2 centesimi del budget IA dell’assistente.',
      suggest: 'Suggerisci miglioramenti ora',
      started: 'Richiesta inviata. Le proposte compaiono qui tra pochi minuti.',
      drafting: 'L’assistente sta scrivendo. Questa pagina si aggiorna da sola.',
      overBudget:
        'Il budget IA di questo mese è esaurito. Le proposte riprendono il mese prossimo.',
      none: 'Nessuna proposta in attesa. Le prossime arrivano dopo il controllo settimanale, oppure premi Suggerisci miglioramenti ora.',
      now: 'Ora',
      suggested: 'Suggerito',
      titleLabel: 'Titolo',
      descriptionLabel: 'Descrizione',
      characters: '{count} caratteri',
      why: 'Perché: {why}',
      use: 'Usa questa',
      dismiss: 'Scarta',
      reason_title_short: 'Titolo troppo corto',
      reason_title_long: 'Titolo troppo lungo',
      reason_description_missing: 'Nessuna descrizione',
      reason_description_short: 'Descrizione troppo corta',
      reason_description_long: 'Descrizione troppo lunga',
      reason_low_clicks: 'Visto spesso su Google, cliccato raramente',
    },
    audit: {
      title: 'Controllo del sito',
      intro:
        'Una volta alla settimana l’assistente legge ogni pagina della mappa del sito, come fanno i motori di ricerca, ed elenca cosa correggere. Controlla anche quanto velocemente si caricano le pagine principali su un telefono.',
      run: 'Controlla ora',
      started: 'Richiesto. Il controllo inizia entro un minuto e dura qualche minuto.',
      running: 'Il controllo è in corso. Questa pagina si aggiorna da sola.',
      never:
        'Nessun controllo ancora. Il primo parte dopo le 5:00 (ora di Porto Rico), oppure premi Controlla ora.',
      sampleNote:
        'Pagine e velocità inventate per i test: questa copia dell’app non legge il sito reale.',
      checked: 'Controllato {time} · Pagine controllate: {count}',
      sitemapFailed:
        'Non è stato possibile leggere la mappa del sito, quindi nessuna pagina è stata controllata. Il prossimo controllo riproverà, oppure premi Controlla ora.',
      problems: 'Problemi trovati',
      none: 'Nessun problema trovato nelle pagine.',
      pageCount: 'Pagine: {count}',
      more: 'E altre {count}.',
      speedTitle: 'Velocità su telefono',
      speedHint:
        'Da PageSpeed Insights di Google. Un punteggio di 90 o più è buono; il contenuto principale dovrebbe comparire entro 2,5 secondi e lo spostamento del layout restare sotto 0,1.',
      performance: 'Punteggio di velocità',
      seoScore: 'Punteggio SEO',
      lcp: 'Compare il contenuto principale',
      cls: 'Spostamento del layout',
      seconds: '{seconds} s',
      notChecked: 'Non controllata',
      speedError_not_connected:
        'Non collegato: aggiungi una chiave PageSpeed Insights (PAGESPEED_API_KEY) al worker su Render per controllare la velocità.',
      speedError_unauthorized:
        'Google ha rifiutato la chiave PageSpeed. Verifica che l’API PageSpeed Insights sia attivata per questa chiave.',
      speedError_not_found: 'Google non è riuscito a controllare queste pagine.',
      speedError_unavailable:
        'PageSpeed Insights non ha risposto. Il prossimo controllo riproverà.',
    },
    issues: {
      unreachable: 'Non caricata',
      error_status: 'Pagina di errore (come 404)',
      noindex: 'Nascosta ai motori di ricerca',
      redirected: 'L’indirizzo della mappa del sito reindirizza',
      canonical_elsewhere: 'Indica ai motori di ricerca un altro indirizzo',
      missing_title: 'Nessun titolo',
      missing_description: 'Nessuna descrizione',
      duplicate_title: 'Stesso titolo di un’altra pagina',
      duplicate_description: 'Stessa descrizione di un’altra pagina',
      short_title: 'Titolo troppo corto',
      long_title: 'Titolo troppo lungo',
      short_description: 'Descrizione troppo corta',
      long_description: 'Descrizione troppo lunga',
      no_h1: 'Nessun titolo principale',
      many_h1: 'Più di un titolo principale',
      missing_lang: 'Lingua non indicata',
      thin_content: 'Poco testo',
      images_without_alt: 'Immagini senza descrizione',
    },
    fixes: {
      unreachable:
        'L’indirizzo non ha risposto. Aprilo per controllare; potrebbe essere stato un breve disservizio.',
      error_status:
        'La mappa del sito contiene un indirizzo che risponde con un errore. Ripristina la pagina o toglila dalla mappa del sito.',
      noindex:
        'La pagina chiede ai motori di ricerca di non mostrarla. Va bene per le pagine private, ma non per una pagina pubblica.',
      redirected:
        'La mappa del sito dovrebbe contenere l’indirizzo finale, non uno che porta altrove.',
      canonical_elsewhere:
        'Il suo tag canonical indica un’altra pagina, che i motori di ricerca mostrano al suo posto.',
      missing_title:
        'I risultati di ricerca mostrano il titolo come link blu. Ogni pagina ne ha bisogno.',
      missing_description:
        'I motori di ricerca mostrano la descrizione sotto il link. Scrivine una da 70 a 160 caratteri.',
      duplicate_title:
        'Ogni pagina ha bisogno di un titolo suo, perché i motori di ricerca sappiano quale mostrare.',
      duplicate_description: 'Dai a ogni pagina una descrizione sua che dica cosa contiene.',
      short_title:
        'Usa da 30 a 60 caratteri (circa la metà in cinese), con le parole che le persone cercano.',
      long_title:
        'I risultati di ricerca tagliano i titoli dopo circa 60 caratteri. Metti prima le parole importanti.',
      short_description:
        'Usa da 70 a 160 caratteri (circa la metà in cinese) che dicano cosa offre la pagina.',
      long_description: 'I risultati di ricerca tagliano le descrizioni dopo circa 160 caratteri.',
      no_h1: 'Ogni pagina dovrebbe avere un titolo principale (H1) che dica di cosa parla.',
      many_h1: 'Tieni un solo titolo principale (H1) e trasforma gli altri in sottotitoli.',
      missing_lang:
        'La pagina non indica la sua lingua, cosa che aiuta i motori di ricerca a mostrarla alle persone giuste.',
      thin_content:
        'Meno di 200 parole. Le pagine che spiegano di più tendono a posizionarsi meglio; aggiungi testo dove aiuta i lettori.',
      images_without_alt:
        'Le immagini hanno bisogno di una breve descrizione (testo alternativo) per gli screen reader e la ricerca di immagini.',
    },
  },
  inbox: {
    nav: 'Posta in arrivo',
    title: 'Posta in arrivo',
    intro:
      'Le email dei tuoi contatti e clienti, ciascuna con una risposta che l’assistente ha scritto per te. Leggila, cambia ciò che vuoi e inviala, oppure scarta l’email. Le email di chiunque altro restano solo nella tua casella.',
    studentRule:
      'Le email che potrebbero riguardare uno studente in particolare, o che chiedono di privacy, dati personali, rimborsi o disdette, vengono segnalate e non vengono mai mostrate all’IA: rispondi tu.',
    notConnected:
      'La posta in arrivo non è ancora collegata. Quando la tua casella inoltrerà una copia delle email a Resend e il webhook di Resend sarà configurato, le nuove email appariranno qui.',
    empty: 'Nessuna email in attesa di risposta.',
    from: 'Da {name} <{email}>',
    sender_lead: 'Contatto',
    sender_customer: 'Cliente',
    received: 'Ricevuta il {date}',
    theirEmail: 'La sua email',
    flagged: 'Potrebbe riguardare uno studente, quindi l’IA non l’ha letta. Scrivi tu la risposta.',
    flagged_privacy:
      'Chiede di privacy o dati personali, quindi l’IA non l’ha letta. Scrivi tu la risposta.',
    flagged_refund:
      'Chiede un rimborso o una disdetta, quindi l’IA non l’ha letta. Scrivi tu la risposta.',
    waiting:
      'Nessuna bozza: l’assistente non era disponibile o il budget IA di questo mese è esaurito. Scrivi la risposta qui sotto.',
    drafted: 'Scritta dall’assistente. Controllala prima di inviarla.',
    language: 'Lingua della firma',
    subject: 'Oggetto',
    reply: 'La tua risposta',
    replyHint:
      'La tua firma viene aggiunta sotto la risposta. Le risposte arrivano nella tua casella.',
    send: 'Invia risposta',
    dismiss: 'Scarta',
    sent: 'Risposta inviata.',
    failed: 'Non è stato possibile inviare la risposta. Riprova tra un minuto.',
    emptyBody: 'Scrivi una risposta prima di inviare.',
    closedTitle: 'Gestite di recente',
    status_replied: 'Risposta il {date}',
    status_dismissed: 'Scartata il {date}',
  },
  social: {
    nav: 'Marketing',
    title: 'Marketing',
    intro:
      'Ogni lunedì dalle 8:00 (ora di Porto Rico) l’assistente scrive un post per LinkedIn e uno per la community di YouTube sugli articoli del blog della settimana, in inglese e in spagnolo. Dice solo ciò che dicono gli articoli. Circa 3 centesimi a settimana.',
    howTo:
      'LinkedIn e YouTube non permettono alle piccole aziende di pubblicare automaticamente: copia un post, incollalo sulla rete e poi segnalo come pubblicato.',
    draftNow: 'Scrivi ora',
    started: 'Richiesto. Le bozze appariranno qui tra qualche minuto.',
    overBudget: 'Il budget IA di questo mese è esaurito. Le bozze riprendono il mese prossimo.',
    drafting: 'L’assistente sta scrivendo i post di questa settimana…',
    empty:
      'Ancora nessuna bozza. Le prime vengono scritte lunedì dopo le 8:00, oppure premi Scrivi ora.',
    week: 'Settimana del {date}',
    copy: 'Copia testo e link',
    copied: 'Copiato',
    markPosted: 'Segna come pubblicato',
    dismiss: 'Scarta',
    status_pending: 'In attesa',
    status_posted: 'Pubblicato',
    status_dismissed: 'Scartato',
  },
  outreach: {
    waitingCount:
      '{count} contatti di scuole, distretti o aziende aspettano una risposta da 3 giorni o più.',
    waiting: 'Ti aspetta',
    draft: 'Scrivi lettera di contatto',
    drafting: 'L’assistente sta scrivendo la lettera…',
    drafted:
      'Scritta dall’assistente a partire da nome, organizzazione, ruolo e richiesta. Controllala prima di inviarla.',
    failed: 'L’assistente non è riuscito a scrivere questa lettera. Scrivila qui sotto.',
    letterFor: 'Lettera per {name}',
    subject: 'Oggetto',
    language: 'Lingua della firma',
    letter: 'La tua lettera',
    hint: 'La tua firma viene aggiunta sotto la lettera. Inviandola, il contatto risulta contattato.',
    send: 'Invia lettera',
    dismiss: 'Scarta',
    sentOn: 'Lettera inviata il {date}',
    notice_sent: 'Lettera inviata.',
    notice_failed: 'Non è stato possibile inviare la lettera. Riprova tra un minuto.',
    notice_emptyBody: 'Scrivi un oggetto e una lettera prima di inviare.',
    notice_overBudget:
      'Il budget IA di questo mese è esaurito. Scrivi tu la lettera o riprova il mese prossimo.',
  },
};
