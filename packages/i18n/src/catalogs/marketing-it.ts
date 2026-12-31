import type { MarketingMessages } from './marketing-types.ts';

// Il testo del sito pubblico in italiano: pagine di marketing, la chat del sito e le pagine
// legali. Tutto ciò che dice deve essere vero dell'app oggi.

export const marketingIt: MarketingMessages = {
  marketing: {
    marketplace: {
      badgeAlt: 'Disponibile su Google Workspace Marketplace',
      trademark:
        'Google Workspace Marketplace e il logo di Google Workspace Marketplace sono marchi di Google LLC.',
    },
    nav: {
      label: 'Principale',
      demo: 'Demo',
      features: 'Funzionalità',
      useCases: "Casi d'uso",
      pricing: 'Prezzi',
      freeTools: 'Strumenti gratuiti',
      contact: 'Contatti',
      logIn: 'Accedi',
      startTrial: 'Prova gratuita',
    },
    footer: {
      tagline:
        'Il sistema operativo educativo intelligente per docenti, scuole e famiglie che praticano l’istruzione parentale.',
      product: 'Prodotto',
      useCases: "Casi d'uso",
      company: 'Azienda',
      legal: 'Note legali e fiducia',
      ai: 'Funzionalità di IA',
      integrations: 'Integrazioni',
      enterprise: 'Scuole e distretti',
      help: 'Aiuto',
      rights: '© {year} TeacherHubPro',
      follow: 'Segui TeacherHubPro',
      linkedin: 'TeacherHubPro su LinkedIn',
      youtube: 'TeacherHubPro su YouTube',
    },
    testimonials: {
      nancy:
        'TeacherHubPro mi ha aiutato a semplificare la pianificazione delle lezioni, organizzare le attività in classe e ridurre il tempo che dedico alle attività amministrative. Avere questi strumenti in un’unica piattaforma mi permette di dedicare più tempo all’insegnamento e ai bisogni di apprendimento individuali dei miei studenti.',
      omayra:
        'TeacherHubPro offre strumenti pratici che rendono più efficienti la gestione della classe e la pianificazione didattica. Le sue funzioni assistite dall’IA mi aiutano a preparare materiali didattici, favorire il coinvolgimento degli studenti e gestire con più efficacia le mie responsabilità quotidiane di insegnamento.',
      johana:
        'Ho aperto l’applicazione ed esplorato la parte di generazione con l’IA: ho creato una classe, scelto gli standard, creato un compito e un gioco, tra le altre cose. Ho trovato l’applicazione facile da usare. Ha generato rapidamente i compiti e mi ha permesso di salvarli in PDF. Ho notato che genera voti, rapporti sui punteggi e presentazioni. Penso che sia una buona applicazione da proporre alle scuole, perché è al passo con i tempi grazie agli strumenti di IA.',
    },
    landing: {
      translatedFromSpanish: 'Tradotto dallo spagnolo',
      pilotCta: 'Richieda un progetto pilota per la Sua scuola',
      pillarPlanTitle: 'Pianificare e creare',
      pillarPlanText:
        'Trasformi una frase in una settimana di piani, diapositive e schede, allineati agli standard che sceglie.',
      pillarTeachTitle: 'Insegnare e coinvolgere',
      pillarTeachText:
        'Presenti dal vivo mentre gli studenti rispondono dal proprio dispositivo, usi 11 tipi di giochi educativi e registri le presenze con pochi tocchi.',
      pillarGradeTitle: 'Valutare e comunicare',
      pillarGradeText:
        'Importi una verifica in PDF, confermi i voti suggeriti dall’IA, stampi le pagelle e condivida i voti confermati con le famiglie.',
      testimonialsTitle: 'Cosa dicono gli insegnanti',
      translatedNote: 'Tradotto dall’inglese',
      teacherRole: 'Docente',
      metaTitle: 'TeacherHubPro: sistema operativo educativo intelligente',
      metaDescription:
        'Pianifichi lezioni, valuti, aiuti ogni studente e coinvolga le famiglie in un sistema operativo educativo intelligente. L’IA prepara, Lei decide.',
      featuresTitle: 'Tutto ciò che serve per una settimana di insegnamento',
      featuresIntro:
        'Un unico sistema connesso per pianificare, insegnare, valutare e comunicare con le famiglie.',
      howTitle: 'Come funziona',
      how1Title: 'Configuri le Sue classi',
      how1Text:
        "Aggiunga una classe e importi l'elenco degli studenti da un foglio di calcolo o da Google Classroom.",
      how2Title: "Lasci che l'IA prepari una bozza",
      how2Text:
        "Chieda un piano settimanale, diapositive, una scheda di esercizi, un quiz o un'intera settimana di preparazione. Ogni risultato è una bozza.",
      how3Title: 'Rivedere e usare',
      how3Text:
        'Modifichi ciò che vuole, poi insegni, assegni, valuti e condivida. Nulla raggiunge studenti o famiglie finché Lei non lo approva.',
      sourcesTitle: 'Un’IA di cui fidarsi, supportata da fonti',
      sources1Title: 'Supportata da fonti affidabili',
      sources1Text:
        'Con un clic, una scheda riceve link a siti web affidabili e adatti ai bambini, come NASA, Smithsonian, National Geographic e Khan Academy, che ne confermano i fatti.',
      sources2Title: 'Segnala ciò che non può confermare',
      sources2Text:
        'Ogni affermazione che quei siti non confermano viene elencata perché Lei la controlli.',
      sources3Title: 'L’ultima parola è Sua',
      sources3Text: 'Niente arriva agli studenti finché Lei non lo approva.',
      whoTitle: 'Pensato per',
      whoIntro: 'Docenti in classe, famiglie con istruzione parentale, tutor e intere scuole.',
      trustTitle: 'Dati degli studenti, trattati con cura',
      trustIntro: "Gli studenti sono minorenni e l'app è costruita tenendone conto.",
      trust1:
        'Studenti e genitori usano link privati, non account. I link sono casuali, conservati solo come hash e possono essere revocati.',
      trust2:
        'Ogni dato appartiene a una sola scuola e solo i docenti di quella scuola possono accedervi.',
      trust3:
        "All'IA viene inviato solo ciò che serve per un compito. Le analisi sugli studenti ricevono numeri, mai un nome.",
      trust4: "I voti e i suggerimenti dell'IA restano bozze finché un docente non li conferma.",
      trustMore: 'Visiti il centro fiducia',
      pricingTitle: 'Prezzi semplici',
      pricingIntro:
        'Inizi con una prova gratuita di {days} giorni. Non serve una carta di pagamento.',
      pricingSee: 'Vedi tutti i piani',
      faqTitle: 'Domande',
      faq1Q: 'Mi serve una carta di pagamento per la prova?',
      faq1A:
        'No. La prova Le dà accesso completo per 7 giorni; sceglie un piano solo se vuole continuare.',
      faq2Q: "L'IA valuta al posto mio?",
      faq2A:
        'Suggerisce punteggi e commenti per le risposte aperte. Lei conferma ogni voto prima che conti.',
      faq3Q: 'Quali lingue supporta?',
      faq3A:
        "TeacherHubPro è completamente disponibile in sette lingue: inglese, spagnolo, francese, portoghese, tedesco, italiano e cinese, e l'IA scrive nella lingua che Lei sceglie.",
      faq4Q: 'Funziona con Google Classroom?',
      faq4A:
        'Sì. Può importare gli elenchi degli studenti, pubblicare compiti e documenti Word, inviare presentazioni come Google Slides e creare quiz con Google Forms.',
      faq5Q: 'Può usarla tutta la mia scuola?',
      faq5A:
        "Sì. I piani Scuola e Distretto aggiungono i docenti a un'unica scuola, con pagine di amministrazione e importazione in blocco.",
      faq6Q: 'Posso fidarmi di ciò che scrive l’IA?',
      faq6A:
        'Può verificarlo. Con un clic, una scheda viene supportata da link a siti web affidabili e adatti ai bambini che ne confermano i fatti, e ciò che non confermano viene segnalato. Niente arriva agli studenti finché Lei non lo approva.',
      ctaTitle: 'La provi con le Sue classi',
      ctaText:
        "Configuri una classe in pochi minuti e lasci che l'IA prepari la bozza della Sua prossima settimana.",
    },
    freeTools: {
      faq1Q: 'Questi strumenti sono davvero gratuiti?',
      faq1A:
        'Sì. Usi il calcolatore di voti, il generatore di gruppi casuali e il creatore di rubriche quante volte vuole, senza account e senza prova.',
      faq2Q: 'Salvate quello che scrivo?',
      faq2A:
        'No. Ogni strumento funziona nel Suo browser, quindi nomi, voti e testi delle rubriche non ci arrivano mai. Quando chiude la pagina tutto sparisce: stampi o copi ciò che vuole conservare.',
      faq3Q: 'Posso usarli con la mia classe?',
      faq3A:
        'Sì. Estragga nomi o formi gruppi alla lavagna, stampi una rubrica da distribuire o controlli una media ponderata durante un colloquio con i genitori.',
      faq4Q: 'Cosa aggiunge TeacherHubPro?',
      faq4A:
        'Lo spazio di lavoro completo riunisce classi, registro dei voti, presenze e pagelle, e la sua IA prepara bozze di piani di lezione, schede di esercizi e quiz da rivedere. Inizi una prova gratuita per scoprirlo.',
      metaTitle: 'Strumenti gratuiti: voti, gruppi e rubriche',
      metaDescription:
        'Strumenti gratuiti per insegnanti, senza registrazione: media ponderata, gruppi casuali, estrazione di nomi e rubriche da stampare.',
      title: 'Strumenti gratuiti per insegnanti',
      intro: 'Usali subito, senza account.',
      open: 'Apri',
      privacy:
        'Tutto resta sul Suo computer: niente di ciò che scrive qui viene inviato a noi o salvato.',
      more: 'Altri strumenti gratuiti',
      gradeName: 'Calcolatore di voti',
      gradeMetaTitle: 'Calcolo della media ponderata dei voti: gratis',
      gradeMetaDescription:
        'Calcolatore gratuito della media ponderata: inserisca pesi e voti per vedere la percentuale finale, il voto in lettere e il GPA. Nulla lascia il Suo computer.',
      gradeSummary:
        'Categorie con il loro peso in entrata; percentuale finale, lettera e GPA in uscita.',
      gradeIntro:
        'Aggiunga ogni categoria con il suo peso e scriva i punteggi. Il voto finale si aggiorna mentre scrive.',
      category: 'Categoria {n}',
      name: 'Nome',
      weight: 'Peso (%)',
      scores: 'Punteggi',
      scoresHint: 'Uno per riga, come 18/20, 85 o 92%.',
      unread: '{count} non sono leggibili e sono esclusi.',
      addCategory: 'Aggiungi categoria',
      removeCategory: 'Rimuovi categoria',
      result: 'Voto finale',
      average: 'Media: {percent}%',
      noScores: 'Ancora nessun punteggio',
      letter: 'Lettera',
      gpa: 'GPA (scala 4,0)',
      empty: 'Scriva qualche punteggio per vedere il voto.',
      weightWarning:
        'I pesi sommano {total}%, non 100%, quindi ogni categoria conta in proporzione al suo peso.',
      gradeCta:
        'Il registro dei voti di TeacherHubPro fa questo calcolo per ogni studente mentre inserisci i voti, e compila le pagelle.',
      groupName: 'Generatore di gruppi casuali',
      groupMetaTitle: 'Generatore di gruppi casuali ed estrazione di nomi: gratis',
      groupMetaDescription:
        'Incolli l’elenco della classe per formare gruppi casuali o estrarre uno studente a caso. Gratis, senza registrazione, e i nomi restano sul Suo computer.',
      groupSummary: 'Incolli un elenco della classe, poi formi gruppi casuali o estragga un nome.',
      groupIntro:
        'Incolli i nomi, scelga come dividerli e prema il pulsante. Lo prema di nuovo per nuovi gruppi.',
      names: 'Nomi',
      namesHint: 'Uno per riga, o separati da virgole.',
      namesCount: '{count} nomi',
      splitBy: 'Dividi per',
      byCount: 'Numero di gruppi',
      bySize: 'Persone per gruppo',
      howMany: 'Quanti',
      make: 'Forma i gruppi',
      group: 'Gruppo {n}',
      pick: 'Estrai un nome',
      picked: 'Estratto: {name}',
      groupCta:
        'In TeacherHubPro gli elenchi delle Sue classi sono già pronti per presenze, voti e giochi dal vivo.',
      rubricName: 'Creatore di rubriche',
      rubricMetaTitle: 'Creatore di rubriche di valutazione gratis per insegnanti',
      rubricMetaDescription:
        'Crei una rubrica di valutazione con criteri e livelli propri, poi la stampi o la copi in un documento. Gratis, senza registrazione.',
      rubricSummary: 'Criteri e livelli in una griglia da stampare o copiare.',
      rubricIntro:
        'Dia un nome a criteri e livelli, descriva ogni casella, poi stampi o copi la rubrica.',
      rubricTitle: 'Titolo della rubrica',
      rubricTitleDefault: 'La mia rubrica',
      print: 'Stampa',
      copy: 'Copia come testo',
      copied: 'Copiato.',
      rubricCta: 'TeacherHubPro scrive rubriche con l’IA, le salva e le usa per valutare i temi.',
      faqTitle: 'Domande frequenti',
      relatedTitle: 'Altri strumenti gratuiti per insegnanti',
      gradeFaq1Q: 'Come si calcola la media ponderata?',
      gradeFaq1A:
        'La media di ogni categoria è il punteggio ottenuto diviso per quello possibile. Ogni media viene moltiplicata per il suo peso e il totale viene diviso per la somma dei pesi. Una categoria ancora senza voti non viene contata e le altre contano in proporzione al loro peso.',
      gradeFaq2Q: 'Quali voti in lettere e quale GPA usa?',
      gradeFaq2A:
        'A è dal 90% in su, B dall’80%, C dal 70% e D dal 60%; sotto il 60% è F. Il GPA è sulla scala 4,0: dal 90% in su è 4,0 e, in ogni fascia, ogni punto vale un decimo, quindi 85% corrisponde a 3,5.',
      gradeFaq3Q: 'I pesi devono sommare 100%?',
      gradeFaq3A:
        'No. Se sommano di più o di meno, ogni categoria conta comunque in proporzione al suo peso, e il calcolatore Le mostra il totale.',
      groupFaq1Q: 'Quanti nomi posso usare?',
      groupFaq1A: 'Fino a 200, uno per riga o separati da virgole.',
      groupFaq2Q: 'Posso formare gruppi di dimensione fissa?',
      groupFaq2A:
        'Sì. Scelga «Persone per gruppo» per gruppi di una certa dimensione, oppure «Numero di gruppi» per dividere la classe in quel numero di gruppi. Prema di nuovo il pulsante per un nuovo mix.',
      groupFaq3Q: 'I nomi vengono salvati da qualche parte?',
      groupFaq3A:
        'No. I gruppi vengono formati nel Suo browser; nulla di ciò che incolla viene inviato a noi o salvato.',
      rubricFaq1Q: 'Che cos’è una rubrica di valutazione?',
      rubricFaq1A:
        'Una guida alla valutazione: una tabella con i criteri valutati sul lato, i livelli di prestazione in alto e una descrizione di ogni livello per ogni criterio.',
      rubricFaq2Q: 'Come creo una rubrica qui?',
      rubricFaq2A:
        'Le dia un titolo, nomini criteri e livelli e descriva ogni casella. Poi prema Stampa, oppure Copia come testo per incollarla in un documento.',
      rubricFaq3Q: 'L’IA può scrivere la rubrica per me?',
      rubricFaq3A:
        'In TeacherHubPro sì: l’IA prepara una bozza di rubrica e Lei la modifica prima di usarla. Questo strumento gratuito è la versione manuale, senza account.',
    },
    home: {
      bestValue: 'Miglior rapporto qualità-prezzo',
      seeItWork: 'Guardalo all’opera',
      fullTour: 'Segui il tour completo, passo dopo passo',
      factTrial: 'Prova gratuita di {days} giorni',
      factNoCard: 'Nessuna carta di pagamento',
      factLanguages: '7 lingue',
      factSources: 'IA supportata da fonti affidabili',
      demoEyebrow: 'Guardalo all’opera',
      demoTitle: 'Una frase. Un’intera settimana.',
      demoIntro:
        'Scelga un compito e guardi TeacherHubPro svolgerlo. L’IA prepara bozze, e niente arriva a studenti o famiglie finché non lo approva Lei.',
      demoLabel: 'Demo',
      sampleNote: 'Classe di esempio, solo a scopo illustrativo.',
      replay: 'Rivedi',
      tabPrep: 'Pianifica la mia settimana',
      tabGrade: 'Correggi una verifica',
      tabGame: 'Avvia un gioco dal vivo',
      tabFamily: 'Informa le famiglie',
      prepTitle: 'Agente di preparazione',
      prepText:
        'Scriva una frase. Riceve un piano dal lunedì al venerdì, slide, schede, un quiz del venerdì e un’email per i genitori, pronti da controllare.',
      prepRule: 'Tutto resta una bozza finché non lo approva.',
      prepPrompt: 'Le frazioni per la mia classe quarta, settimana del 23 novembre',
      prepMon: 'Lun',
      prepTue: 'Mar',
      prepWed: 'Mer',
      prepThu: 'Gio',
      prepFri: 'Ven',
      prepDay1: 'Che cos’è una frazione?',
      prepDay2: 'Le frazioni sulla retta numerica',
      prepDay3: 'Frazioni equivalenti',
      prepDay4: 'Confrontare le frazioni',
      prepDay5: 'Ripasso e quiz',
      prepSlides: '5 presentazioni',
      prepWorksheets: '5 schede',
      prepQuiz: 'Quiz del venerdì',
      prepEmail: 'Email ai genitori',
      draft: 'Bozza',
      approved: 'Approvato',
      prepReview: 'Controlli ogni parte, cambi ciò che vuole, poi approvi.',
      prepApprove: 'Approva la settimana',
      prepDone: 'Approvato. Slide e schede sono pronte, e l’email ai genitori è stata inviata.',
      gradeTitle: 'Correzione con IA',
      gradeText:
        'Gli studenti rispondono da un link privato. L’IA suggerisce un voto e spiega perché, e Lei lo tiene o lo cambia con un clic.',
      gradeRule: 'Solo i voti che confermi arrivano al registro e alle pagelle.',
      gradeQuestionLabel: 'Domanda 4 · Risposta breve',
      gradeQuestion: 'Perché serve un denominatore comune prima di sommare 1/3 e 1/4?',
      gradeAnswerLabel: 'Risposta dello studente',
      gradeAnswer:
        'Perché le parti hanno dimensioni diverse, quindi non si possono sommare direttamente. Si trasformano entrambe in dodicesimi: 4/12 + 3/12 = 7/12.',
      gradeSuggestion: 'Suggerimento dell’IA',
      gradeReason1: 'Spiega perché le parti devono coincidere',
      gradeReason2: 'Denominatore comune e somma corretti',
      gradeReason3: 'Potrebbe nominare le «frazioni equivalenti»',
      gradeKeep: 'Tieni {score}',
      gradeChange: 'Cambia in {score}',
      gradeKept: 'Confermato da Lei · ora nel registro',
      gradeChanged: 'Cambiato in {score} da Lei · ora nel registro',
      gameTitle: 'Giochi dal vivo',
      gameText:
        'Avvii un gioco, mostri il PIN, e la classe entra da qualsiasi telefono, tablet o computer. I punteggi si aggiornano dal vivo.',
      gameRule: 'Gli studenti entrano con un PIN e il loro nome. Nessun account.',
      gameJoin: 'Entra su teacherhubpro.com/play',
      gameTeam1: 'Squadra Gufo',
      gameTeam2: 'Squadra Volpe',
      gameTeam3: 'Squadra Ape',
      gameQuestion: 'Quale è più grande?',
      gameEqual: 'Sono uguali',
      gameUnsure: 'Non si può dire',
      familyTitle: 'Portale per le famiglie',
      familyText:
        'Ogni famiglia riceve un link privato, di sola lettura, con i voti confermati e le presenze.',
      familyRule: 'I voti che Lei non ha confermato restano nascosti.',
      familyPortal: 'Portale per le famiglie · link privato',
      familyQuiz: 'Quiz sulle frazioni',
      familyReading: 'Diario di lettura, settimana 3',
      familyScience: 'Progetto di scienze',
      familyTest: 'Verifica dell’unità',
      familyHidden: 'Visibile dopo la conferma dell’insegnante',
      familyAttendance: 'Presenze in questo periodo',
      prepRow1: 'Piano delle lezioni, dal lunedì al venerdì',
      prepRow2: 'Slide e schede',
      prepRow3: 'Email ai genitori',
      ready: 'Pronto',
      waiting: 'In attesa di Lei',
      languagesEyebrow: 'Sette lingue, tradotte completamente',
      languagesWrites: 'L’IA scrive nella lingua che sceglie:',
      languagesPick: 'Scegli una lingua',
      pauseMotion: 'Mettere in pausa le animazioni',
      playMotion: 'Riprendere le animazioni',
      hello: 'Ciao, classe!',
      sampleTitle: 'Scheda sulle frazioni',
      toolsEyebrow: 'Funziona con ciò che usa già',
      toolsTitle: 'Si inserisce nella Sua giornata a scuola',
      toolsIntro: 'Invii il lavoro agli strumenti che i Suoi studenti aprono già.',
      toolsReady: 'Pronti all’uso',
      pathStep1: 'L’IA prepara',
      pathText1: 'Voti, piani ed email ai genitori iniziano come bozze.',
      pathStep2: 'Lei controlla',
      pathText2: 'Tienilo, cambialo o scartalo.',
      pathStep3: 'Lei approva',
      pathText3: 'Ogni approvazione è registrata con chi e quando.',
      pathStep4: 'Le famiglie lo vedono',
      pathText4: 'Solo i voti confermati arrivano a pagelle e portali.',
      save: 'Risparmi il {percent}%',
      stickyText: 'Provi tutti gli strumenti gratis per {days} giorni',
    },
    video: {
      title: 'Scopra TeacherHubPro in due minuti',
      note: 'Narrato in italiano, con sottotitoli: scelga CC nel lettore.',
      scriptTitle: 'Legga il testo del video',
    },
    feature: {
      lesson_planner: {
        title: 'Pianificatore di lezioni',
        text: 'Piani settimanali che seguono gli standard scelti da Lei, preparati dall’IA e modificati da Lei.',
      },
      courses: {
        title: 'Corsi',
        text: 'Corsi completi con unità, lezioni, immagini e domande di esercizio, preparati dall’IA e controllati da Lei.',
      },
      ai_assistant: {
        title: 'Assistente IA',
        text: 'Schede di esercizi, quiz, riassunti e attività nella Sua lingua.',
      },
      presentations: {
        title: 'Presentazioni',
        text: "Diapositive abbozzate dall'IA, presentate a schermo intero, stampate o inviate a Google Classroom.",
      },
      gradebook: {
        title: 'Registro dei voti e pagelle',
        text: 'Categorie ponderate, compiti e pagelle in PDF con il logo della Sua scuola.',
      },
      attendance: {
        title: 'Presenze',
        text: 'Presenze giornaliere con ritardi, assenze giustificate e report.',
      },
      assignments: {
        title: 'Verifiche online e valutazione con IA',
        text: "Crei domande o importi una verifica in PDF; gli studenti rispondono da un link; Lei conferma i voti suggeriti dall'IA.",
      },
      games: {
        title: 'Giochi e giochi dal vivo',
        text: 'Giochi educativi in molte modalità e giochi dal vivo in classe a cui gli studenti partecipano con un PIN.',
      },
      learning: {
        title: 'Percorsi di apprendimento',
        text: "Lezioni abbozzate dall'IA con verifiche di comprensione, assegnate agli studenti tramite link privati.",
      },
      interventions: {
        title: 'Supporto e interventi',
        text: 'Veda chi ha bisogno di aiuto, approvi un piano di supporto e verifichi se ha funzionato.',
      },
      families: {
        title: 'Portale per le famiglie',
        text: 'Ogni famiglia riceve un link privato, in sola lettura, ai voti confermati e alle presenze.',
      },
      command_center: {
        title: 'Centro di controllo',
        text: 'Le lezioni di oggi, cosa valutare, gli studenti che potrebbero aver bisogno di aiuto e suggerimenti.',
      },
      prep_agent: {
        title: 'Agente di preparazione',
        text: 'Una frase diventa una settimana: piano, diapositive, schede di esercizi, un quiz del venerdì e una email ai genitori da rivedere.',
      },
      schools: {
        title: 'Per le scuole',
        text: 'Gli amministratori scolastici gestiscono utenti e ruoli; importazione in blocco di docenti e studenti.',
      },
    },
    featuresPage: {
      howTitle: 'Come funziona',
      pointsTitle: 'Cosa ottiene',
      relatedTitle: 'Funzionalità correlate',
      tourLink: 'Veda ogni passaggio nella visita guidata',
      faqTitle: 'Domande frequenti',
      metaTitle: 'Funzionalità: piani, voti e IA | TeacherHubPro',
      metaDescription:
        'Pianificazione delle lezioni, strumenti di IA, voti, interventi, presenze e famiglie, in un sistema operativo educativo intelligente.',
      title: 'Funzionalità',
      intro: 'Tutto funziona insieme, dal primo piano di lezione alla famiglia a casa.',
      learnMore: 'Scopra di più su {feature}',
      allFeatures: 'Tutte le funzionalità',
    },
    included: {
      title: 'Tutto incluso',
      intro: 'Tutte le funzioni che TeacherHubPro offre oggi, in un’unica lista.',
      prepAgent:
        'Agente di preparazione: una frase diventa una settimana di piani di lezione, slide, schede, un quiz del venerdì e un’email per le famiglie, pronti da rivedere',
      planner:
        'Pianificatore di lezioni con IA e standard Common Core, di Porto Rico e del Texas, gli elenchi disponibili per Washington, New Jersey e Montana, o quello della Sua scuola, in layout semplice o classico',
      courses:
        'Corsi: corsi completi con unità e lezioni secondo i Suoi standard, con letture, immagini e domande di esercizio preparate dall’IA, condivisi con link privati',
      assistant:
        'Assistente IA per schede, quiz, riassunti e attività, con supporto per chi impara l’inglese (ESL)',
      presentations:
        'Presentazioni con IA da mostrare a schermo intero, stampare, scaricare in PowerPoint o inviare a Google Classroom',
      tests:
        'Verifiche online a cui gli studenti rispondono da un link privato; scriva le domande o importi una verifica in PDF',
      aiGrading:
        'Correzione con IA delle risposte aperte, come suggerimenti che l’insegnante conferma',
      gradebook: 'Registro dei voti ponderato e pagelle in PDF con il logo della Sua scuola',
      attendance: 'Presenze giornaliere con ritardi, assenze giustificate e report',
      games:
        'Giochi educativi in molte modalità e giochi dal vivo in classe a cui gli studenti accedono con un PIN',
      learning:
        'Percorsi di apprendimento: lezioni scritte dall’IA con verifiche, assegnate tramite link privati',
      families:
        'Portale famiglie: un link privato di sola lettura con voti confermati e presenze, più aggiornamenti settimanali via email',
      interventions:
        'Supporto e interventi: gruppi in base al livello su ogni standard, piani di supporto preparati dall’IA che Lei approva e verifiche di controllo con i punteggi prima e dopo',
      commandCenter:
        'Centro di comando: le lezioni di oggi, cosa correggere e gli studenti che potrebbero aver bisogno di aiuto',
      subPacket: 'Pacchetti per i supplenti',
      listen: 'Ascolta: piani e materiali letti ad alta voce',
      google:
        'Integrazione con Google: accesso con Google, Google Classroom (importa le classi, pubblica compiti, documenti Word e presentazioni), quiz in Google Moduli e file nel Suo Google Drive',
      canva:
        'Canva: apra presentazioni e schede di lavoro nel Suo account Canva come design modificabili',
      microsoft:
        'Microsoft OneDrive: salvi presentazioni in PowerPoint e schede di lavoro in Word nel Suo OneDrive',
      teams:
        'Microsoft Teams, per le scuole che usano Teams in classe: su richiesta, importi gli elenchi della classe da una classe di Teams e condivida compiti con essa. L’amministratore IT della Sua scuola approva il collegamento una sola volta.',
      languages:
        'Sette lingue: inglese, spagnolo, francese, portoghese, tedesco, italiano e cinese; l’IA scrive nella lingua che sceglie',
      privacy:
        'Nessun account per studenti o famiglie: link privati salvati solo come hash, revocabili e con scadenza; pensato per FERPA e COPPA',
      aiDrafts:
        'L’IA suggerisce, l’insegnante decide: voti, analisi ed email alle famiglie restano bozze finché non le approva',
      schools:
        'Per scuole e distretti: pagine di amministrazione, ruoli e importazione in blocco di insegnanti e studenti',
      audiences: 'Per insegnanti, scuole, tutor e famiglie che fanno istruzione parentale',
    },
    features: {
      'prep-agent': {
        faq1Q: 'Quanto tempo ci vuole?',
        faq1A:
          'L’agente lavora in background e mostra i progressi passo dopo passo: il piano, poi diapositive e schede, il quiz e l’email. La pagina si aggiorna da sola, così Lei può continuare a lavorare.',
        faq2Q: 'Le bozze possono contenere errori?',
        faq2A:
          'Sì. Le bozze dell’IA possono contenere errori, ed è per questo che Lei legge ciascuna prima di pubblicarla. I codici degli standard provengono dagli elenchi ufficiali, e ogni scheda può essere supportata da fonti affidabili in un clic.',
        faq3Q: 'Cosa succede dopo la pubblicazione?',
        faq3A:
          'Ogni bozza che ha tenuto viene salvata nel Suo account, e può modificarla nel Suo editor abituale come qualsiasi cosa creata da Lei.',
        faq4Q: 'E se l’agente si ferma prima di finire?',
        faq4A:
          'Prema «Riprendi» per continuare da dove si era fermato, oppure «Riprova» per ricominciare la preparazione da capo.',
        metaDescription:
          'Scriva una frase sulla prossima settimana. L’Agente di preparazione abbozza piano, diapositive, schede, quiz del venerdì ed email ai genitori.',
        metaTitle: 'Agente di preparazione: una settimana da una frase',
        title: 'Agente di preparazione',
        description:
          'Una frase diventa una settimana: piano, diapositive, schede di esercizi, un quiz del venerdì e un’email ai genitori da rivedere.',
        intro:
          'Scriva una frase sulla prossima settimana. L’Agente di preparazione abbozza l’intera settimana mentre Lei fa altro, e nulla parte senza la Sua approvazione.',
        p1Title: 'Una frase, una settimana completa',
        p1Text:
          'Scelga la classe, la settimana e quante lezioni. Indichi cosa tratta la settimana, ad esempio «Unità 3 di storia: la guerra di secessione americana», e scelga materia, livello e lingua delle bozze.',
        p2Title: 'Tutto ciò che serve alla settimana',
        p2Text:
          'Un piano settimanale, diapositive e una scheda per ogni lezione, un quiz del venerdì archiviato nella categoria del registro dei voti che sceglie, e un’email per le famiglie. Escluda tutto ciò che non Le serve.',
        p3Title: 'Lei approva prima che parta qualsiasi cosa',
        p3Text:
          'Selezioni cosa tenere, legga ogni bozza e modifichi l’email per le famiglie. Nulla viene pubblicato o inviato finché Lei non lo approva.',
        p4Title: 'Le famiglie nella propria lingua',
        p4Text:
          'L’IA può tradurre l’email per le famiglie nella lingua di ciascuna. Lei controlla ogni traduzione prima dell’invio; le famiglie senza traduzione ricevono la Sua email così come l’ha scritta.',
      },
      games: {
        faq1Q: 'Gli studenti hanno bisogno di un account?',
        faq1A:
          'No. In un gioco dal vivo entrano con un PIN e scelgono il proprio nome dall’elenco della classe. Per esercitarsi al proprio ritmo, giocano dal loro link privato di studente.',
        faq2Q: 'I giochi possono contare come voti?',
        faq2A:
          'Sì, se lo desidera. Le partite giocate dal link dello studente possono contare come tentativo migliore, primo tentativo o media dei tentativi, e quei voti attendono la Sua conferma. I giochi dal vivo sono esercitazione e non diventano mai voti.',
        faq3Q: 'Gli studenti possono giocare dal telefono?',
        faq3A:
          'Sì. I giochi funzionano nel browser su telefoni, tablet e computer, senza nulla da installare.',
        faq4Q: 'In quali lingue possono essere i giochi?',
        faq4A:
          'L’IA abbozza i contenuti dei giochi nella lingua che sceglie: inglese, spagnolo, francese, portoghese, tedesco, italiano o cinese.',
        metaDescription:
          'Undici modalità di gioco con una spiegazione per ogni risposta, monitoraggio degli standard e giochi dal vivo in classe a cui si entra con un PIN.',
        metaTitle: 'Giochi educativi e giochi dal vivo in classe',
        title: 'Giochi e giochi dal vivo',
        description:
          'Giochi educativi in molte modalità e giochi dal vivo in classe a cui gli studenti partecipano con un PIN.',
        intro:
          'Trasformi qualsiasi argomento in un gioco in pochi minuti, poi giochi insieme alla classe sullo schermo grande o lasci che gli studenti si esercitino da soli.',
        p1Title: 'Undici modalità di gioco',
        p1Text:
          'Quiz, contro il tempo, vero o falso, completa gli spazi, flashcard, abbinamenti, memory, cerca parole, cruciverba, sequenza e smista nei gruppi. Scriva Lei le domande o lasci che l’IA le abbozzi.',
        p2Title: 'Un «perché» per ogni risposta',
        p2Text:
          'Dopo una partita, gli studenti vedono cosa hanno sbagliato, con la risposta giusta e una breve spiegazione. L’IA può abbozzare le spiegazioni, che Lei legge e modifica.',
        p3Title: 'Giochi dal vivo sullo schermo grande',
        p3Text:
          'Gli studenti entrano con un PIN di 6 cifre e toccano il proprio nome nel Suo elenco della classe. Rispondono dal proprio dispositivo, con punti per velocità e serie di risposte corrette, e lo schermo grande mostra come ha risposto la classe.',
        p4Title: 'Copertura degli standard',
        p4Text:
          'Associ le domande agli standard e veda come è andata la classe su ciascuno, con un clic per rispiegare ciò che richiede più lavoro.',
      },
      'learning-paths': {
        faq1Q: 'I punteggi delle verifiche vanno nel registro dei voti?',
        faq1A:
          'No. I percorsi di apprendimento servono solo per esercitarsi, quindi i punteggi delle verifiche non vanno mai nel registro dei voti.',
        faq2Q: 'Posso stampare un percorso?',
        faq2A: 'Sì. Stampi qualsiasi percorso, con le soluzioni se le desidera.',
        faq3Q: 'Cosa viene inviato all’IA?',
        faq3A:
          'Solo ciò che serve al compito. Le richieste e i lavori degli studenti non vengono mai registrati nei log, e l’analisi dello studente viene abbozzata solo a partire dai numeri.',
        faq4Q: 'Cosa succede a un percorso precedente?',
        faq4A:
          'Quando assegna un nuovo percorso in una materia, il percorso precedente dello studente in quella materia viene archiviato, così vede sempre quello attuale.',
        metaDescription:
          'Brevi lezioni con verifiche, abbozzate dall’IA al livello di ogni studente, riviste dal docente e assegnate tramite un link privato.',
        metaTitle: 'Percorsi di apprendimento personalizzati per ogni studente',
        title: 'Percorsi di apprendimento',
        description:
          'Lezioni abbozzate dall’IA con verifiche di comprensione, assegnate agli studenti tramite link privati.',
        intro:
          'Dia a ogni studente una breve serie di lezioni al suo livello, e scopra chi potrebbe aver bisogno di aiuto prima che si veda nei voti.',
        p1Title: 'Abbozzati per ogni studente',
        p1Text:
          'Scelga uno studente o tutta la classe, la materia, il livello e il numero di lezioni. L’IA abbozza un percorso per ogni studente al suo livello; lasci vuoto l’argomento per proseguire da dove si trova ciascuno.',
        p2Title: 'Lei rivede prima che gli studenti lo vedano',
        p2Text:
          'Modifichi la lettura, l’obiettivo e ogni domanda di verifica, poi assegni il percorso. Compare sul link privato dello studente solo dopo che Lei lo ha assegnato.',
        p3Title: 'Si adatta mentre imparano',
        p3Text:
          'Gli studenti leggono ogni lezione, rispondono a una breve verifica e vedono il proprio punteggio. Il percorso successivo si adatta ai risultati, su cinque livelli per ogni materia.',
        p4Title: 'Analisi sugli studenti',
        p4Text:
          'La pagina di ogni studente riunisce voti, presenze e note, e un riepilogo dell’IA suggerisce i prossimi passi da valutare.',
      },
      'command-center': {
        faq1Q: 'Devo configurarlo?',
        faq1A:
          'No. Si compila da solo con le Sue classi, gli orari, le presenze, i compiti e i piani di lezione man mano che usa TeacherHubPro.',
        faq2Q: 'Chi vede l’elenco degli studenti che potrebbero aver bisogno di aiuto?',
        faq2A: 'Compare solo nell’app del docente. Studenti e famiglie non lo vedono mai.',
        faq3Q: 'Che cos’è Studente 360?',
        faq3A:
          'Una pagina per ogni studente con media, presenze, lavori mancanti, una cronologia e le Sue note private.',
        faq4Q: 'Funziona sul telefono?',
        faq4A: 'Sì. TeacherHubPro funziona nel browser su telefoni, tablet e computer.',
        metaDescription:
          'Lezioni di oggi, presenze, lavori da correggere, studenti che potrebbero aver bisogno di aiuto e lezioni della settimana in un’unica dashboard.',
        metaTitle: 'Centro di controllo: la giornata in una schermata',
        title: 'Centro di controllo',
        description:
          'Le lezioni di oggi, cosa valutare, gli studenti che potrebbero aver bisogno di aiuto e suggerimenti.',
        intro:
          'Le classi di oggi, le presenze, i lavori da valutare, gli studenti che potrebbero aver bisogno di aiuto e le Sue prossime lezioni, insieme in un’unica schermata.',
        p1Title: 'Le lezioni di oggi',
        p1Text:
          'Ogni classe che ha lezione oggi, con l’ora, il numero di studenti e se l’appello è già stato fatto, più un pulsante per farlo.',
        p2Title: 'Cosa valutare',
        p2Text:
          'I lavori consegnati che La aspettano, i compiti senza voto e ciò che è in ritardo, ciascuno a un clic di distanza.',
        p3Title: 'Studenti che potrebbero aver bisogno di aiuto',
        p3Text:
          'Un elenco basato su voti bassi e insufficienti, lavori mancanti, assenze e ritardi, così può intervenire per tempo. È un segnale per Lei, mai un’etichetta visibile a studenti o famiglie.',
        p4Title: 'Suggerimenti e prossimi passi',
        p4Text:
          'Suggerimenti contrassegnati come urgenti, a breve o quando può, le Sue lezioni dei prossimi 7 giorni e un promemoria quando una preparazione settimanale è pronta da rivedere.',
      },
      'online-tests': {
        faq1Q: 'Gli studenti vedono il voto suggerito dall’IA?',
        faq1A:
          'No. Un suggerimento resta una bozza finché Lei non lo conferma o lo modifica. Solo i voti confermati arrivano al registro dei voti, alle pagelle e alle famiglie.',
        faq2Q: 'Il PDF che carico viene conservato?',
        faq2A: 'No. Il PDF viene eliminato non appena le sue domande sono state lette.',
        faq3Q: 'E se uno studente condivide il proprio link?',
        faq3A:
          'Disattivi il link o lo sostituisca con uno nuovo. Il vecchio link smette subito di funzionare.',
        faq4Q: 'I lavori degli studenti vengono inviati all’IA?',
        faq4A:
          'Solo ciò che serve alla valutazione. I nomi degli studenti non vengono inviati quando non servono, e le richieste e i lavori degli studenti non vengono registrati nei log.',
        metaDescription:
          'Trasformi una verifica in PDF in un compito online, la condivida con link privati per gli studenti e confermi i voti suggeriti dall’IA.',
        metaTitle: 'Verifiche online con voti suggeriti dall’IA',
        title: 'Verifiche online e valutazione con IA',
        description:
          'Crei domande o importi una verifica in PDF; gli studenti rispondono da un link; Lei conferma i voti suggeriti dall’IA.',
        intro:
          'Trasformi la verifica che ha già in un compito online, e dedichi il tempo della correzione alle risposte che hanno bisogno di Lei.',
        p1Title: 'Da PDF a verifica online',
        p1Text:
          'Carichi una scheda o una verifica in PDF. L’IA ne estrae le domande in un editor dove Lei controlla ciascuna prima di salvare. Oppure scriva Lei le domande.',
        p2Title: 'Link privati per gli studenti',
        p2Text:
          'Ogni studente riceve un link privato, senza account né password. Ogni risposta è collegata allo studente giusto del Suo elenco della classe, e può sostituire o disattivare un link in qualsiasi momento.',
        p3Title: 'Qualsiasi dispositivo, con lettura ad alta voce',
        p3Text:
          'Gli studenti rispondono da telefono, tablet o computer e consegnano. Le domande possono essere lette ad alta voce per gli studenti che imparano meglio ascoltando.',
        p4Title: 'L’IA suggerisce, Lei decide',
        p4Text:
          'Le domande a scelta si correggono da sole. Per le risposte scritte l’IA suggerisce un punteggio e un commento, e nulla conta finché Lei non lo conferma o lo modifica.',
      },
      interventions: {
        faq1Q: 'Come fa a sapere chi ha bisogno di aiuto?',
        faq1A:
          'Con regole fisse, non con l’IA. Aggiunga gli standard alle Sue domande e confermi i voti. I compiti più recenti su uno standard decidono ogni livello: dall’80% in su è acquisito, dal 70 al 79% è da esercitare e sotto il 70% è da rispiegare.',
        faq2Q: 'L’IA vede i nomi dei miei studenti?',
        faq2A:
          'No. Per preparare un piano di supporto vede lo standard, la dimensione del gruppo, l’intervallo dei punteggi, le domande più sbagliate e le aree in cui qualcuno ha dei supporti, mai i nomi.',
        faq3Q: 'E se non ci sono abbastanza informazioni su uno studente?',
        faq3A:
          'Lo studente risulta senza prove sufficienti finché Lei non conferma altri voti su quello standard. TeacherHubPro non tira mai a indovinare un livello.',
        faq4Q: 'TeacherHubPro fa diagnosi sugli studenti?',
        faq4A:
          'No. È Lei a scegliere ciò che aiuta uno studente e ad annotare ciò che osserva. Non dà mai una diagnosi né un’etichetta, e ogni decisione è Sua.',
        metaDescription:
          'Veda chi ha bisogno di aiuto su ogni standard, approvi un piano di supporto preparato dall’IA e confronti i punteggi prima e dopo.',
        metaTitle: 'Interventi e piani di supporto per gli studenti',
        title: 'Supporto e interventi',
        description:
          'Gruppi per livello, piani di supporto che Lei approva e una verifica che mostra se hanno funzionato.',
        intro:
          'Veda quali studenti hanno bisogno di aiuto, intervenga con un piano che Lei approva e verifichi se ha funzionato.',
        p1Title: 'Veda chi ha bisogno di cosa',
        p1Text:
          'I voti confermati raggruppano la classe per ogni standard: supporto mirato, rinforzo o potenziamento, con le prove di ogni livello.',
        p2Title: 'Un piano pronto da usare',
        p2Text:
          'L’IA prepara un obiettivo, una strategia e attività a tempo per il gruppo. Lei lo modifica e lo approva, poi crea la sua scheda, il suo quiz o il suo gioco.',
        p3Title: 'Supporti, non etichette',
        p3Text:
          'Attivi gli strumenti di cui uno studente ha bisogno, come lettere facili da leggere, una domanda alla volta e lettura ad alta voce, oppure dia una versione adattata di un compito o di un gioco.',
        p4Title: 'Verifichi se ha funzionato',
        p4Text:
          'Scelga una verifica di controllo per confrontare il punteggio di ogni studente prima e dopo il piano, poi registri l’esito.',
      },
      'family-portal': {
        faq1Q: 'Le famiglie hanno bisogno di un account?',
        faq1A:
          'No. Ogni famiglia riceve un link privato, che Lei può sostituire o disattivare in qualsiasi momento.',
        faq2Q: 'In quali lingue è disponibile il portale?',
        faq2A:
          'Inglese, spagnolo, francese, portoghese, tedesco, italiano e cinese. Gli avvisi e gli aggiornamenti settimanali possono anche essere inviati via email a ogni famiglia nella sua lingua.',
        faq3Q: 'Le famiglie possono vedere i voti suggeriti dall’IA?',
        faq3A: 'No. Le famiglie vedono solo i voti che Lei ha confermato.',
        faq4Q: 'Posso stampare l’elenco delle persone autorizzate al ritiro?',
        faq4A:
          'Sì. Registri i genitori e i contatti di emergenza di ogni studente e stampi l’elenco per il ritiro. Le famiglie controllano il proprio nel portale, con i numeri di telefono parzialmente nascosti.',
        metaDescription:
          'Le famiglie vedono voti confermati, presenze, notizie della scuola, moduli e messaggi tramite un link privato, senza bisogno di un account.',
        metaTitle: 'Portale per le famiglie: voti, presenze e notizie',
        title: 'Portale per le famiglie',
        description:
          'Ogni famiglia riceve un link privato, in sola lettura, ai voti confermati e alle presenze.',
        intro:
          'Renda le famiglie parte dell’apprendimento: voti confermati, notizie della scuola, messaggi e idee da provare a casa, nella loro lingua e senza account.',
        p1Title: 'Voti e presenze',
        p1Text:
          'Ogni famiglia vede i voti confermati e le presenze dei propri figli. I voti suggeriti dall’IA non compaiono mai finché Lei non li conferma.',
        p2Title: 'Le notizie della scuola in un unico posto',
        p2Text:
          'Avvisi, il calendario scolastico dei prossimi 90 giorni, il menù della mensa con le note sugli allergeni, e moduli e autorizzazioni, tutto nel portale.',
        p3Title: 'Firme e consensi',
        p3Text:
          'Le famiglie firmano moduli, autorizzazioni e pagelle dal telefono digitando il proprio nome. Lei vede chi ha risposto, invia un promemoria agli altri e scarica il registro.',
        p4Title: 'Messaggi con l’insegnante',
        p4Text:
          'Le famiglie scrivono all’insegnante dei propri figli dal portale e l’insegnante risponde nell’app. Le email avvisano solo che c’è un messaggio in attesa, mai cosa dice.',
      },
      courses: {
        faq1Q: 'Posso usare i miei standard?',
        faq1A:
          'Sì. Scelga la lista di standard del corso, anche quella della Sua scuola. L’IA usa solo codici reali di quella lista.',
        faq2Q: 'Le domande di esercizio fanno media?',
        faq2A:
          'No. Sono solo esercizio, e gli studenti vedono le risposte giuste dopo aver finito la lezione.',
        faq3Q: 'Quante immagini può creare l’IA?',
        faq3A:
          'Fino a 30 illustrazioni per docente ogni mese. I diagrammi e le Sue immagini non hanno un limite mensile.',
        faq4Q: 'Posso riutilizzare un corso l’anno prossimo?',
        faq4A: 'Sì. Copi il corso per un’altra classe o un altro anno e cambi ciò che desidera.',
        metaDescription:
          'Crei un corso completo da un titolo: l’IA prepara unità, lezioni, immagini e domande di esercizio secondo i Suoi standard, e Lei controlla tutto.',
        metaTitle: 'Creazione di corsi con IA per docenti',
        title: 'Corsi',
        description:
          'Corsi completi con immagini e domande di esercizio, condivisi con un link privato.',
        intro:
          'Crei un corso completo da un solo titolo. L’IA propone le unità e le lezioni, e Lei decide che cosa vedono gli studenti.',
        p1Title: 'Un corso completo da un titolo',
        p1Text:
          'Scriva un titolo e scelga la materia e la classe. L’IA propone le unità e le lezioni con gli standard della Sua lista, oppure Lei scrive le Sue.',
        p2Title: 'Lezioni con immagini ed esercizi',
        p2Text:
          'L’IA scrive la lettura, un’illustrazione e domande di esercizio. Può anche disegnare un diagramma, caricare una Sua immagine e aggiungere le Sue presentazioni, i compiti e i giochi.',
        p3Title: 'Prima controlla Lei',
        p3Text:
          'Una lezione scritta dall’IA resta nascosta finché Lei non dice che è pronta. Aggiunga fonti affidabili con un clic, oppure le Sue.',
        p4Title: 'Veda chi ha finito',
        p4Text:
          'Gli studenti aprono il corso da un link privato e procedono lezione per lezione. Lei vede chi ha finito ognuna e chi potrebbe avere bisogno di aiuto.',
      },
      'lesson-planning': {
        faq1Q: 'Quali standard posso usare?',
        faq1A:
          'Common Core, Porto Rico e Texas. Anche inglese, matematica e studi sociali per Washington; inglese e matematica per il New Jersey; studi sociali e informatica per il Montana. In ogni altro Stato, usi il Common Core o aggiunga l’elenco della Sua scuola. I codici provengono dagli elenchi ufficiali, e l’IA non ne inventa mai uno.',
        faq2Q: 'Posso stampare i miei piani?',
        faq2A:
          'Sì. Scelga un formato di piano semplice o classico, poi lo stampi o lo salvi in PDF. Può anche salvare i Suoi modelli e duplicare una settimana.',
        faq3Q: "E se la bozza dell'IA non mi piace?",
        faq3A:
          'Modifichi qualsiasi parte, chieda una nuova bozza o scriva il piano da sé. Nulla viene salvato finché non lo salva Lei.',
        faq4Q: "Può pianificare un'intera settimana per me?",
        faq4A:
          "Sì. L'Agente di preparazione trasforma una frase sulla prossima settimana in piani, diapositive, schede, un quiz del venerdì e un'email per le famiglie, tutto in bozza da rivedere.",
        metaDescription:
          'Piani settimanali con gli standard Common Core, di Porto Rico, Texas, Washington, New Jersey o Montana, preparati dall’IA e modificati da Lei.',
        metaTitle: "Pianificazione delle lezioni con l'IA",
        title: 'Pianificazione delle lezioni',
        description:
          'Piani settimanali con gli standard Common Core, di Porto Rico, Texas, Washington, New Jersey o Montana, preparati dall’IA e modificati da Lei.',
        intro:
          'Pianifichi una settimana in pochi minuti, segua i Suoi standard e veda tutto l’anno in una mappa: pianificato, insegnato, verificato e appreso.',
        p1Title: 'Piani settimanali e di inglese conversazionale',
        p1Text:
          'Obiettivi, competenze, standard e attività giorno per giorno, nel formato che i docenti già usano.',
        p2Title: "L'IA abbozza, Lei decide",
        p2Text:
          'Chieda una bozza per la Sua materia, classe e argomento; nulla viene salvato finché Lei non lo modifica e lo salva.',
        p3Title: 'Codici di standard reali',
        p3Text:
          'I codici provengono dall’elenco ufficiale che Lei sceglie o da quello della Sua scuola. Sono verificati, mai inventati.',
        p4Title: 'Modelli, cartelle e stampa',
        p4Text:
          'Salvi modelli, organizzi i piani in cartelle, duplichi una settimana, consulti un calendario e stampi o salvi in PDF.',
      },
      gradebook: {
        faq1Q: 'Posso usare le categorie di valutazione della mia scuola?',
        faq1A:
          'Sì. Imposti categorie e pesi propri per ogni classe, oppure parta da quelli standard. Le medie seguono quei pesi.',
        faq2Q: 'Cosa vedono le famiglie?',
        faq2A:
          "Solo i voti che Lei ha confermato. I voti suggeriti dall'IA restano bozze finché non li approva, quindi non arrivano mai sulle pagelle né nei link delle famiglie.",
        faq3Q: "Cosa c'è in una pagella?",
        faq3A:
          'I voti di ogni studente per il semestre, con il logo della Sua scuola e i Suoi commenti, in un PDF da stampare o condividere.',
        faq4Q: 'Funziona con le verifiche online?',
        faq4A:
          "Sì. Le domande chiuse vengono corrette in automatico, l'IA suggerisce i punteggi per le risposte aperte e i punteggi che Lei conferma vanno nel registro dei voti.",
        metaDescription:
          'Un registro dei voti con categorie ponderate e compiti, che trasforma i voti confermati dal docente in pagelle PDF per ogni studente.',
        metaTitle: 'Registro dei voti e pagelle per docenti',
        title: 'Registro dei voti e pagelle',
        description: 'Categorie ponderate, compiti, voti e pagelle in PDF.',
        intro:
          'Voti che si sommano nel modo in cui li calcola la Sua scuola e che mostrano come progredisce ogni studente su ogni standard verificato.',
        p1Title: 'Categorie ponderate',
        p1Text: 'Imposti categorie e pesi per ogni classe, oppure parta da quelli standard.',
        p2Title: 'Punti reali, medie reali',
        p2Text:
          'Ogni compito mantiene il proprio punteggio massimo e le medie usano i pesi delle categorie.',
        p3Title: 'Pagelle',
        p3Text:
          'Pagelle in PDF per semestre, con il logo della Sua scuola e i commenti del docente.',
        p4Title: 'Solo voti confermati',
        p4Text:
          "I voti suggeriti dall'IA restano bozze; le pagelle e le famiglie vedono solo i voti che Lei ha confermato.",
      },
      attendance: {
        faq1Q: "Quanto tempo richiede l'appello?",
        faq1A:
          'Pochi secondi. Tutti partono come presenti, quindi segna solo chi è assente, in ritardo o giustificato, con i minuti di ritardo e una nota quando serve.',
        faq2Q: "Posso correggere un errore dopo l'invio?",
        faq2A:
          'Sì. Un giorno inviato viene bloccato per evitare modifiche per errore. Lo riapra, lo corregga e lo invii di nuovo.',
        faq3Q: 'Un ritardo conta come assenza?',
        faq3A:
          'No. Un ritardo conta come presenza nel tasso di frequenza, e il report di ogni studente mostra ritardi e assenze separatamente.',
        faq4Q: 'Le famiglie possono vedere le presenze?',
        faq4A:
          'Sì. Il link privato del portale per le famiglie mostra le presenze del figlio insieme ai voti che Lei ha confermato.',
        metaDescription:
          'Presenze giornaliere con presente, assente, in ritardo e giustificato, e report.',
        metaTitle: 'Registro presenze giornaliero per docenti',
        title: 'Presenze',
        description:
          'Presenze giornaliere con presente, assente, in ritardo e giustificato, e report.',
        intro: "Registri le presenze in pochi secondi e osservi l'andamento nel tempo.",
        p1Title: 'Foglio giornaliero rapido',
        p1Text: 'Tutti partono come presenti; segni gli altri, con i minuti di ritardo e le note.',
        p2Title: 'Inviare e riaprire',
        p2Text: 'Un giorno inviato resta bloccato finché Lei non lo riapre.',
        p3Title: 'Report',
        p3Text: 'I conteggi e il tasso di presenza di ogni studente nei giorni che sceglie.',
        p4Title: 'Alimenta il Centro di controllo',
        p4Text:
          "Assenze e ritardi contano per l'elenco degli studenti a rischio nella Sua dashboard.",
      },
      'ai-tools': {
        faq1Q: "Cosa può creare l'IA?",
        faq1A:
          'Schede di esercizi, quiz, riassunti, attività, piani di lezione, diapositive, contenuti per i giochi e lezioni dei percorsi di apprendimento, nella lingua che sceglie.',
        faq2Q: "L'IA valuta i miei studenti?",
        faq2A:
          'No. Suggerisce un punteggio e un commento per le risposte aperte. Lei conferma o modifica ciascuno, e contano solo i voti confermati.',
        faq3Q: "Le informazioni sugli studenti vengono inviate all'IA?",
        faq3A:
          'Solo ciò che serve al compito. I nomi degli studenti non vengono inviati quando non servono, e le richieste e i lavori degli studenti non vengono registrati nei log.',
        faq4Q: 'Può trasformare la mia verifica cartacea in una verifica online?',
        faq4A:
          "Sì. Carichi la verifica in PDF. L'IA la divide in domande che Lei rivede prima che gli studenti le vedano, e il PDF viene eliminato dopo la lettura.",
        metaDescription:
          'Schede di esercizi, quiz, riassunti, attività, diapositive, giochi e suggerimenti di valutazione.',
        metaTitle: 'Strumenti di IA per schede, quiz e diapositive',
        title: 'Strumenti di IA',
        description:
          'Schede di esercizi, quiz, riassunti, attività, diapositive, giochi e suggerimenti di valutazione.',
        intro:
          'Un’IA che parte dal Suo argomento, dalla Sua classe e dai Suoi standard, e lascia a Lei ogni decisione.',
        p1Title: 'Assistente IA',
        p1Text:
          'Schede di esercizi, quiz, riassunti di argomenti, attività e piani di lezione nella lingua che sceglie. Supporti qualsiasi scheda con fonti affidabili in un clic.',
        p2Title: 'Da PDF a verifica online',
        p2Text:
          "Carichi una verifica in PDF; l'IA la divide in domande che Lei rivede prima che gli studenti le vedano.",
        p3Title: 'Suggerimenti di valutazione',
        p3Text:
          "L'IA suggerisce punteggi e commenti per le risposte aperte; Lei conferma o modifica ciascuno.",
        p4Title: 'Ascolto',
        p4Text:
          'Faccia leggere il testo ad alta voce per gli studenti che imparano meglio ascoltando.',
      },
      presentations: {
        faq1Q: "Posso modificare le diapositive create dall'IA?",
        faq1A:
          'Sì. Cambi qualsiasi testo, scelga layout con titolo, contenuto, due colonne o citazione, e aggiunga temi, emoji e transizioni.',
        faq2Q: 'Posso usarle in Google Slides, Canva o PowerPoint?',
        faq2A:
          'Invii una presentazione a un corso di Google Classroom come Google Slides, la apra nel Suo account Canva come design modificabile o la salvi su OneDrive come PowerPoint.',
        faq3Q: 'Posso presentare da TeacherHubPro?',
        faq3A:
          'Sì. Presenti a schermo intero nel browser, presenti dal vivo mentre gli studenti rispondono dal proprio dispositivo, oppure stampi una diapositiva per pagina.',
        faq4Q: 'In quali lingue possono essere le diapositive?',
        faq4A:
          "L'IA scrive le diapositive nella lingua che sceglie: inglese, spagnolo, francese, portoghese, tedesco, italiano o cinese.",
        metaDescription:
          "Diapositive abbozzate dall'IA, modificate, presentate, stampate o inviate a Google Classroom.",
        metaTitle: "Presentazioni e diapositive con l'IA per docenti",
        title: 'Presentazioni',
        description:
          "Diapositive abbozzate dall'IA, modificate, presentate, stampate o inviate a Google Classroom.",
        intro: 'Prepari in pochi minuti una presentazione per la lezione di domani.',
        p1Title: "Abbozzate dall'IA o partendo da zero",
        p1Text:
          'Indichi un argomento, una materia e una classe, oppure parta da una presentazione vuota.',
        p2Title: 'Layout e temi',
        p2Text: 'Layout con titolo, contenuto, due colonne e citazione, emoji, temi e transizioni.',
        p3Title: 'Presentare dal vivo, gli studenti rispondono',
        p3Text:
          'Presenti a schermo intero mentre gli studenti entrano con un PIN e rispondono dal proprio dispositivo a sondaggi, nuvole di parole, verifiche rapide e disegni. Al termine, l’IA può abbozzare un riepilogo di ciò che la classe non ha capito.',
        p4Title: 'Google Slides in Classroom',
        p4Text:
          'Invii una presentazione a un corso di Google Classroom come presentazione Google Slides consultabile dagli studenti.',
      },
      workflow: {
        faq1Q: 'Come aggiungo i miei studenti?',
        faq1A:
          "Importi un elenco da un file CSV o da Google Classroom, poi imposti l'orario di ogni classe.",
        faq2Q: "Che cos'è il Centro di controllo?",
        faq2A:
          'La Sua dashboard giornaliera: le lezioni di oggi, cosa resta da correggere, gli studenti che potrebbero aver bisogno di aiuto e le prossime lezioni.',
        faq3Q: "Che cos'è Studente 360?",
        faq3A:
          'Una pagina per ogni studente con media, presenze, lavori mancanti, una cronologia e le Sue note private.',
        faq4Q: "Cosa fa l'Agente di preparazione?",
        faq4A:
          "Lei scrive una frase sulla prossima settimana. L'agente prepara piani, diapositive, schede, un quiz del venerdì e un'email per le famiglie, e nulla viene pubblicato prima della Sua revisione. Ogni scheda può essere supportata da fonti affidabili in un clic.",
        metaDescription:
          "Classi, elenchi degli studenti, una dashboard giornaliera, Studente 360 e l'Agente di preparazione.",
        metaTitle: 'Flusso di lavoro pensato per i docenti',
        title: 'Flusso di lavoro pensato per i docenti',
        description:
          "Classi, elenchi degli studenti, una dashboard giornaliera, Studente 360 e l'Agente di preparazione.",
        intro: 'Meno clic, più insegnamento.',
        p1Title: 'Classi ed elenchi degli studenti',
        p1Text: 'Classi con orari ed elenchi degli studenti da un file CSV o da Google Classroom.',
        p2Title: 'Centro di controllo',
        p2Text:
          'Le lezioni di oggi, cosa resta da valutare, gli studenti che potrebbero aver bisogno di aiuto e le prossime lezioni.',
        p3Title: 'Studente 360',
        p3Text:
          'La media di uno studente, le presenze, i compiti mancanti, una cronologia e le Sue note private.',
        p4Title: 'Agente di preparazione',
        p4Text:
          "Scriva una frase sulla prossima settimana e riveda un'intera settimana di bozze prima di pubblicarle.",
      },
    },
    ai: {
      metaTitle: 'Funzionalità di IA | TeacherHubPro',
      metaDescription:
        "Cosa abbozza l'IA di TeacherHubPro, cosa le viene inviato e perché decide sempre il docente.",
      title: 'IA che abbozza, docenti che decidono',
      intro:
        'Ogni funzionalità di IA in TeacherHubPro produce una bozza. Lei rivede, modifica e approva prima che qualcosa raggiunga studenti o famiglie.',
      listTitle: "Cosa può abbozzare l'IA",
      planner: 'Piani di lezione settimanali con i codici degli standard scelti da Lei',
      assistant: 'Schede di esercizi, quiz, riassunti e attività',
      slides: 'Diapositive di presentazione',
      extractor: 'Domande di verifiche online da un PDF',
      grader: 'Punteggi e commenti suggeriti per le risposte aperte',
      games: 'Contenuti di gioco per ogni modalità di gioco',
      paths: 'Lezioni dei percorsi di apprendimento con verifiche di comprensione',
      insight: "Una breve analisi dell'andamento di uno studente, basata solo su numeri",
      prep: "Una settimana di piani, diapositive, schede di esercizi, un quiz e un'email ai genitori",
      principlesTitle: "Come usiamo l'IA",
      principle1: "Ciò che produce l'IA è sempre una bozza finché un docente non lo approva.",
      principle2:
        "All'IA vengono inviati solo i campi necessari a un compito; i nomi degli studenti non vengono inviati quando non servono.",
      principle3: 'Prompt, lavori degli studenti e dati personali non vengono scritti nei log.',
      principle4: "L'IA scrive nella lingua scelta dal docente.",
      principle5:
        'Supportata da fonti: le schede dell’Assistente IA e dell’Agente di preparazione possono mostrare link a siti web affidabili e adatti ai bambini che ne confermano i fatti, e segnalare ogni affermazione che quei siti non confermano.',
      governance: "Legga la nostra pagina sulla governance dell'IA",
    },
    useCasesPage: {
      faqTitle: 'Domande frequenti',
      faq1Q: 'Quale piano devo scegliere?',
      faq1A:
        'Un docente, un tutor o una famiglia con istruzione parentale usa il piano Individuale. Le scuole scelgono il piano Scuola da 10 docenti, i distretti il piano Distretto da 100. Ogni piano include tutte le funzioni.',
      faq2Q: 'Studenti o genitori hanno bisogno di un account?',
      faq2A:
        'No. Gli studenti aprono il lavoro da link privati e le famiglie ricevono un link al portale in sola lettura.',
      faq3Q: 'Posso provarlo prima di registrarmi?',
      faq3A:
        'Sì. Apra una scuola di esempio con una classe inventata per 24 ore, senza registrazione, oppure inizi una prova gratuita senza carta.',
      faq4Q: 'Quali lingue sono disponibili?',
      faq4A:
        "Inglese, spagnolo, francese, portoghese, tedesco, italiano e cinese, completamente tradotti, e l'IA scrive nella lingua che sceglie.",
      metaDescription:
        'Come docenti, famiglie con istruzione parentale, tutor e scuole usano TeacherHubPro per pianificare, valutare e condividere i progressi.',
      metaTitle: 'Per chi è TeacherHubPro: docenti, scuole e famiglie',
      title: "Casi d'uso",
      intro: 'TeacherHubPro per il Suo modo di insegnare.',
    },
    // Courses, as the homeschool page shows them.
    homeCourses: {
      cardTitle: 'Corsi con immagini',
      cardText:
        'Un corso completo per Suo figlio o Sua figlia: l’IA scrive le lezioni con immagini e domande di esercizio, e Lei decide che cosa mostrare.',
      title: 'Un corso completo per la Sua famiglia, pronto da insegnare',
      intro:
        'Scelga un argomento e la classe. L’IA crea il corso con standard, immagini e domande di esercizio, e Lei controlla ogni lezione.',
      faqQ: 'Posso creare un corso completo per i miei figli?',
      faqA: 'Sì. Scriva un titolo, scelga la materia e la classe, e l’IA propone le unità e le lezioni. Scrive ogni lezione con un’illustrazione e domande di esercizio. Lei può cambiare tutto, usare le Sue immagini, aggiungere fonti e vedere quali lezioni hanno finito i Suoi figli.',
    },
    useCases: {
      'classroom-teachers': {
        faq1Q: 'I miei studenti hanno bisogno di un account?',
        faq1A:
          'No. Gli studenti aprono il lavoro da un link privato e le famiglie ricevono un link al portale in sola lettura. I link sono salvati solo come hash, scadono e possono essere revocati.',
        faq2Q: 'Funziona con Google Classroom?',
        faq2A:
          'Sì. Importi gli elenchi da Google Classroom e invii presentazioni a un corso come Google Slides.',
        faq3Q: 'Posso creare giochi di ripasso?',
        faq3A:
          'Sì. Giochi educativi in molte modalità e giochi dal vivo in classe a cui gli studenti partecipano con un PIN.',
        faq4Q: 'Di quale piano ho bisogno?',
        faq4A:
          'Un docente usa il piano Individuale, mensile o annuale. Ogni piano include tutte le funzioni, e la prova gratuita non richiede carta.',
        metaDescription:
          "Piani di lezione, presenze, registro dei voti e pagelle, valutazioni proposte dall'IA che Lei conferma e link per le famiglie, tutto in un unico posto.",
        metaTitle: 'TeacherHubPro per i docenti in classe',
        title: 'Docenti in classe',
        description: 'Piani, presenze, voti e famiglie per i docenti in classe.',
        intro:
          "Porti a termine la pianificazione e le pratiche burocratiche e dedichi le Sue energie all'insegnamento.",
        n1Title: 'Pianificare più in fretta',
        n1Text:
          "Piani settimanali, diapositive e schede di esercizi abbozzati dall'IA, pronti da adattare.",
        n2Title: 'Valutare con meno fatica',
        n2Text:
          "Verifiche online da un link, punteggio automatico per le domande chiuse, suggerimenti dell'IA per quelle aperte.",
        n3Title: 'Tenere informate le famiglie',
        n3Text: 'Link privati per le famiglie mostrano voti confermati e presenze.',
      },
      homeschool: {
        faq1Q: 'Posso tenere i registri della mia istruzione parentale?',
        faq1A:
          'Sì. Presenze, voti e pagelle in PDF restano in un unico posto, pronti da stampare o condividere.',
        faq2Q: 'I miei figli hanno bisogno di un account?',
        faq2A:
          'No. Aprono corsi, lezioni, giochi e percorsi di apprendimento da un link privato che Lei può revocare.',
        faq3Q: 'Posso insegnare più di una classe?',
        faq3A:
          "Sì. Crei una classe per ogni figlio o materia e chieda all'IA piani e materiali per ogni livello.",
        faq4Q: "Che cos'è un percorso di apprendimento?",
        faq4A:
          "Una serie di brevi lezioni con verifiche, preparate dall'IA e riviste da Lei prima che Suo figlio inizi.",
        metaDescription:
          'Il sistema operativo educativo intelligente per l’istruzione parentale: corsi con immagini, piani, presenze, voti e progressi, tutto connesso.',
        metaTitle: "TeacherHubPro per l'istruzione parentale",
        title: 'Famiglie con istruzione parentale',
        description:
          'Piani, corsi con immagini, registri e progressi per le famiglie che praticano l’istruzione parentale.',
        intro:
          'Il sistema operativo educativo intelligente per l’istruzione parentale: corsi, piani, registri e progressi, tutto connesso.',
        n1Title: 'Un piano per ogni settimana',
        n1Text: 'Piani settimanali per ogni materia e classe, con gli standard scelti da Lei.',
        n2Title: 'Registri da poter mostrare',
        n2Text: 'Presenze, voti e pagelle conservati in un unico posto.',
        n3Title: 'Imparare al proprio ritmo',
        n3Text:
          "Percorsi di apprendimento e giochi abbozzati dall'IA che i Suoi figli aprono da un link privato.",
      },
      tutors: {
        faq1Q: 'Posso preparare materiali per qualsiasi materia?',
        faq1A:
          'Sì. Chieda schede, quiz o diapositive per argomento, materia e livello, nella lingua in cui studia il Suo studente.',
        faq2Q: "Come si esercitano gli studenti tra una lezione e l'altra?",
        faq2A:
          'Invii un link privato a una verifica, un gioco o un percorso. Gli studenti non hanno bisogno di account, e Lei vede i risultati.',
        faq3Q: 'Come vedono i progressi i genitori?',
        faq3A:
          'Condivida un link per la famiglia in sola lettura che mostra solo i risultati che Lei ha confermato.',
        faq4Q: 'Quale piano è adatto a un tutor?',
        faq4A:
          'Il piano Individuale copre un tutor con tutte le funzioni, mensile o annuale, dopo una prova gratuita senza carta.',
        metaDescription:
          "Crei schede, quiz e giochi con l'IA, condivida esercizi con gli studenti tramite link, senza account, e segua i progressi di ciascuno.",
        metaTitle: 'Materiali ed esercizi per i tutor',
        title: 'Tutor',
        description: 'Materiali, esercitazione e progressi per i tutor.',
        intro: 'Prepari le sessioni rapidamente e mostri i progressi con chiarezza.',
        n1Title: 'Materiali su richiesta',
        n1Text: 'Schede di esercizi, quiz e diapositive per qualsiasi argomento e livello.',
        n2Title: "Esercitazione tra una sessione e l'altra",
        n2Text:
          'Assegni verifiche, giochi e percorsi di apprendimento tramite link; non servono account per gli studenti.',
        n3Title: 'Progressi per i genitori',
        n3Text: 'Condivida un link per la famiglia, in sola lettura, con i risultati confermati.',
      },
      schools: {
        faq1Q: 'Come aggiungiamo docenti e studenti?',
        faq1A:
          'Li importi da file CSV, controllati riga per riga prima di creare qualsiasi cosa, oppure lasci che i docenti importino gli elenchi da Google Classroom.',
        faq2Q: 'Chi può vedere i dati degli studenti?',
        faq2A:
          'I dati di ogni scuola restano in quella scuola. I docenti vedono le proprie classi, e gli amministratori della scuola gestiscono utenti e ruoli.',
        faq3Q: 'E se un docente se ne va?',
        faq3A:
          'Gli amministratori possono passare le classi di quel docente a un altro docente della stessa scuola, senza dover configurare tutto di nuovo.',
        faq4Q: "Cosa fa l'IA con i dati degli studenti?",
        faq4A:
          'Prepara solo bozze e riceve solo i campi necessari al compito. Le richieste e i lavori degli studenti non vengono registrati nei log, e i docenti approvano ogni bozza.',
        metaDescription:
          'Un sistema operativo educativo intelligente per tutta la scuola: amministrazione, importazione in blocco, progressi delle classi ed esportazione dei dati.',
        metaTitle: 'TeacherHubPro per scuole e distretti',
        title: 'Scuole',
        description:
          'Un unico sistema connesso per ogni docente, con pagine di amministrazione e i progressi di tutta la scuola.',
        intro:
          'Un sistema operativo educativo intelligente per tutta la scuola, con i dati degli studenti sempre al suo interno.',
        n1Title: 'Pagine di amministrazione',
        n1Text:
          'Gli amministratori scolastici vedono i propri utenti, cambiano i ruoli e passano le classi da un docente a un altro.',
        n2Title: 'Importazione in blocco',
        n2Text: 'Importi docenti ed elenchi degli studenti da fogli di calcolo.',
        n3Title: 'Piano Scuola',
        n3Text: 'Prezzo per docente con fatturazione annuale, a partire da 10 docenti.',
      },
    },
    pricingPage: {
      faq4Q: 'Ogni piano include tutte le funzioni?',
      faq4A:
        'Sì. I piani Individuale, Scuola e Distretto includono le stesse funzioni. Cambiano solo il numero di docenti coperti e la fatturazione.',
      faq5Q: 'Studenti o famiglie pagano qualcosa?',
      faq5A: 'No. Studenti e famiglie usano link privati, non account, e non pagano mai nulla.',
      faq6Q: 'La nostra scuola può provarlo prima?',
      faq6A:
        'Sì. Ogni docente può iniziare una prova gratuita senza carta o aprire la scuola di esempio per 24 ore. Ci scriva per una demo per il Suo personale.',
      metaTitle: 'Prezzi per docenti e scuole | TeacherHubPro',
      metaDescription:
        'Piani Individuale, Scuola e Distretto, con una prova gratuita di 7 giorni senza bisogno di una carta di pagamento.',
      title: 'Prezzi',
      intro:
        'Ogni piano include tutte le funzionalità. Inizi con una prova gratuita di {days} giorni; non serve una carta di pagamento.',
      minimum: 'Da {count} docenti',
      start: 'Prova gratuita',
      contactSales: 'Ci contatti',
      faqTitle: 'Domande sui prezzi',
      faq1Q: 'Cosa succede quando termina la prova?',
      faq1A:
        "Conserva i Suoi dati. Per continuare a usare l'app, scelga un piano nella pagina Piani e fatturazione.",
      faq2Q: 'Come funzionano i piani Scuola e Distretto?',
      faq2A:
        'Si paga per docente, con fatturazione annuale: Scuola da 10 docenti, Distretto da 100.',
      faq3Q: 'Come pago?',
      faq3A:
        'I pagamenti sono gestiti da Stripe. TeacherHubPro non vede né conserva mai i numeri delle carte.',
    },
    integrationsPage: {
      metaTitle: 'Integrazioni con Google, Canva e Microsoft | TeacherHubPro',
      metaDescription:
        'Accesso con Google, Google Classroom, Forms, Drive e Slides, Canva, Microsoft OneDrive, Stripe ed email.',
      title: 'Integrazioni',
      intro: 'I servizi con cui TeacherHubPro funziona oggi, tramite le loro API ufficiali.',
    },
    enterprisePage: {
      faqTitle: 'Domande frequenti',
      faq1Q: 'Come funziona la fatturazione per una scuola?',
      faq1A:
        'Si paga per docente, con fatturazione annuale: Scuola da 10 docenti, Distretto da 100. I pagamenti passano da Stripe, e TeacherHubPro non vede mai i numeri di carta.',
      faq2Q: 'Dove sono conservati i nostri dati?',
      faq2A:
        'In un unico database in Virginia, USA, gestito dal nostro fornitore di hosting, Render. I link di studenti e famiglie sono salvati solo come hash, e i token di Google sono cifrati.',
      faq3Q: 'Firmate il nostro accordo sulla privacy dei dati?',
      faq3A:
        "Sì. Possiamo firmare il National Data Privacy Agreement (NDPA) dello Student Data Privacy Consortium, oppure esaminare l'accordo del Suo distretto.",
      faq4Q: 'Possiamo scaricare o eliminare i dati della nostra scuola?',
      faq4A:
        "Sì. Gli amministratori possono scaricare tutti i dati della scuola come fogli di calcolo in un unico ZIP, oppure eliminarli tutti dopo un'attesa di 30 giorni che può essere annullata.",
      metaTitle: 'Scuole e distretti | TeacherHubPro',
      metaDescription:
        'Il sistema operativo educativo intelligente per scuole e distretti: amministrazione, importazione in blocco, progressi delle classi e piani per docente.',
      title: 'Per scuole e distretti',
      intro:
        'Tutti i docenti connessi, i progressi di ogni classe e i dati degli studenti all’interno della Sua scuola.',
      p1Title: 'Pagine di amministrazione',
      p1Text:
        'Veda ogni utente della Sua scuola, cambi i ruoli, invii link per la password e trasferisca le classi.',
      p2Title: 'Importazione in blocco',
      p2Text:
        'Docenti ed elenchi degli studenti da file CSV, controllati riga per riga prima che venga creato qualsiasi elemento.',
      p3Title: 'Privacy fin dalla progettazione',
      p3Text:
        "Dati circoscritti alla scuola, link per studenti e famiglie conservati come hash, token Google cifrati e un'IA che si limita a preparare bozze.",
      p4Title: 'Piani per docente',
      p4Text: 'Scuola da 10 docenti e Distretto da 100, con fatturazione annuale.',
      cta: 'Ci parli della Sua scuola',
    },
    contactPage: {
      pilotMessage:
        'Vorremmo provare TeacherHubPro nella nostra scuola. È possibile ricevere informazioni su un progetto pilota?',
      metaTitle: 'Contatti: domande, demo e assistenza | TeacherHubPro',
      metaDescription:
        'Domande, una demo per la Sua scuola o assistenza: scriva al team di TeacherHubPro.',
      title: 'Ci contatti',
      intro:
        'Domande, una demo per la Sua scuola o assistenza con il Suo account: leggiamo ogni messaggio.',
      name: 'Il Suo nome',
      email: 'Email',
      organization: 'Scuola o organizzazione (facoltativo)',
      role: 'Sono',
      phone: 'Telefono (facoltativo)',
      interest: 'Mi interessa',
      message: 'Messaggio',
      consent: 'Usiamo questi dati solo per risponderLe. Non li vendiamo mai.',
      send: 'Invia',
      sent: 'Grazie. La ricontatteremo presto.',
    },
    roles: {
      teacher: 'Docente',
      homeschool: 'Famiglia con istruzione parentale',
      tutor: 'Tutor',
      school_admin: 'Amministratore scolastico',
      principal: 'Dirigente scolastico',
      district: 'Responsabile distrettuale',
      parent: 'Genitore',
      other: 'Altro',
    },
    interests: {
      features: 'Funzionalità',
      pricing: 'Prezzi',
      demo: 'Una demo',
      school: 'Un piano per la mia scuola',
      enterprise: 'Un piano per il distretto',
      support: 'Assistenza con il mio account',
      other: "Qualcos'altro",
    },
    helpPage: {
      metaTitle: 'Centro assistenza e domande frequenti | TeacherHubPro',
      metaDescription: 'Inizi a usare TeacherHubPro e trovi le risposte alle domande più comuni.',
      title: 'Aiuto',
      intro: 'Inizi da qui, oppure ci scriva dalla pagina dei contatti.',
      startTitle: 'Per iniziare',
      step1: 'Si registri con la Sua email o con il Suo account Google.',
      step2:
        "Crei una classe e importi l'elenco degli studenti da un file CSV o da Google Classroom.",
      step3: 'Imposti le categorie di voto e registri le Sue prime presenze.',
      step4:
        "Chieda all'IA un piano settimanale, oppure all'Agente di preparazione un'intera settimana.",
      videosTitle: 'Video tutorial',
      videosIntro:
        'Brevi video con voce e sottotitoli, uno per ogni parte di TeacherHubPro. Nell’app, cerchi «Come funziona» in cima a ogni pagina.',
      faqTitle: 'Domande frequenti',
      faq1Q: 'Come ricevono il lavoro gli studenti?',
      faq1A:
        'Da un compito Lei crea link privati per ogni studente; gli studenti li aprono senza un account.',
      faq2Q: 'Come vedono i progressi le famiglie?',
      faq2A:
        'Invii a ogni famiglia un link privato al portale, in sola lettura; mostra solo i voti che Lei ha confermato.',
      faq3Q: 'Ho dimenticato la password.',
      faq3A:
        'Usi «Password dimenticata?» nella pagina di accesso; Le invieremo via email un link monouso.',
      faq4Q: 'Come collego Google Classroom?',
      faq4A:
        'Apra Strumenti collegati, scelga Collega Google Classroom, poi selezioni il Suo account da docente.',
    },
    chat: {
      open: 'Chatta con Ed',
      close: 'Chiudi la chat',
      title: "Ed, l'assistente IA di TeacherHubPro",
      intro:
        'Salve! Sono Ed, un assistente IA. Posso rispondere a domande sulle funzionalità e sui prezzi di TeacherHubPro.',
      rolePrompt: 'Quale descrizione La rappresenta meglio?',
      interestPrompt: 'Su cosa vorrebbe informazioni?',
      placeholder: 'Scriva la Sua domanda',
      send: 'Invia',
      you: 'Lei',
      ed: 'Ed',
      thinking: 'Ed sta scrivendo…',
      failed:
        'Mi dispiace, non sono riuscito a rispondere. Riprovi oppure usi la pagina dei contatti.',
      limit:
        'Questa chat ha raggiunto il suo limite. Usi la pagina dei contatti per raggiungere il team.',
      leadPrompt: 'Desidera essere ricontattato dal team? Lasci i Suoi dati.',
      leadOpen: 'Lascia i miei dati',
      leadSent: 'Grazie! Il team La contatterà.',
      aiNote:
        "Le risposte provengono da un'IA e possono essere sbagliate; il riferimento sono i prezzi della pagina Prezzi.",
    },
    leads: {
      title: 'Contatti commerciali',
      intro:
        'Persone che hanno lasciato i propri dati nella chat del sito o nel modulo di contatto, e insegnanti che hanno creato un account.',
      score_high: 'Alta',
      score_medium: 'Media',
      score_low: 'Bassa',
      source_chat: 'Chat',
      source_contact: 'Modulo di contatto',
      source_signup: 'Registrazione',
      channel_google: 'Ricerca Google',
      channel_bing: 'Ricerca Bing',
      channel_other_search: 'Un altro motore di ricerca',
      channel_ai_chat: 'Una chat IA (ChatGPT, Gemini…)',
      channel_linkedin: 'LinkedIn',
      channel_youtube: 'YouTube',
      channel_facebook: 'Facebook',
      channel_instagram: 'Instagram',
      channel_x: 'X (Twitter)',
      channel_email: 'Un’e-mail',
      channel_other_site: 'Un altro sito web',
      channel_campaign: 'Un link con etichetta',
      channel_direct: 'Indirizzo digitato o segnalibro',
      foundVia: 'Ci ha trovati tramite: {channel}',
      foundUnknown: 'Come ci ha trovati: non si sa',
      arrivalCampaign: 'campagna «{name}»',
      arrivalPage: 'prima pagina {page}',
      status_new: 'Nuovo',
      status_contacted: 'Contattato',
      status_closed: 'Chiuso',
      search: 'Cerca per nome, email o organizzazione',
      score: 'Priorità',
      source: 'Origine',
      status: 'Stato',
      all: 'Tutti',
      filter: 'Filtra',
      empty: 'Ancora nessun contatto.',
      received: 'Ricevuto',
      saveStatus: 'Salva stato',
      statusFor: 'Stato di {name}',
    },
  },
  legal: {
    updated: 'Ultimo aggiornamento: {date}',
    contact: 'Domande su questa pagina? Ci scriva dalla pagina dei contatti.',
    privacy: {
      metaDescription:
        'Quali dati conserva TeacherHubPro, perché, e come le informazioni di docenti, studenti e famiglie vengono protette ed eliminate.',
      metaTitle: 'Informativa sulla privacy e protezione dei dati',
      title: 'Informativa sulla privacy',
      description: 'Quali dati conserva TeacherHubPro, perché e come sono protetti.',
      s1Title: 'A chi si applica',
      s1Text:
        "Questa informativa riguarda i docenti, il personale scolastico e i genitori che praticano l'istruzione parentale che usano TeacherHubPro, e le informazioni su studenti e famiglie che inseriscono. Studenti e famiglie non creano account; usano link privati forniti da un docente.",
      s2Title: 'Cosa conserviamo',
      s2Text:
        "Dati dell'account (nome, email, scuola, lingua), ciò che i docenti creano (classi, piani, compiti, voti, presenze, note) e ciò che gli studenti inviano tramite i propri link. I dati degli studenti contengono solo ciò che serve a una funzionalità: nomi, un numero di matricola facoltativo, un'email facoltativa di un genitore, adattamenti facoltativi e, in modo facoltativo, la lingua che legge la famiglia. Una scuola può anche caricare le proprie guide al curricolo: materiale della scuola, non dati degli studenti. Il loro testo resta salvato finché la scuola non le rimuove (il file caricato viene eliminato dopo la lettura del testo) e viene inviato al fornitore di IA solo con le richieste che lo usano.",
      s3Title: 'Come li usiamo',
      s3Text:
        'Solo per fornire il servizio alla scuola o al docente che li ha inseriti. Non vendiamo dati personali né usiamo i dati degli studenti per la pubblicità.',
      s4Title: 'Con chi li condividiamo',
      s4Text:
        "Fornitori di servizi che fanno funzionare l'app: il nostro fornitore di hosting e database, Stripe per i pagamenti, un fornitore di email per i messaggi, Anthropic (Claude) per le bozze dell'IA, OpenAI per l'audio di lettura ad alta voce, Google quando un docente collega Google Classroom, Canva quando un docente collega Canva (solo la presentazione o la scheda che vi apre, mai dati degli studenti) e Microsoft quando un docente collega Microsoft (solo i file che salva su OneDrive, mai dati degli studenti). Ciascuno riceve solo ciò che serve al proprio compito.",
      s5Title: 'Dove sono conservati i dati',
      s5Text:
        'Tutti i dati, compresi i file caricati, sono conservati in un database in Virginia, Stati Uniti, gestito dal nostro fornitore di hosting, Render.',
      s6Title: 'Come sono protetti',
      s6Text:
        'Le password sono conservate come hash unidirezionali. I link di sessione, per studenti, per famiglie e per la password sono casuali e conservati solo come hash. I token di Google Classroom, di Canva e di Microsoft sono cifrati. Ogni dato appartiene a una sola scuola ed è accessibile solo agli utenti di quella scuola. Anche il link del calendario di un docente è casuale e conservato solo come hash: mostra soltanto i titoli dei piani e dei compiti con le relative date, mai informazioni sugli studenti, e il docente può sostituirlo o disattivarlo nelle Impostazioni. Le connessioni usano TLS 1.3 con uno scambio di chiavi post-quantistico (ML-KEM) e i token salvati sono cifrati con AES-256, entrambi pensati per resistere ai futuri computer quantistici.',
      s7Title: 'Conservazione e cancellazione dei dati',
      s7Text:
        'I dati restano finché l’account è attivo. I PDF caricati vengono eliminati appena letti. Le chat del sito vengono eliminate dopo 30 giorni. Per chiedere una copia o la cancellazione dei Suoi dati, scriva a privacy@teacherhubpro.com. Gli amministratori della scuola e il titolare dell’account possono farlo anche da soli in Impostazioni: “Scarica tutti i dati della scuola” fornisce uno ZIP di fogli di calcolo, e “Elimina tutti i dati della scuola” cancella tutto dopo un’attesa di 30 giorni che si può annullare. Alla fine del contratto di una scuola, su richiesta le restituiamo i suoi dati in file, poi li eliminiamo dal servizio e lo confermiamo per iscritto.',
      s8Title: 'Se qualcosa va storto',
      s8Text:
        'Se una violazione della sicurezza riguarda i dati della Sua scuola, La avvisiamo entro 72 ore dalla scoperta: cosa è successo, quali dati sono coinvolti e cosa stiamo facendo.',
      s9Title: 'Per scuole e distretti',
      s9Text:
        'Scuole e distretti possono firmare con noi il National Data Privacy Agreement (NDPA) dello Student Data Privacy Consortium, l’accordo standard che molti distretti statunitensi usano già. Se il Suo distretto ha un proprio accordo, ce lo invii e lo esamineremo. Scriva a privacy@teacherhubpro.com per iniziare.',
      s10Title: 'Dati utente di Google',
      s10Text:
        'L’uso e il trasferimento da parte di TeacherHubPro delle informazioni ricevute dalle API di Google rispettano la Google API Services User Data Policy (Norme relative ai dati utente dei servizi API di Google), inclusi i requisiti di uso limitato (Limited Use). Usiamo i dati di Google (il Suo nome e la sua email per l’accesso con Google, i suoi corsi ed elenchi di Google Classroom e i file di Google Drive e Google Forms che l’app crea per lei) solo per fornire le funzioni che richiede, e non li vendiamo né li usiamo mai per la pubblicità. Non usiamo i dati utente di Google per sviluppare, migliorare o addestrare modelli generali di IA o di apprendimento automatico.',
      s11Title: 'Contatti',
      s11Text: 'Domande sulla privacy, accordi e richieste di dati: privacy@teacherhubpro.com.',
    },
    terms: {
      metaDescription:
        "Le condizioni per usare TeacherHubPro: il servizio, il Suo account, le bozze dell'IA, piani e pagamenti, i Suoi contenuti e le modifiche.",
      metaTitle: "Condizioni d'uso per docenti e scuole",
      title: "Condizioni d'uso",
      description: 'Le condizioni per usare TeacherHubPro.',
      s1Title: 'Il servizio',
      s1Text:
        "TeacherHubPro è un'app web per l'insegnamento: pianificazione, classi, presenze, voti, compiti, strumenti di IA per le bozze e portali per le famiglie.",
      s2Title: 'Il Suo account',
      s2Text:
        "Gli account sono per adulti: insegnanti, personale scolastico, tutor e genitori. Gli studenti non hanno un account; usano i link privati che il loro insegnante condivide. Custodisca la Sua password, usi l'app per insegnare e imparare e rispetti le regole di uso accettabile. Lei è responsabile dei contenuti che crea e delle informazioni sugli studenti che inserisce, nonché di avere il diritto di inserirle.",
      s3Title: "Bozze dell'IA",
      s3Text:
        "Le funzionalità di IA producono bozze che possono contenere errori. Lei le rivede e le approva prima dell'uso; voti e report contano solo dopo che Lei li ha confermati.",
      s4Title: 'Piani e pagamento',
      s4Text:
        'I nuovi account ricevono una prova gratuita di 7 giorni. I piani a pagamento si rinnovano fino alla disdetta; i prezzi sono nella pagina Prezzi. I pagamenti sono elaborati da Stripe.',
      s5Title: 'I Suoi contenuti',
      s5Text:
        'Lei conserva i diritti su ciò che crea. Ci consente di conservarlo ed elaborarlo solo per fornirLe il servizio.',
      s6Title: 'Modifiche',
      s6Text:
        "Potremmo aggiornare queste condizioni; mostreremo la data dell'ultima versione in questa pagina.",
    },
    cookies: {
      metaDescription:
        'Quali cookie usa TeacherHubPro e perché: quelli necessari all’app, uno che ricorda come ha trovato il sito e cosa tiene la chat.',
      metaTitle: 'Cookie: cosa usa TeacherHubPro e perché',
      title: 'Cookie',
      description: 'I cookie usati da TeacherHubPro.',
      s1Title: 'Nessun cookie pubblicitario',
      s1Text:
        'TeacherHubPro usa alcuni cookie per funzionare e uno che ricorda come ha trovato il sito la prima volta. Non usiamo cookie pubblicitari e niente La segue su altri siti.',
      s2Title: 'I cookie',
      s2Text:
        "thp_session La mantiene connesso (30 giorni). thp_oauth_state protegge l'accesso con Google e il collegamento a Classroom mentre avvengono. thp_tz ricorda il Suo fuso orario, così «oggi» è il Suo oggi. thp_tour_seen ricorda che ha chiuso la visita guidata di benvenuto. thp_arrival ricorda come ha trovato il sito la prima volta, per esempio una ricerca su Google o un post su LinkedIn, senza nulla su di Lei (90 giorni); se ci scrive o crea un account, viene conservato con il Suo messaggio o account. Non viene impostato quando il Suo browser invia Global Privacy Control.",
      s3Title: 'La chat del sito',
      s3Text:
        'La chat del sito conserva la chiave della conversazione solo nella scheda del Suo browser e termina quando chiude la scheda.',
    },
    accessibility: {
      metaDescription:
        'Come TeacherHubPro rispetta gli standard di accessibilità e cosa manca ancora.',
      metaTitle: 'Dichiarazione di accessibilità di TeacherHubPro',
      title: 'Accessibilità',
      description: 'Come TeacherHubPro rispetta gli standard di accessibilità e cosa manca ancora.',
      s1Title: 'Il nostro standard',
      s1Text:
        'TeacherHubPro è costruito per rispettare le WCAG 2.2 livello AA, la versione più recente dello standard richiesto alle scuole statunitensi. Il nostro rapporto sull’accessibilità (VPAT), che esamina ogni requisito, è pubblico: il link è qui sotto.',
      s2Title: 'Come verifichiamo',
      s2Text:
        'Ogni pagina che un insegnante, uno studente o una famiglia può aprire viene controllata automaticamente per i criteri WCAG 2.2 A e AA a ogni modifica, in inglese e in spagnolo, su uno schermo grande come quello di un telefono. I test verificano anche che il testo si possa spaziare senza essere tagliato, che un pulsante con il focus non sia mai nascosto dietro un altro e che le attività principali funzionino con la sola tastiera.',
      s3Title: 'Cosa aiuta',
      s3Text:
        'Moduli con etichette, titoli e aree; buon contrasto del testo sullo schermo e stampe nero su bianco; un pulsante per mettere in pausa le animazioni nella pagina iniziale, e meno movimento quando il dispositivo lo chiede; il materiale dell’IA in un’altra lingua, indicato perché i lettori di schermo lo leggano con la voce giusta; tutta l’interfaccia in sette lingue; e un pulsante Ascolta che legge ad alta voce le lezioni, le presentazioni e le domande dei compiti.',
      s4Title: 'Non ancora fatto',
      s4Text:
        'Il PDF scaricabile delle pagelle non è etichettato per i lettori di schermo; la pagina di stampa delle pagelle lo è, quando la salva come PDF dal browser. Non abbiamo ancora fatto test con persone che usano lettori di schermo. Le pagine gestite da altri, come il pagamento Stripe e l’accesso con Google, seguono la propria accessibilità.',
      s5Title: 'Diccelo',
      s5Text:
        'Se qualcosa è difficile da usare, ci scriva dalla pagina dei contatti indicando la pagina e cosa è successo.',
      reportLink: 'Legga il nostro rapporto completo sull’accessibilità (VPAT)',
      reportShort: 'Rapporto sull’accessibilità (VPAT)',
      reportMetaTitle: 'Rapporto di conformità sull’accessibilità (VPAT) di TeacherHubPro',
      reportMetaDescription:
        'Il rapporto sull’accessibilità di TeacherHubPro, basato sul modello VPAT 2.5: ogni requisito WCAG 2.2 A e AA e come l’app lo rispetta.',
      reportIntro:
        'Questo rapporto è in inglese, la lingua in cui le scuole lo chiedono. Può stamparlo o condividerlo.',
    },
    acceptableUse: {
      metaDescription:
        'Per cosa si può usare TeacherHubPro: per insegnare. Cosa non è permesso e cosa succede se le regole non vengono rispettate.',
      metaTitle: 'Politica di uso accettabile',
      title: 'Uso accettabile',
      description: 'Per cosa TeacherHubPro può e non può essere usato.',
      s1Title: "Lo usi per l'insegnamento",
      s1Text:
        'Usi TeacherHubPro per pianificare, insegnare, valutare e comunicare con le famiglie.',
      s2Title: 'Non è consentito',
      s2Text:
        "Non inserisca informazioni sugli studenti che non è autorizzato a condividere, non tenti di accedere ai dati di un'altra scuola, non condivida pubblicamente link privati di studenti o famiglie, non sovraccarichi né attacchi il servizio, non usi gli strumenti di IA per creare contenuti dannosi, illegali o estranei allo scopo e non lo usi come studente per svolgere i Suoi compiti scolastici.",
      s3Title: 'Se le regole vengono violate',
      s3Text: "Potremmo sospendere l'accesso che mette a rischio studenti, scuole o il servizio.",
    },
    ferpa: {
      metaDescription:
        'Come TeacherHubPro gestisce i registri scolastici secondo il FERPA: chi può accedervi e perché non vengono mai usati per altro.',
      metaTitle: 'FERPA e registri scolastici degli studenti',
      title: 'FERPA',
      description: 'Come TeacherHubPro gestisce i registri scolastici.',
      s1Title: 'Registri scolastici',
      s1Text:
        'Voti, presenze, compiti e note inseriti dai docenti sono registri scolastici. Li trattiamo solo per fornire il servizio alla scuola o al docente, secondo le loro indicazioni.',
      s2Title: 'Accesso',
      s2Text:
        'I registri sono accessibili solo agli utenti della scuola a cui appartengono. Le famiglie vedono i voti confermati e le presenze del proprio figlio tramite un link privato.',
      s3Title: 'Nessun altro uso',
      s3Text: 'Non vendiamo i registri scolastici né li usiamo per la pubblicità.',
    },
    coppa: {
      metaDescription:
        'Come TeacherHubPro protegge le informazioni dei minori secondo il COPPA: nessun account per gli studenti, solo i dati necessari e i diritti dei genitori.',
      metaTitle: 'Privacy dei minori (COPPA)',
      title: 'Privacy dei minori (COPPA)',
      description: 'Come TeacherHubPro protegge le informazioni dei minori.',
      s1Title: 'Nessun account per gli studenti',
      s1Text:
        'Gli studenti non si registrano e non ci forniscono direttamente informazioni personali. Docenti, scuole e genitori inseriscono le informazioni di cui una funzionalità ha bisogno, e gli studenti usano link privati.',
      s2Title: 'Solo ciò che serve',
      s2Text:
        "Raccogliamo solo ciò che serve a una funzionalità, inviamo all'IA solo ciò che serve a un compito e non usiamo mai le informazioni dei minori per la pubblicità.",
      s3Title: 'Genitori',
      s3Text:
        'I genitori possono chiedere al docente o alla scuola del proprio figlio di rivedere o cancellare le informazioni del figlio, oppure scriverci dalla pagina dei contatti.',
    },
    aiGovernance: {
      metaDescription:
        "Le regole dell'IA di TeacherHubPro: solo bozze, il minimo di dati, nessun fatto inventato, trasparenza sull'IA e sui fornitori che usa.",
      metaTitle: "Governance dell'IA e uso responsabile",
      title: "Governance dell'IA",
      description: 'Le regole seguite dalle funzionalità di IA di TeacherHubPro.',
      s1Title: 'Solo bozze',
      s1Text:
        "Voti dell'IA, analisi sugli studenti, piani, pacchetti di preparazione ed email ai genitori sono bozze finché un docente non li approva. Le pagelle, il totale del registro dei voti e i portali per le famiglie mostrano solo voti confermati dal docente.",
      s2Title: 'Dati minimi',
      s2Text:
        "A ogni compito dell'IA vengono inviati solo i campi necessari. Le analisi sugli studenti ricevono numeri e titoli dei compiti, non nomi. Prompt, lavori degli studenti e dati personali non vengono scritti nei log.",
      s3Title: 'Nessun fatto inventato',
      s3Text:
        "All'IA viene detto di non inventare voti, presenze, codici degli standard, prezzi o funzionalità, e le sue risposte vengono verificate: per esempio, i codici degli standard devono esistere e la chat del sito può indicare solo prezzi reali.",
      s4Title: "Trasparenza sull'IA",
      s4Text: 'La chat del sito è un assistente IA e lo dichiara quando viene chiesto.',
      s5Title: 'Fornitori',
      s5Text:
        "Le bozze dell'IA sono realizzate con Claude di Anthropic; l'audio di lettura ad alta voce con OpenAI. Secondo le loro condizioni per le aziende, nessuna delle due li usa per addestrare i propri modelli ed entrambe li eliminano entro 30 giorni, salvo doverli conservare più a lungo per indagare su un abuso o per legge.",
    },
    trust: {
      metaDescription:
        "Come TeacherHubPro protegge scuole, docenti, studenti e famiglie: dati dei minori, scuole separate, password, limiti dell'IA e accordi.",
      metaTitle: 'Centro fiducia: sicurezza e privacy',
      title: 'Centro fiducia',
      description: 'Come TeacherHubPro protegge scuole, docenti, studenti e famiglie.',
      s1Title: 'Pensato per i dati dei minori',
      s1Text:
        'Studenti e famiglie usano link privati invece di account. I link sono casuali, conservati solo come hash, revocabili e con scadenza.',
      s2Title: 'Ambito della scuola',
      s2Text:
        "Ogni dato appartiene a una sola scuola e ogni azione verifica la scuola e il ruolo dell'utente.",
      s3Title: 'Segreti e password',
      s3Text:
        'Le password sono conservate come hash; i token Google sono cifrati; i segreti non vengono mai scritti nei log; il codice viene analizzato a ogni modifica per individuare segreti esposti. Le connessioni usano TLS 1.3 con uno scambio di chiavi post-quantistico (ML-KEM) e i token salvati sono cifrati con AES-256, entrambi pensati per resistere ai futuri computer quantistici.',
      s4Title: 'IA con limiti',
      s4Text:
        "L'IA si limita a preparare bozze, riceve solo ciò che serve a un compito e viene controllata contro i fatti inventati. Consulti la pagina sulla governance dell'IA.",
      s5Title: 'Accordi',
      s5Text:
        'Le serve un accordo sulla privacy dei dati degli studenti o ha una domanda sulla sicurezza per la Sua scuola? Veda l’informativa sulla privacy o scriva a privacy@teacherhubpro.com.',
      whitePaperLink:
        'White paper: come TeacherHubPro protegge i dati degli studenti e usa l’IA in modo sicuro (PDF, in inglese)',
    },
  },
};
