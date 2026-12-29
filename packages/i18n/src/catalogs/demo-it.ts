import type { DemoMessages } from './marketing-types.ts';

// The product tour on /demo, in Italian.
export const demoIt: DemoMessages = {
  demo: {
    metaTitle: 'Demo di TeacherHubPro: ogni funzione, passo dopo passo',
    metaDescription:
      'Visita guidata di TeacherHubPro con schermate reali: piani di lezione, presenze, valutazione con l’IA, giochi dal vivo, portale famiglie e altro.',
    title: 'Scopra TeacherHubPro, passo dopo passo',
    intro:
      'Una visita guidata di tutta l’app in {steps} passi, con schermate reali. Tutti gli studenti che vede sono inventati.',
    contents: 'Capitoli',
    chapterNumber: 'Capitolo {n}',
    enlarge: 'Apri la schermata a dimensione intera: {title}',
    youtube: 'Altri video sul nostro canale YouTube',
    player: {
      label: 'Video: {title}',
      fallback: 'Questo browser non può riprodurre il video.',
      playVideo: 'Riproduci il video',
      play: 'Riproduci',
      pause: 'Pausa',
      mute: 'Disattiva audio',
      unmute: 'Attiva audio',
      captionsOn: 'Attiva sottotitoli',
      captionsOff: 'Disattiva sottotitoli',
      speed: 'Velocità: {rate}×',
      pictureInPicture: 'Picture-in-picture',
      fullscreen: 'Schermo intero',
      exitFullscreen: 'Esci da schermo intero',
      position: 'Posizione nel video',
      keys: 'Tasti: Spazio riproduce o mette in pausa, le frecce saltano 5 secondi, M disattiva audio, C sottotitoli, F schermo intero.',
      chipLanguages: '{count} lingue',
      chipCaptions: 'Sottotitoli',
      chipRealScreens: 'Schermate reali dell’app',
    },
    madeUp:
      'Tutti i nomi, le classi e i voti in queste schermate sono inventati. Le bozze IA sono state scritte dall’IA dell’app e sono mostrate così come le ha scritte.',
    video: {
      introTitle: 'TeacherHubPro in due minuti',
      outroTitle: 'Lo provi gratis per {days} giorni',
      fullTitle: 'Il tour completo in un solo video',
      fullText: 'Tutti i {count} capitoli in {minutes} minuti. Scelga un capitolo per andarci direttamente.',
      madeUp: 'Tutti gli studenti mostrati sono inventati.',
    },
    // What the films say and show: the overview’s story, then each chapter’s opening question.
    story: {
      clock: '23:47',
      paper1: 'Piani di lezione',
      paper2: 'Quiz da correggere',
      paper3: 'Messaggi delle famiglie',
      paper4: 'Pagelle',
      paper5: 'Lunedì',
      nightSay:
        'È domenica sera. Lezioni da preparare. Quiz da correggere. Famiglie che aspettano una risposta. E lunedì è quasi qui.',
      nightShow: 'Domenica sera',
      dawnSay:
        'Ora immagini di aprire il computer e di vedere la Sua settimana già prendere forma. Questo è TeacherHubPro.',
      dawnShow: 'E se la Sua settimana stesse già prendendo forma?',
      prepSay:
        'Scriva una frase, e l’Agente di preparazione prepara la bozza di tutta la settimana.',
      sentence: 'Frazioni sulla retta numerica, con un quiz venerdì',
      piece1: 'Piano',
      piece2: 'Diapositive',
      piece3: 'Schede',
      piece4: 'Quiz',
      piece5: 'Nota a casa',
      prepShow: 'Una frase. Tutta la settimana.',
      reviewSay: 'Lei la legge, la modifica, e nulla esce senza la Sua approvazione.',
      reviewShow: 'Nulla esce senza di Lei',
      standardsSay:
        'Veda tutto l’anno su una sola mappa: ogni standard pianificato, insegnato, verificato e appreso.',
      standardsShow: 'Tutto l’anno su una mappa',
      createSay:
        'Schede, quiz e rubriche, in bozza per la Sua classe e il Suo argomento in pochi secondi.',
      createShow: 'Pronto in pochi secondi',
      lessonSay:
        'Trasformi una lezione in diapositive, e ogni studente risponde dal proprio dispositivo.',
      lessonShow: 'Ogni studente risponde',
      playSay:
        'Poi il ripasso diventa un gioco. Le risposte arrivano dai telefoni, e tutta la classe gioca insieme.',
      playShow: 'Tutta la classe gioca',
      revealSay: 'Dopo ogni domanda, il grande schermo mostra la risposta giusta, e il perché.',
      revealShow: 'La risposta giusta, e il perché',
      gradingSay:
        'Quando arrivano i compiti, l’IA suggerisce un punteggio e un commento. Ogni decisione è Sua.',
      gradingShow: 'L’IA suggerisce. Lei decide.',
      skillsSay: 'Veda chi è pronto ad andare avanti, e chi domani avrà bisogno di Lei.',
      skillsShow: 'Veda chi ha bisogno di Lei',
      familiesSay: 'Le famiglie seguono i progressi con un link privato, senza creare un account.',
      familiesShow: 'Le famiglie restano vicine',
      languagesSay: 'E tutto parla sette lingue.',
      languagesShow: 'Sette lingue',
      leadersSay: 'Per la dirigenza, tutta la scuola in una vista chiara.',
      leadersShow: 'Tutta la scuola in vista',
      finaleSay:
        'Si riprenda le domeniche sera. Provi TeacherHubPro gratis per {days} giorni, senza carta, su teacherhubpro.com.',
    },
    hooks: {
      start: 'Che cosa può fare nel primo minuto?',
      classes: 'Quanti minuti Le porta via l’appello?',
      planning: 'E se pianificare occupasse meno il fine settimana?',
      assistant: 'Le serve una scheda per domani?',
      presentations: 'E se si alzassero tutte le mani?',
      prep: 'E se una frase preparasse tutta la settimana?',
      assignments: 'Una pila di compiti da correggere stasera?',
      gradebook: 'Le pagelle sono per venerdì?',
      students: 'Chi avrà più bisogno di Lei domani?',
      games: 'E se esercitarsi fosse come giocare?',
      live: 'Quando la Sua classe ha esultato per le frazioni?',
      learning: 'E se ogni studente avesse il proprio percorso?',
      families: 'Le famiglie sanno com’è andata la settimana?',
      substitutes: 'Domani è assente e non c’è nulla di pronto?',
      connections: 'Usa già Google, Microsoft o Canva?',
      schools: 'Che cosa succede davvero nella Sua scuola?',
      growth: 'Chi aiuta l’insegnante a crescere?',
      courses: 'E se un corso intero iniziasse da un titolo?',
    },
    chapters: {
      start: {
        title: 'Per iniziare',
        intro: 'Si registri in un minuto e inizi con una classe di esempio già pronta.',
      },
      classes: {
        title: 'Classi, elenchi e presenze',
        intro:
          'Importi i Suoi studenti da un foglio di calcolo e registri le presenze in pochi secondi.',
      },
      planning: {
        title: 'Pianificazione delle lezioni',
        intro:
          'Piani settimanali allineati al Common Core e agli standard di Porto Rico, pronti da stampare.',
      },
      assistant: {
        title: 'Assistente IA',
        intro:
          'Schede, quiz e rubriche preparati per la Sua classe e il Suo argomento. Lei modifica e decide.',
      },
      presentations: {
        title: 'Presentazioni',
        intro:
          'Slide preparate dall’IA, pronte da presentare o da aprire in Google Slides, Canva o OneDrive.',
      },
      prep: {
        title: 'Agente di preparazione',
        intro: 'Una frase diventa un’intera settimana, e Lei rivede tutto prima che venga inviato.',
      },
      assignments: {
        title: 'Compiti e valutazione con l’IA',
        intro:
          'Trasformi un PDF in un compito online, lo condivida con un link e confermi i voti suggeriti dall’IA.',
      },
      gradebook: {
        title: 'Registro dei voti e pagelle',
        intro: 'Categorie ponderate, semestri e pagelle, a partire dai voti che ha confermato.',
      },
      students: {
        title: 'Conosca ogni studente',
        intro:
          'Veda le abilità di ogni studente, raggruppi la classe in base a ciò di cui ha bisogno e pianifichi un supporto che approva Lei.',
      },
      games: {
        title: 'Giochi educativi',
        intro:
          'Undici modalità di gioco, con una spiegazione per ogni risposta e il monitoraggio degli standard.',
      },
      live: {
        title: 'Giochi dal vivo in classe',
        intro: 'Giocate insieme sul grande schermo mentre gli studenti rispondono dal telefono.',
      },
      learning: {
        title: 'Apprendimento adattivo e analisi degli studenti',
        intro:
          'Percorsi di apprendimento personali e i primi segnali di chi potrebbe aver bisogno di aiuto.',
      },
      families: {
        title: 'Portale per le famiglie',
        intro:
          'Le famiglie vedono voti, presenze e notizie della scuola tramite un link privato, senza bisogno di un account.',
      },
      substitutes: {
        title: 'Pacchetti per i supplenti',
        intro: 'Tutto ciò che serve a un supplente, stampato con un clic.',
      },
      connections: {
        title: 'Strumenti collegati',
        intro: 'Funziona con Google, Microsoft, Canva e la piattaforma dei corsi della Sua scuola.',
      },
      schools: {
        title: 'Per scuole e distretti',
        intro:
          'Utilizzo, controlli, un registro delle decisioni dell’IA e i Suoi dati, tutto in un unico posto.',
      },
      growth: {
        title: 'Crescere come insegnante',
        intro:
          'Un coach privato e una biblioteca condivisa tra insegnanti La aiutano a migliorare sempre.',
      },
      courses: {
        title: 'Corsi',
        intro:
          'Crei un corso completo con standard, immagini e domande di esercizio, e lo condivida con un link privato.',
      },
    },
    steps: {
      signup: {
        title: 'Crei il Suo account',
        text: 'Si registri con la Sua email o il Suo account Google. La prova gratuita inizia subito, senza carta di credito.',
        alt: 'La pagina di registrazione di TeacherHubPro con i campi nome, email e password.',
      },
      commandCenter: {
        title: 'Il Suo Centro di controllo',
        text: 'Ogni mattina vede le lezioni di oggi, i lavori da valutare e gli studenti che potrebbero aver bisogno di aiuto, tutto in un’unica schermata.',
        alt: 'Il Centro di controllo con le lezioni di oggi, i lavori da valutare e uno studente che potrebbe aver bisogno di aiuto.',
      },
      sampleClass: {
        title: 'Provi con una classe di esempio',
        text: 'Con un clic si aggiunge una classe di esempio con studenti, voti e presenze inventati, così può provare tutto prima di aggiungere le Sue classi. La rimuova quando vuole.',
        alt: 'La pagina della classe di esempio con sei studenti inventati.',
      },
      trySample: {
        title: 'Provi senza registrarsi',
        text: 'Chi visita il sito può aprire una scuola di esempio con un clic, senza account. Una barra mostra il tempo e i tentativi di IA rimasti; e-mail, pagamenti e collegamenti restano disattivati, e viene cancellata dopo 24 ore.',
        alt: 'La dashboard di una scuola di esempio, con la barra del tempo e dei tentativi di IA rimasti.',
      },
      rosterImport: {
        title: 'Importi l’elenco della classe',
        text: 'Carichi un foglio di calcolo con nomi e cognomi. Numero dello studente, email dei genitori, adattamenti e lingua della famiglia sono colonne facoltative.',
        alt: 'L’elenco di una classe dopo l’importazione degli studenti da un foglio di calcolo.',
      },
      accommodations: {
        title: 'Gli adattamenti in un unico posto',
        text: 'Annoti una sola volta gli adattamenti di ogni studente. Compaiono dove servono, come nel pacchetto per il supplente, e restano riservati a Lei e alla Sua scuola.',
        alt: 'La scheda di modifica di uno studente con il campo degli adattamenti compilato.',
      },
      attendance: {
        title: 'Registri le presenze in pochi secondi',
        text: 'Segni presente, assente, in ritardo o giustificato per ogni studente, aggiunga i minuti di ritardo e salvi la giornata.',
        alt: 'Il foglio presenze con uno stato per ogni studente.',
      },
      attendanceReport: {
        title: 'Le presenze a colpo d’occhio',
        text: 'Il rapporto presenze mostra la percentuale di ogni studente e ogni assenza e ritardo nelle date che sceglie.',
        alt: 'Il rapporto presenze con la percentuale di presenza di ogni studente.',
      },
      planner: {
        title: 'Pianifichi la settimana con gli standard',
        text: 'Scriva il piano settimanale giorno per giorno e scelga gli standard dagli elenchi ufficiali del Common Core e di Porto Rico. Il testo di ogni codice compila le Sue aspettative. L’app non inventa mai un codice di standard.',
        alt: 'Il pianificatore settimanale con il selettore degli standard di Porto Rico aperto.',
      },
      schoolStandards: {
        title: 'L’IA segue i Suoi standard',
        text: 'Scelga l’elenco di standard della Sua scuola: Common Core, Texas o Porto Rico. L’IA prepara piani, materiali e giochi solo con i codici ufficiali di quell’elenco.',
        alt: 'Il modulo dei piani con l’IA e l’elenco di standard di Porto Rico selezionato.',
      },
      findState: {
        title: 'Trovi gli standard del Suo Stato',
        text: 'Scelga il Suo Stato e veda cosa fare. Texas, Washington, New Jersey, Montana e Porto Rico hanno standard inclusi. In ogni altro Stato, usi US Common Core o carichi i Suoi codici.',
        alt: 'Le impostazioni, con il Texas scelto e il suo elenco di standard incluso.',
      },
      ownStandards: {
        title: 'Usi gli standard della Sua scuola',
        text: 'Incolli l’elenco della Sua scuola da Excel, come un programma di religione o gli standard del Suo distretto. Ogni riga viene controllata prima di salvare, e l’elenco resta privato della Sua scuola.',
        alt: 'L’elenco di standard di una scuola, con ogni riga controllata e pronta da salvare.',
      },
      planPrint: {
        title: 'Stampi nel formato della Sua scuola',
        text: 'Stampi i piani nel formato classico con l’intestazione della Sua scuola, oppure in un semplice formato di una pagina.',
        alt: 'Un piano di lezione settimanale pronto da stampare nel formato classico.',
      },
      curriculum: {
        title: 'Aggiunga le Sue guide al curricolo',
        text: 'Carichi o incolli le programmazioni della Sua scuola. L’IA le segue quando prepara i piani, così le bozze corrispondono a ciò che la Sua scuola insegna.',
        alt: 'La pagina delle guide al curricolo con una programmazione pronta all’uso.',
      },
      templates: {
        title: 'Parta da un modello',
        text: 'Inizi un piano da un’unità già pronta o da uno dei Suoi modelli, poi cambi tutto ciò che vuole.',
        alt: 'La pagina dei modelli con unità già pronte.',
      },
      assistantForm: {
        title: 'Chieda all’assistente IA',
        text: 'Scelga una scheda, un quiz o un piano di lezione, poi materia, classe, argomento e lingua. Selezioni Supporto ESL per materiale al livello di chi impara l’inglese, secondo WIDA e gli standard di Porto Rico.',
        alt: 'Il modulo dell’assistente IA con tipo, argomento, classe e supporto ESL.',
      },
      assistantResult: {
        title: 'Riveda la bozza',
        text: 'La bozza è pronta in pochi secondi. La copi, la stampi, la faccia leggere ad alta voce, la apra in Canva o la salvi su OneDrive.',
        alt: 'Una scheda preparata dall’assistente IA.',
      },
      assistantSources: {
        title: 'Supportata da fonti affidabili',
        text: 'Ogni bozza è pronta all’uso così com’è. Se vuole, aggiunga link a siti web affidabili e adatti ai bambini, come NASA, Smithsonian e National Geographic, che la confermano; ciò che non confermano viene elencato perché Lei lo controlli.',
        alt: 'Una scheda con le fonti da siti web affidabili e le affermazioni da controllare.',
      },
      rubric: {
        title: 'Crei rubriche',
        text: 'Inizi una rubrica da zero o la faccia preparare all’IA, poi modifichi ogni criterio e livello. La usi per valutare le risposte scritte.',
        alt: 'Una rubrica con criteri e livelli, pronta da modificare.',
      },
      presentation: {
        title: 'Prepari una presentazione',
        text: 'Indichi un argomento e il numero di slide, scelga un tema e modifichi ogni slide prima di presentare.',
        alt: 'Una presentazione preparata dall’IA, aperta nell’editor di slide.',
      },
      presentationActivity: {
        title: 'Diapositive di attività',
        text: 'L’IA aggiunge un riscaldamento e una verifica rapida. Trasformi qualsiasi diapositiva in sondaggio, nuvola di parole, risposta aperta, disegno, verifica rapida o autovalutazione, e modifichi la domanda e le opzioni.',
        alt: 'Una diapositiva con una verifica rapida: una domanda e opzioni con lettere, nell’editor delle diapositive.',
      },
      presentationLive: {
        title: 'Presenti dal vivo',
        text: 'Gli studenti entrano con un PIN dal proprio dispositivo e rispondono mentre Lei presenta: sondaggi, nuvole di parole, disegni e verifiche rapide. È Lei a decidere quando chiudere le risposte e mostrare i risultati. I nomi non compaiono sullo schermo grande, a meno che Lei non li attivi.',
        alt: 'La schermata della lezione dal vivo dell’insegnante con le risposte della classe a una verifica rapida.',
      },
      lessonSummary: {
        title: 'Che cosa non ha capito la mia classe?',
        text: 'Dopo una lezione dal vivo, l’IA legge le risposte e scrive una bozza di ciò che la classe sembra non aver capito, con ciò che lo mostra e un’idea per rispiegarlo. Vede gli studenti solo come numeri; Lei vede i loro nomi. Una bozza privata, mai un voto.',
        alt: 'La bozza dell’IA su ciò che una classe non ha capito in una lezione dal vivo, con i nomi degli studenti accanto a ogni punto.',
      },
      presentationExport: {
        title: 'La presenti ovunque',
        text: 'Presenti dal browser, scarichi il PowerPoint, la invii a Google Classroom e Slides, la apra in Canva o la salvi su OneDrive.',
        alt: 'Le opzioni di una presentazione per inviarla a Google Classroom, Canva e OneDrive.',
      },
      prepStart: {
        title: 'Una frase, un’intera settimana',
        text: 'Scriva cosa insegna questa settimana. L’Agente di preparazione prepara il piano, le slide e le schede per ogni giorno, un quiz per venerdì e una nota per le famiglie.',
        alt: 'Il modulo dell’Agente di preparazione con una frase che descrive la settimana.',
      },
      prepReview: {
        title: 'Lei rivede prima che parta qualsiasi cosa',
        text: 'Legga ogni elemento, lo tenga o lo scarti, e modifichi l’email alle famiglie. Nulla viene pubblicato o inviato finché non lo decide Lei.',
        alt: 'La revisione dell’Agente di preparazione con il piano della settimana, le schede, il quiz e l’email alle famiglie.',
      },
      assignmentList: {
        title: 'Tutti i compiti in un unico posto',
        text: 'Compiti, nel menu, elenca i compiti di ogni classe con la scadenza, se gli studenti li vedono già e chi li ha consegnati. Ne crei uno nuovo in alto e passi subito alle sue domande.',
        alt: 'La pagina Compiti di una classe: un modulo per un nuovo compito sopra l’elenco dei compiti con scadenze e consegne.',
      },
      pdfImport: {
        title: 'Trasformi un PDF in un compito online',
        text: 'Carichi una scheda o una verifica in PDF. L’IA ne legge le domande in un editor dove Lei controlla ognuna prima di salvare.',
        alt: 'Domande importate da un PDF, pronte da controllare e salvare.',
      },
      studentLinks: {
        title: 'Condivida con i link degli studenti',
        text: 'Ogni studente riceve un link privato: nessun account né password da gestire. Può sostituire o disattivare un link in qualsiasi momento.',
        alt: 'La pagina dei link degli studenti con un link per ogni studente.',
      },
      studentAnswer: {
        title: 'Gli studenti rispondono da qualsiasi dispositivo',
        text: 'Gli studenti aprono il loro link su telefono, tablet o computer, rispondono e consegnano. Le domande possono essere lette ad alta voce.',
        alt: 'Uno studente che risponde a un compito dal telefono.',
      },
      aiGrading: {
        title: 'L’IA suggerisce, Lei decide',
        text: 'Le domande a scelta si correggono da sole. Per le risposte scritte l’IA suggerisce un punteggio e un commento, e nulla conta finché Lei non lo conferma o lo modifica.',
        alt: 'La risposta di uno studente con un punteggio suggerito dall’IA in attesa della conferma dell’insegnante.',
      },
      gradebook: {
        title: 'Un registro dei voti che fa i conti',
        text: 'Categorie ponderate, il voto complessivo di ogni studente e solo i voti che ha confermato.',
        alt: 'Il registro dei voti con le categorie e il voto complessivo di ogni studente.',
      },
      reportCards: {
        title: 'Pagelle in pochi minuti',
        text: 'Aggiunga un commento per ogni studente e scarichi le pagelle in PDF, una alla volta o per tutta la classe.',
        alt: 'Pagelle con i voti per categoria e il commento dell’insegnante.',
      },
      gameBuilder: {
        title: 'Crei un gioco in pochi minuti',
        text: 'Scriva le Sue domande o le faccia preparare all’IA, poi scelga tra undici modalità come Quiz, Contro il tempo, Abbinamenti, Memory e Cruciverba.',
        alt: 'L’editor dei giochi con le carte delle domande.',
      },
      sortGroups: {
        title: 'Smista nei gruppi',
        text: 'Gli studenti mettono ogni elemento nel suo gruppo: da soli, come compito o dal vivo, quando tutti toccano sul telefono il gruppo di ogni elemento. Poi possono esercitarsi solo sui gruppi sbagliati.',
        alt: 'Il creatore di giochi in Smista nei gruppi: il gruppo “Più di 1/2” con tre frazioni.',
      },
      questionTypes: {
        title: 'Domande da scrivere, cursore e sondaggio',
        text: 'Oltre alla scelta multipla, gli studenti possono scrivere la risposta (accenti e maiuscole non contano), scegliere un numero su un cursore con punti se ci vanno vicino, o votare in un sondaggio che non dà punti. Dopo un gioco dal vivo vedi cosa hanno scritto, senza nomi.',
        alt: 'Una scheda domanda trasformata in cursore, con intervallo, numero giusto e margine.',
      },
      gameReview: {
        title: 'Gli studenti capiscono il perché',
        text: 'Dopo un round, gli studenti rivedono le domande sbagliate con la risposta giusta e una breve spiegazione del perché.',
        alt: 'La revisione di uno studente dopo un gioco, con le risposte giuste e le spiegazioni.',
      },
      practiseMistakes: {
        title: 'Esercitarsi solo sugli errori',
        text: 'Dopo un giro, lo studente tocca “Esercitati sugli errori” per rigiocare solo quelle domande, finché non le indovina tutte. La pratica non cambia mai un voto o un punteggio. Funziona anche dopo i giochi dal vivo.',
        alt: 'Il giro di pratica di uno studente con solo le domande sbagliate.',
      },
      homework: {
        title: 'Giochi come compiti',
        text: 'Assegna qualsiasi gioco della classe come compito con una data di consegna. Gli studenti ci giocano con calma dal loro link, tutte le volte che vogliono; le famiglie lo vedono nel portale. Vedi chi ha finito, chi è in ritardo o non ha iniziato, il punteggio migliore di ogni studente e le domande più sbagliate. La valutazione resta spenta finché non la attivi.',
        alt: 'La pagina dei progressi di un compito: studenti che hanno finito o non hanno iniziato, punteggi migliori e domande più sbagliate.',
      },
      aiExplanations: {
        title: 'Spiegazioni scritte per Lei',
        text: 'Con un clic chiede all’IA di scrivere un breve “perché” per ogni carta che non ne ha. Lei le legge e le modifica prima di salvare.',
        alt: 'Spiegazioni scritte dall’IA, pronte per la revisione dell’insegnante.',
      },
      coverage: {
        title: 'Veda quali standard ha trattato',
        text: 'Il rapporto di copertura mostra i risultati della classe su ogni standard che ha indicato, con un clic per riprendere ciò che richiede più lavoro.',
        alt: 'Il rapporto di copertura degli standard di una classe.',
      },
      presentationStandards: {
        title: 'Anche le diapositive contano nel piano',
        text: 'Scelga le classi e gli standard di una presentazione: appaiono come pianificati nella mappa del curricolo di ogni classe. Nulla è segnato come insegnato finché non lo dice Lei.',
        alt: 'Le classi e gli standard di una presentazione, scelti dall’elenco ufficiale.',
      },
      curriculumMap: {
        title: 'Veda tutto l’anno in una mappa',
        text: 'Tutti gli standard della classe: pianificati, insegnati, verificati e appresi. Lei segna con un tocco ciò che ha insegnato, e la direzione sceglie il mese di ogni standard e vede quante classi sono a ogni passo.',
        alt: 'La mappa del curricolo di una classe, con ogni standard pianificato, insegnato, verificato o appreso.',
      },
      liveLobby: {
        title: 'Avvii un gioco dal vivo',
        text: 'Proietti il gioco sul grande schermo. Gli studenti inquadrano il codice QR o digitano un PIN di 6 cifre, poi toccano il proprio nome nel Suo elenco. Dalla propria pagina entrano con un tocco.',
        alt: 'La sala d’attesa del gioco dal vivo con un codice QR, il PIN e gli studenti che sono entrati.',
      },
      livePlayer: {
        title: 'Gli studenti giocano dal telefono',
        text: 'Ogni studente risponde dal proprio dispositivo, contro il tempo, con punti per la velocità e le serie di risposte giuste.',
        alt: 'Uno studente che risponde a una domanda di un gioco dal vivo dal telefono.',
      },
      liveSupports: {
        title: 'I supporti giocano con loro',
        text: 'I supporti di uno studente lo seguono nel gioco: lettere facili da leggere, domande lette ad alta voce, calcolatrice e tutti i punti velocità a chi serve più tempo. Li mostra solo il suo schermo.',
        alt: 'Una domanda di un gioco dal vivo sul telefono di uno studente, con un pulsante per ascoltare e lettere facili da leggere.',
      },
      liveReveal: {
        title: 'Svelare, spiegare, andare avanti',
        text: 'Dopo ogni domanda il grande schermo mostra la risposta giusta, come ha risposto la classe e perché, poi la classifica.',
        alt: 'Il grande schermo con la risposta giusta, le risposte della classe e la spiegazione.',
      },
      liveTeams: {
        title: 'Giocare a squadre',
        text: 'Divida la classe in 2–6 squadre di colori. Ogni squadra ottiene la media dei suoi giocatori, quindi anche una squadra piccola può vincere.',
        alt: 'Il grande schermo con le squadre di colori in ordine di media dei punti.',
      },
      learningPath: {
        title: 'Percorsi di apprendimento personali',
        text: 'Prepari una breve serie di lezioni per uno studente sull’argomento di cui ha bisogno. Lei la modifica, poi la assegna al suo link.',
        alt: 'Un percorso di apprendimento preparato per uno studente, aperto nell’editor.',
      },
      studentLesson: {
        title: 'Lezioni al ritmo di ogni studente',
        text: 'Lo studente legge ogni lezione, risponde a una breve verifica e vede il suo punteggio. Lei vede i suoi progressi.',
        alt: 'Uno studente che segue una lezione dal telefono.',
      },
      insights: {
        title: 'Sappia chi potrebbe aver bisogno di aiuto',
        text: 'La pagina di ogni studente riunisce voti, presenze e note. Un riepilogo dell’IA suggerisce i prossimi passi da valutare.',
        alt: 'La pagina di uno studente con voti, presenze e un riepilogo dell’IA.',
      },
      announcements: {
        title: 'Pubblichi notizie per le famiglie',
        text: 'Pubblichi un avviso per tutta la scuola o per una classe. Le famiglie lo leggono nel loro portale, e può anche inviare una sola e-mail a ogni famiglia, nella sua lingua.',
        alt: 'La pagina degli avvisi con una gita pubblicata per tutta la scuola.',
      },
      schoolCalendar: {
        title: 'Un calendario scolastico che le famiglie possono seguire',
        text: 'Aggiunga i giorni senza scuola e gli eventi della scuola. Le famiglie vedono i prossimi 90 giorni nel portale e possono aggiungere il calendario al telefono.',
        alt: 'Il calendario scolastico con un giorno senza scuola e una serata per le famiglie.',
      },
      lunchMenu: {
        title: 'Il menù della mensa della settimana',
        text: 'Scriva il pranzo di ogni giorno con le note sulle allergie, copi la settimana scorsa per risparmiare tempo o carichi il menù del mese in PDF. Le famiglie vedono questa settimana e la prossima nel portale.',
        alt: 'La pagina del menù della mensa con una settimana di pranzi e note sulle allergie.',
      },
      familyForms: {
        title: 'I moduli che le famiglie restituiscono',
        text: 'Pubblichi il regolamento, i moduli e le autorizzazioni. Le famiglie li scaricano e rimandano copie firmate dal telefono; Lei approva ognuna o chiede modifiche, e ogni apertura viene registrata.',
        alt: 'L’elenco delle restituzioni con lo stato di ogni studente per un’autorizzazione.',
      },
      familyConsent: {
        title: 'Il consenso delle famiglie con firma digitata',
        text: 'Chieda alle famiglie un sì o un no: una gita, delle foto, o l’uso delle informazioni degli studenti e degli strumenti di IA. Le famiglie firmano nel portale scrivendo il proprio nome; Lei vede chi ha risposto, ricorda a chi manca e scarica il registro. La Sua scuola può anche richiedere il consenso prima che i link degli studenti si aprano, o prima che l’IA lavori sui loro compiti.',
        alt: 'Le risposte a una richiesta di consenso per le foto, con la risposta e la firma di ogni famiglia.',
      },
      progressReports: {
        title: 'Rapporti sui progressi firmati dalle famiglie',
        text: 'Invii a ogni famiglia una copia della pagella del figlio con un clic: i voti che Lei ha confermato, le presenze e il Suo commento, così com’erano quel giorno. Le famiglie la leggono nel portale e firmano di averla letta; Lei vede chi ha firmato, ricorda agli altri con un nuovo link e scarica il registro.',
        alt: 'Un invio di rapporti sui progressi, con la famiglia di ogni studente segnata come firmata o in attesa.',
      },
      pickupList: {
        title: 'Contatti ed elenco per l’uscita',
        text: 'Registri i genitori e i contatti di emergenza di ogni studente e stampi chi può ritirarlo. Le famiglie controllano i propri nel portale, con i numeri in parte nascosti.',
        alt: 'Un elenco per l’uscita da stampare: chi può ritirare ogni studente e chi chiamare in caso di emergenza.',
      },
      familyMessages: {
        title: 'Messaggi con le famiglie',
        text: 'Le famiglie scrivono all’insegnante del proprio figlio o figlia dal portale, e l’insegnante risponde nell’app. L’e-mail avvisa solo che c’è un messaggio, mai che cosa dice.',
        alt: 'Una conversazione tra una famiglia e l’insegnante, con la casella di risposta.',
      },
      parentPortal: {
        title: 'Tenga informate le famiglie',
        text: 'Le famiglie aprono un link privato per vedere i voti confermati e le presenze. Le note settimanali dell’Agente di preparazione possono arrivare a ogni famiglia nella sua lingua.',
        alt: 'Il portale per le famiglie su un telefono con voti e presenze.',
      },
      subPacket: {
        title: 'Sia pronto per un supplente',
        text: 'Il pacchetto per il supplente raccoglie orario, elenco della classe, piani, routine e contatti, pronto da stampare.',
        alt: 'Un pacchetto per il supplente con orario, elenco della classe e routine.',
      },
      integrations: {
        title: 'Colleghi i Suoi strumenti',
        text: 'Colleghi Google Classroom, Google Drive, Microsoft OneDrive e Teams, Canva e il Suo calendario. Sceglie Lei cosa condividere, uno strumento alla volta.',
        alt: 'La pagina Strumenti collegati con Google, Microsoft e Canva.',
      },
      schoolSystems: {
        title: 'La piattaforma dei corsi della Sua scuola',
        text: 'Le scuole possono aprire TeacherHubPro dentro Canvas, Schoology, Moodle e D2L Brightspace e rimandare i voti confermati, tramite lo standard LTI 1.3. Disponibile su richiesta.',
        alt: 'La sezione dei sistemi scolastici in Strumenti collegati.',
      },
      schoolOverview: {
        title: 'La panoramica della scuola',
        text: 'I dirigenti scolastici vedono come ogni insegnante usa l’app e possono attivare o disattivare per la scuola le funzioni IA e le segnalazioni sugli studenti.',
        alt: 'La panoramica della scuola con l’utilizzo per insegnante e le impostazioni per tutta la scuola.',
      },
      applyForm: {
        title: 'La domanda di iscrizione online',
        text: 'Le famiglie fanno domanda da un link sul Suo sito. Il modulo si apre con il logo e il nome della scuola, le ringrazia nella loro lingua e funziona su qualsiasi telefono.',
        alt: 'La domanda di iscrizione online su un telefono, con il logo e il nome della scuola in alto.',
      },
      admissions: {
        title: 'Iscrizioni online',
        text: 'Condivida un link e le famiglie fanno domanda online nella loro lingua: genitori, indirizzo e ogni figlio. Esamini ogni domanda, prendi note che la famiglia non vede mai, e la accetti o no.',
        alt: 'Una domanda con lo studente, i genitori e lo stato e le note della scuola.',
      },
      schoolUsers: {
        title: 'Gestisca gli utenti della scuola',
        text: 'Assegni a insegnanti e amministratori il ruolo giusto e passi una classe a un altro insegnante quando qualcuno lascia la scuola.',
        alt: 'La pagina degli utenti della scuola con i ruoli.',
      },
      approvals: {
        title: 'Un registro di ogni decisione dell’IA',
        text: 'Il lavoro dell’IA arriva a studenti e famiglie solo dopo l’approvazione di un insegnante. Il registro delle approvazioni mostra chi ha approvato cosa e quando, senza nomi né voti degli studenti.',
        alt: 'Il registro delle approvazioni con ciò che gli insegnanti hanno approvato.',
      },
      dataExport: {
        title: 'I Suoi dati restano Suoi',
        text: 'Scarichi tutti i dati della Sua scuola in qualsiasi momento, oppure elimini Lei stesso la scuola e i suoi dati.',
        alt: 'La pagina delle impostazioni con il download e l’eliminazione dei dati della scuola.',
      },
      languages: {
        title: 'Sette lingue',
        text: 'Usi l’app in inglese, spagnolo, francese, portoghese, tedesco, italiano o cinese. L’IA scrive nella lingua che sceglie.',
        alt: 'La pagina delle impostazioni con la scelta della lingua.',
      },
      questionStandards: {
        title: 'Standard su ogni domanda',
        text: 'Colleghi a ogni domanda gli standard che verifica. L’IA li suggerisce e Lei approva.',
        alt: 'Un editor di domande con gli standard su ogni domanda.',
      },
      skillGroups: {
        title: 'Veda chi ha bisogno di cosa',
        text: 'I voti confermati danno a ogni studente un livello su ogni standard. Intelligenza della classe raggruppa la classe in da rispiegare, da esercitare e acquisito, con le prove.',
        alt: 'La pagina delle abilità di una classe con gli studenti raggruppati per livello su ogni standard.',
      },
      supportPlan: {
        title: 'Piani di supporto per ogni gruppo',
        text: 'Per ogni gruppo, l’IA prepara un piano di supporto con attività e minuti, senza nomi di studenti. Lei lo modifica e approva, poi crea la sua scheda o il suo gioco.',
        alt: 'Una bozza di piano di supporto dell’IA con un obiettivo e attività a tempo.',
      },
      followUp: {
        title: 'Verifichi che abbia funzionato',
        text: 'Una verifica di controllo mostra il punteggio di ogni studente prima e dopo il piano. Lei registra l’esito e il Centro di controllo conta il tempo risparmiato.',
        alt: 'Il controllo di un piano di supporto con i punteggi prima e dopo.',
      },
      learningProfile: {
        title: 'Un profilo per ogni studente',
        text: 'Il profilo di apprendimento di ogni studente mostra punti di forza, progressi, storia dei supporti e supporti, solo da voti confermati.',
        alt: 'Il profilo di apprendimento di uno studente con punti di forza e progressi.',
      },
      learningSupports: {
        title: 'Supporti, non etichette',
        text: 'Spunti ciò di cui uno studente ha bisogno, mai un’etichetta. Le sue pagine si aprono con strumenti come lettere facili da leggere, una domanda alla volta e lettura ad alta voce.',
        alt: 'I supporti di uno studente, spuntati per area di bisogno.',
      },
      observations: {
        title: 'Veda ciò che si ripete',
        text: 'Annoti ciò che vede con pochi tocchi, mai una diagnosi. TeacherHubPro mostra l’andamento nel tempo, suggerisce supporti da provare e mantiene ogni voce visibile solo a Lei.',
        alt: 'Il registro delle osservazioni di un insegnante con un grafico settimanale e supporti da provare.',
      },
      adaptedAssignment: {
        title: 'Compiti adattati',
        text: 'Chieda una versione di un compito per studenti scelti. La vedono con lo stesso titolo, senza etichetta. Più facile da affrontare, mai più facile da superare.',
        alt: 'Un compito con una versione adattata per studenti scelti.',
      },
      adaptedGame: {
        title: 'Giochi adattati',
        text: 'Gli studenti scelti giocano la propria versione di un gioco come compito, senza etichetta, e le risposte giuste contano lo stesso.',
        alt: 'Un gioco con una versione adattata per studenti scelti.',
      },
      studyHelper: {
        title: 'Un aiuto allo studio',
        text: 'Quando lo attiva, gli studenti fanno domande a un aiuto allo studio sugli argomenti della classe, dal proprio link. Resta in tema e Lei può leggere ogni conversazione.',
        alt: 'Uno studente chiede all’aiuto allo studio delle frazioni, su un telefono.',
      },
      projects: {
        title: 'Progetti dal mondo reale',
        text: 'L’IA prepara un progetto concreto con una rubrica. Lei lo modifica e lo assegna e, quando gli studenti lo consegnano, l’IA suggerisce un voto che conferma Lei.',
        alt: 'Una bozza di progetto concreto con giorni, attività e una rubrica.',
      },
      familyCards: {
        title: 'Schede di apprendimento per le famiglie',
        text: 'L’IA prepara una scheda che spiega un’abilità nella lingua della famiglia. Le famiglie la vedono solo dopo che Lei l’ha controllata e condivisa.',
        alt: 'Il telefono di una famiglia con una scheda su un’abilità che il figlio sta imparando.',
      },
      familySupports: {
        title: 'Le famiglie vedono che cosa aiuta',
        text: 'Scelga quali supporti vede la famiglia. Il portale spiega che cosa fa ciascuno a scuola, con un’idea semplice per casa. Può smettere di condividere quando vuole.',
        alt: 'Il telefono di una famiglia con ciò che aiuta il figlio, a scuola e a casa.',
      },
      schoolLearning: {
        title: 'L’apprendimento in tutta la scuola',
        text: 'La dirigenza vede i livelli di abilità di tutte le classi dai risultati confermati, senza nomi di studenti, e come sono cambiati.',
        alt: 'Il cruscotto di apprendimento della scuola con i livelli di abilità per classe.',
      },
      impactReport: {
        title: 'Report di impatto verificati',
        text: 'I report, costruiti solo da dati confermati, confrontano il prima e il durante e si pubblicano come link sigillato che può condividere o disattivare.',
        alt: 'Un report di impatto verificato che confronta il prima e il durante.',
      },
      privacyCenter: {
        title: 'Il centro privacy',
        text: 'Veda per quanto tempo si conservano i dati e chi ha aperto ogni scheda studente. Un dirigente vede l’apprendimento della scuola, ma non apre schede fuori dalle proprie classi.',
        alt: 'Il centro privacy con la conservazione dei dati e il registro degli accessi.',
      },
      pilot: {
        title: 'Un progetto pilota strutturato',
        text: 'Imposti un pilota con obiettivi come la frequenza o le ore risparmiate. Un pannello in tempo reale li segue e Termina congela il report.',
        alt: 'Un progetto pilota della scuola con obiettivi e progressi finora.',
      },
      growthCoach: {
        title: 'Il Suo coach privato',
        text: 'Fissi obiettivi e rifletta sulle Sue lezioni, e il coach suggerisce idee da provare. È privato: lo vede solo Lei.',
        alt: 'Il coach di un insegnante con un obiettivo e idee da provare.',
      },
      sharedLibrary: {
        title: 'Condivida con altri insegnanti',
        text: 'Condivida rubriche e piani con la Sua scuola o con tutti gli insegnanti. Il materiale condiviso viene prima controllato e può copiare ciò che condividono gli altri.',
        alt: 'La biblioteca condivisa con rubriche e piani degli insegnanti.',
      },
      courseOutline: {
        title: 'Un corso completo da un titolo',
        text:
          'Scriva un titolo e scelga la materia e la classe. L’IA propone le unità e le lezioni con gli standard del Suo elenco, e Lei cambia ciò che vuole.',
        alt: 'Un corso con le sue unità e lezioni, ognuna con i suoi standard.',
      },
      courseLesson: {
        title: 'Lezioni che arrivano già con le immagini',
        text:
          'L’IA scrive la lettura, un’illustrazione e le domande di esercizio. Crei una nuova immagine con l’IA, disegni un diagramma o carichi la Sua. Gli studenti non vedono nulla finché Lei non dice che è pronta.',
        alt:
          'Una lezione di un corso aperta nell’editor, con un’illustrazione creata dall’IA e i pulsanti per cambiarla.',
      },
      courseStudent: {
        title: 'Gli studenti imparano da un link privato',
        text:
          'Leggono, guardano le immagini e rispondono alle domande di esercizio su qualsiasi dispositivo, senza account. Lei vede chi ha finito ogni lezione.',
        alt: 'Una lezione di un corso con un’illustrazione sul telefono di uno studente.',
      },
    },
  },
};
