import type { GamesGuideMessages } from './marketing-types.ts';

// La guida ai giochi (/help/games) e il suo riepilogo di una pagina, in italiano.
export const gamesGuideIt: GamesGuideMessages = {
  gamesGuide: {
    metaTitle: 'Guida ai giochi: come funzionano i giochi di TeacherHubPro',
    metaDescription:
      'Passo dopo passo: crei un gioco, lasci giocare gli studenti da soli, guidi un gioco dal vivo a squadre, faccia esercitare sugli errori, assegni compiti e decida cosa conta come voto.',
    title: 'Come funzionano i giochi',
    intro:
      'Tutto sui giochi di TeacherHubPro in un solo posto, passo dopo passo. Inizi dal quadro generale, poi vada alla parte che Le serve.',
    contents: 'In questa pagina',
    summaryLink: 'Riepilogo di una pagina da stampare',
    watchTour: 'Guarda il tour dei giochi',
    helpLink: 'Guida ai giochi: come funzionano, passo dopo passo',
    appLink: 'Come funzionano i giochi',

    bigPictureTitle: 'Il quadro generale',
    bigPicture1:
      'Un gioco è un insieme di domande o carte che scrive una volta, oppure che l’IA scrive perché Lei le riveda. Lo assegni a una delle Sue classi così i suoi studenti possono giocarci.',
    bigPicture2: 'Lo stesso gioco si può usare in tre modi:',
    way_own:
      'Da soli: ogni studente apre il proprio link personale (senza account né password) e gioca quando vuole, tutte le volte che vuole.',
    way_live:
      'Dal vivo in classe: mostri un PIN alla lavagna, gli studenti entrano dal telefono e tutti rispondono alla stessa domanda nello stesso momento, da soli o a squadre.',
    way_homework:
      'Come compito: scelga una data di consegna, gli studenti giocano dal loro link e Lei vede chi ha finito, chi è in ritardo e quali domande hanno sbagliato di più.',
    bigPicture3:
      'Un gioco è esercizio finché non decide diversamente: nulla arriva al registro dei voti se non attiva la valutazione e conferma i punteggi. I giri di esercizio non contano mai.',

    modesTitle: 'Le 11 modalità di gioco',
    modesIntro:
      'La modalità decide cosa fanno gli studenti. Ciò che scrive decide quali modalità vanno bene: domande, affermazioni, frasi, termini e definizioni, passaggi o gruppi.',
    modeCol: 'Modalità',
    doesCol: 'Cosa fanno gli studenti',
    writeCol: 'Cosa scrive',
    practiseCol: 'Esercitati sugli errori',
    liveCol: 'Dal vivo in classe',
    yes: 'Sì',
    no: 'No',
    mode_quiz:
      'Rispondono a ogni domanda: scelgono un’opzione, scrivono la risposta, scorrono fino a un numero o votano in un sondaggio.',
    mode_time_attack: 'Le stesse domande contro un orologio di 60 secondi.',
    mode_true_false: 'Decidono se ogni affermazione è vera o falsa.',
    mode_fill_blanks: 'Scrivono la parola mancante in ogni frase.',
    mode_flashcards: 'Girano ogni carta e dicono se la sapevano.',
    mode_matching: 'Abbinano ogni termine alla sua definizione.',
    mode_memory: 'Girano le carte due alla volta per trovare ogni termine e la sua definizione.',
    mode_word_search: 'Trovano i termini nascosti in una griglia di lettere.',
    mode_crossword: 'Completano un cruciverba a partire dalle definizioni.',
    mode_sequence: 'Mettono i passaggi nell’ordine giusto.',
    mode_drag_drop: 'Mettono ogni elemento nel suo gruppo.',
    modesAll:
      'Scelga “Tutte le modalità (sceglie lo studente)” e gli studenti scelgono qualsiasi modalità adatta a ciò che ha scritto. Così un gioco di termini e definizioni si può giocare anche come quiz.',

    makeTitle: 'Creare un gioco',
    make1: 'Apra Giochi. In “Crea un gioco”, scriva un titolo e scelga la modalità e la classe.',
    make2:
      'Scriva le carte: una domanda, affermazione, frase, termine, passaggio o gruppo per carta. Oppure scelga “Modifica come testo” e ne incolli uno per riga.',
    make3:
      'Oppure lasci scrivere l’IA: in “Scrivi un gioco con l’IA”, indichi un argomento e quante carte. Legga e modifichi ogni carta prima di salvare.',
    make4:
      'Aggiunga un’immagine a una carta se aiuta, con una breve descrizione per chi non può vederla. Non usi mai foto che mostrano studenti.',
    make5: 'Etichetti le carte con gli standard che esercitano, se la Sua scuola usa gli standard.',
    make6: 'Salvi. Prema Anteprima per giocarci Lei: le anteprime non vengono mai salvate.',
    makeTypes:
      'Le carte domanda hanno quattro tipi: Scelta multipla, Scrivere la risposta (indichi le risposte accettate), Cursore (un numero, con il margine che consenti) e Sondaggio (nessuna risposta giusta; non riceve mai punteggio).',
    makeExplanations:
      'Gli studenti imparano di più quando vedono il perché. Scriva una breve spiegazione su ogni carta, oppure prema “Chiedi all’IA di scrivere le spiegazioni”: l’IA ne scrive una per ogni carta che non ce l’ha, e Lei le modifica prima di salvare.',

    ownTitle: 'Gli studenti giocano da soli',
    own1: 'Dia agli studenti i loro link: nella classe, apra Link degli studenti e li crei. Ogni link apre la pagina dello studente; non ci sono account né password.',
    own2: 'Il gioco compare in Giochi, nella pagina di ogni studente della classe del gioco.',
    own3: 'Gli studenti rispondono al proprio ritmo. Alla fine vedono il punteggio e “Rivedi le tue risposte”: ogni domanda sbagliata, con la risposta giusta e la spiegazione.',
    own4: '“Gioca ancora” avvia un nuovo giro. La classifica non mostra mai i nomi completi.',
    ownPractise:
      'In Quiz, Contro il tempo, Vero o falso, Completa gli spazi, Abbinamenti e Flashcard, gli studenti hanno anche “Esercitati sugli errori”: un giro solo con le carte sbagliate, finché non le azzeccano tutte. Contro il tempo si esercita senza orologio. L’esercizio non viene mai salvato: non cambia un punteggio, un voto né un compito.',
    ownAnswers:
      'Quando un gioco conta come voto che tiene il tentativo migliore o la media, gli studenti vedono quali domande hanno sbagliato ma non le risposte giuste, così rigiocare non alza il voto ingiustamente. Con “Primo tentativo”, o con la valutazione spenta, vedono risposte e spiegazioni.',

    liveTitle: 'Guidare un gioco dal vivo',
    liveIntro:
      'I giochi dal vivo funzionano con i giochi Quiz, Vero o falso e Smista nei gruppi, e con i giochi “Tutte le modalità” fatti di domande o affermazioni.',
    live1:
      'Apra Giochi dal vivo e scelga il gioco. Scelga Dal vivo (tutti rispondono insieme, sulla Sua lavagna) o Al proprio ritmo (ogni studente gioca da solo durante la lezione).',
    live2:
      'Per un gioco dal vivo può scegliere un numero di squadre. Gli studenti vengono divisi in squadre quando entrano, e la lavagna mostra il punteggio di ogni squadra. Le squadre giocano solo nei giochi dal vivo.',
    live3:
      'Avvii. La lavagna mostra il PIN e l’indirizzo da aprire. Gli studenti lo aprono su qualsiasi telefono o computer, scrivono il PIN e toccano il proprio nome.',
    live4:
      'Quando sono entrati tutti, avvii le domande. Dopo ognuna, la lavagna mostra la risposta giusta e come ha risposto la classe; vada avanti quando vuole.',
    live5:
      'Alla fine vede i risultati finali, la classifica e i punteggi delle squadre. “Vedi cosa hanno scritto gli studenti” mostra le risposte scritte, e “Assegna come compito” manda il gioco a casa.',
    live6: 'Poi il telefono di ogni studente offre “Esercitati sugli errori”.',
    liveNote:
      'I giochi dal vivo servono a imparare: non diventano mai voti. La pagina di ogni gioco mostra i suoi “Dati delle sessioni dal vivo”: le domande più difficili e la precisione di ogni studente.',

    homeworkTitle: 'Compiti',
    homework1:
      'Nella pagina del gioco, in Compiti, scelga la data di consegna (e un’ora, altrimenti scade a fine giornata) e prema “Assegna come compito”. Il gioco deve avere una classe.',
    homework2:
      'Gli studenti lo vedono in cima alla pagina del loro link con “Consegna …”, poi “Fatto ✓” quando giocano. Possono giocarci tutte le volte che vogliono, senza timer su ogni domanda.',
    homework3:
      'Dopo la data di consegna resta giocabile ed è segnato in ritardo. “Chiudi compito” lo toglie dalle pagine di studenti e famiglie, “Riapri compito” lo riporta e “Elimina compito” rimuove solo il compito, mai il gioco né le sue partite.',
    homework4:
      '“Vedi i progressi” mostra ogni studente come Fatto, Fatto in ritardo o Non iniziato, con tentativi, punteggio migliore e prima partita, e le domande sbagliate da più studenti al primo tentativo (solo numeri, senza nomi).',
    homework5:
      'Le famiglie lo vedono nel portale con la data di consegna e se è fatto, mai con un punteggio.',
    homeworkGrading:
      'Il compito da solo non crea un voto: se conta lo decide l’impostazione Valutazione del gioco, spiegata qui sotto.',

    gradingTitle: 'Voti',
    gradingIntro:
      'La valutazione è spenta in ogni nuovo gioco. La attivi solo quando vuole che un gioco conti.',
    grading1:
      'Nella pagina del gioco, in Valutazione, spunti “Conta come voto”, imposti i punti e la categoria del registro e scelga quale tentativo conta: Tentativo migliore, Primo tentativo o Media dei tentativi. Salvi.',
    grading2:
      'Man mano che gli studenti giocano, la tabella Risultati mostra un voto provvisorio per ciascuno.',
    grading3:
      'Controlli i voti, cambi quelli che vuole e prema “Conferma i voti”. Solo i voti confermati arrivano al registro dei voti, alle pagelle e al portale famiglie.',
    rulesTitle: 'Quattro regole da ricordare:',
    rule1: 'I giri di esercizio e le anteprime non contano mai.',
    rule2: 'I giochi dal vivo non diventano mai voti.',
    rule3:
      'Con Tentativo migliore o Media dei tentativi, gli studenti non vedono le risposte giuste dopo un giro. Con Primo tentativo, sì.',
    rule4:
      'Cambiare la classe di un gioco spegne la valutazione: il voto apparteneva alla classe precedente.',

    seeTitle: 'Cosa vedono studenti e famiglie',
    seeStudents: 'Gli studenti, nella pagina del loro link:',
    student1:
      'Prima i compiti, con date di consegna e “Fatto ✓”; poi le consegne, i percorsi di apprendimento e i giochi della classe.',
    student2:
      'In un gioco: una domanda alla volta, il punteggio, la revisione, “Gioca ancora” ed “Esercitati sugli errori”.',
    student3:
      'In un gioco dal vivo: il PIN, il proprio nome dalla lista della classe, la domanda sul telefono e la propria squadra.',
    seeFamilies:
      'Le famiglie, nel portale famiglie: i giochi assegnati come compito con le date di consegna e se sono fatti, e un riepilogo delle partite del figlio o della figlia. I voti dei giochi compaiono solo quando li confermi.',

    faqTitle: 'Domande frequenti',
    q1: 'L’esercizio cambia un voto?',
    a1: 'No. I giri di esercizio e le anteprime non vengono mai salvati, quindi non cambiano mai un punteggio, un voto o un compito.',
    q2: 'Gli studenti possono giocare un compito dopo la data di consegna?',
    a2: 'Sì. Resta segnato in ritardo finché non lo chiude. Lo chiuda per toglierlo dalle pagine degli studenti.',
    q3: 'Perché non posso assegnare un compito o attivare la valutazione?',
    a3: 'Il gioco deve avere una classe. Scegline una in cima alla pagina del gioco e salva.',
    q4: 'Perché i miei studenti non vedono le risposte giuste dopo un giro?',
    a4: 'Il gioco conta come voto che tiene il tentativo migliore o la media. Mostrare le risposte permetterebbe di alzare il voto rigiocando. Scelga Primo tentativo, o spenga la valutazione, per mostrarle.',
    q5: 'Quali giochi posso giocare dal vivo?',
    a5: 'I giochi Quiz, Vero o falso e Smista nei gruppi, e i giochi “Tutte le modalità” fatti di domande o affermazioni. Ogni gioco si può giocare dai link degli studenti e come compito.',
    q6: 'Gli studenti hanno bisogno di un account?',
    a6: 'No. Usano il loro link personale, oppure il PIN e il proprio nome in un gioco dal vivo.',
    q7: 'Cosa fa “Tutte le modalità”?',
    a7: 'Gli studenti scelgono qualsiasi modalità adatta a ciò che ha scritto. Un gioco di termini e definizioni si può giocare anche come quiz.',
    q8: 'Chi vede i nomi degli studenti?',
    a8: 'Lei. Le classifiche non mostrano mai i nomi completi, le domande più sbagliate mostrano numeri senza nomi e ogni famiglia vede solo il proprio figlio o figlia.',

    summaryTitle: 'I giochi in breve',
    summaryIntro:
      'Un riepilogo di una pagina della guida ai giochi, da stampare o tenere a portata di mano.',
    summaryWays: 'Tre modi di giocare',
    summaryModes: 'Le 11 modalità',
    summaryGrades: 'Voti',
    summaryGradesOff:
      'La valutazione è spenta finché non la attivi, e conta solo quando la confermi.',
    summaryFull: 'Leggi la guida completa',
  },
};
