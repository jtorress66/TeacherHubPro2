import type { GamesGuideMessages } from './marketing-types.ts';

// O guia de jogos (/help/games) e o seu resumo de uma página, em português.
export const gamesGuidePt: GamesGuideMessages = {
  gamesGuide: {
    metaTitle: 'Guia de jogos: como funcionam os jogos do TeacherHubPro',
    metaDescription:
      'Passo a passo: crie um jogo, deixe os alunos jogarem sozinhos, conduza um jogo ao vivo em equipes, pratique os erros, passe tarefas de casa e decida o que conta como nota.',
    title: 'Como funcionam os jogos',
    intro:
      'Tudo sobre os jogos do TeacherHubPro em um só lugar, passo a passo. Comece pela visão geral e depois vá para a parte de que precisa.',
    contents: 'Nesta página',
    summaryLink: 'Resumo de uma página para imprimir',
    watchTour: 'Ver o tour dos jogos',
    helpLink: 'Guia de jogos: como funcionam, passo a passo',
    appLink: 'Como funcionam os jogos',

    bigPictureTitle: 'A visão geral',
    bigPicture1:
      'Um jogo é um conjunto de perguntas ou cartões que você escreve uma vez, ou que a IA escreve para você revisar. Atribua-o a uma das suas turmas para que os alunos dela possam jogar.',
    bigPicture2: 'O mesmo jogo pode ser usado de três formas:',
    way_own:
      'Sozinhos: cada aluno abre o seu link pessoal (sem conta e sem senha) e joga quando quiser, quantas vezes quiser.',
    way_live:
      'Ao vivo na aula: você mostra um PIN no quadro, os alunos entram pelo celular e todos respondem à mesma pergunta ao mesmo tempo, sozinhos ou em equipes.',
    way_homework:
      'Como tarefa de casa: você escolhe uma data de entrega, os alunos jogam pelo link e você vê quem terminou, quem atrasou e quais perguntas eles mais erraram.',
    bigPicture3:
      'Um jogo é prática até você decidir o contrário: nada chega ao diário de notas a menos que você ligue a avaliação e confirme as pontuações. Rodadas de prática nunca contam.',

    modesTitle: 'Os 11 modos de jogo',
    modesIntro:
      'O modo decide o que os alunos fazem. O que você escreve decide quais modos servem: perguntas, afirmações, frases, termos e definições, etapas ou grupos.',
    modeCol: 'Modo',
    doesCol: 'O que os alunos fazem',
    writeCol: 'O que você escreve',
    practiseCol: 'Praticar o que errei',
    liveCol: 'Ao vivo na aula',
    yes: 'Sim',
    no: 'Não',
    mode_quiz:
      'Respondem a cada pergunta: escolhem uma opção, digitam a resposta, deslizam até um número ou votam em uma enquete.',
    mode_time_attack: 'As mesmas perguntas contra um relógio de 60 segundos.',
    mode_true_false: 'Decidem se cada afirmação é verdadeira ou falsa.',
    mode_fill_blanks: 'Digitam a palavra que falta em cada frase.',
    mode_flashcards: 'Viram cada cartão e dizem se sabiam.',
    mode_matching: 'Associam cada termo à sua definição.',
    mode_memory: 'Viram cartões de dois em dois para achar cada termo e sua definição.',
    mode_word_search: 'Encontram os termos escondidos em um caça-palavras.',
    mode_crossword: 'Preenchem uma palavra cruzada a partir das definições.',
    mode_sequence: 'Colocam as etapas na ordem certa.',
    mode_drag_drop: 'Colocam cada item no seu grupo.',
    modesAll:
      'Escolha “Todos os modos (o aluno escolhe)” e os alunos escolhem qualquer modo que sirva para o que você escreveu. Assim, um jogo de termos e definições também pode ser jogado como quiz.',

    makeTitle: 'Criar um jogo',
    make1: 'Abra Jogos. Em “Criar um jogo”, digite um título e escolha o modo e a turma.',
    make2:
      'Escreva os cartões: uma pergunta, afirmação, frase, termo, etapa ou grupo por cartão. Ou escolha “Editar como texto” e cole um por linha.',
    make3:
      'Ou deixe a IA escrever: em “Escrever um jogo com IA”, informe um tema e quantos cartões. Você lê e edita cada cartão antes de salvar.',
    make4:
      'Adicione uma imagem a qualquer cartão se ajudar, com uma breve descrição para quem não pode vê-la. Nunca use fotos que mostrem alunos.',
    make5: 'Marque os cartões com os padrões que praticam, se a sua escola usa padrões.',
    make6:
      'Salve. Clique em Pré-visualizar para jogar você mesmo: pré-visualizações nunca são salvas.',
    makeTypes:
      'Os cartões de pergunta têm quatro tipos: Múltipla escolha, Digitar a resposta (você lista as respostas aceitas), Controle deslizante (um número, com a margem que você permitir) e Enquete (sem resposta certa; nunca é pontuada).',
    makeExplanations:
      'Os alunos aprendem mais quando veem o porquê. Escreva uma breve explicação em cada cartão, ou clique em “Pedir à IA para escrever explicações”: a IA redige uma para cada cartão que não tem, e você as edita antes de salvar.',

    ownTitle: 'Os alunos jogam sozinhos',
    own1: 'Dê aos alunos os seus links: na turma, abra Links dos alunos e crie-os. Cada link abre a página do próprio aluno; não há conta nem senha.',
    own2: 'O jogo aparece em Jogos, na página de cada aluno da turma do jogo.',
    own3: 'Os alunos respondem no seu ritmo. No fim, veem a pontuação e “Revise suas respostas”: cada pergunta que erraram, com a resposta certa e a explicação.',
    own4: '“Jogar de novo” começa uma rodada nova. O placar nunca mostra nomes completos.',
    ownPractise:
      'Em Quiz, Contra o relógio, Verdadeiro ou falso, Preencher as lacunas, Associação e Cartões de memorização, os alunos também têm “Praticar o que errei”: uma rodada só com os cartões que erraram, até acertarem todos. Contra o relógio é praticado sem o relógio. A prática nunca é salva: não muda uma pontuação, uma nota nem uma tarefa.',
    ownAnswers:
      'Quando um jogo conta como uma nota que fica com a melhor tentativa ou com a média, os alunos veem quais perguntas erraram, mas não as respostas certas, para que jogar de novo não aumente a nota injustamente. Com “Primeira tentativa”, ou com a avaliação desligada, eles veem as respostas e explicações.',

    liveTitle: 'Conduzir um jogo ao vivo',
    liveIntro:
      'Os jogos ao vivo funcionam com jogos de Quiz, de Verdadeiro ou falso e de Separar em grupos, e com jogos de “Todos os modos” feitos de perguntas ou afirmações.',
    live1:
      'Abra Jogos ao vivo e escolha o jogo. Escolha Ao vivo (todos respondem juntos, no seu quadro) ou No próprio ritmo (cada aluno joga sozinho durante a aula).',
    live2:
      'Em um jogo ao vivo, você pode escolher um número de equipes. Os alunos são colocados em equipes ao entrar, e o quadro mostra a pontuação de cada equipe. As equipes jogam só nos jogos ao vivo.',
    live3:
      'Comece. O quadro mostra o PIN e o endereço a abrir. Os alunos o abrem em qualquer celular ou computador, digitam o PIN e tocam no seu nome.',
    live4:
      'Quando todos tiverem entrado, comece as perguntas. Depois de cada uma, o quadro revela a resposta certa e como a turma respondeu; você avança quando estiver pronto.',
    live5:
      'No fim você vê os resultados finais, o placar e as pontuações das equipes. “Ver o que os alunos digitaram” mostra as respostas digitadas, e “Passar como tarefa” manda o jogo para casa.',
    live6: 'Depois, o celular de cada aluno oferece “Praticar o que errei”.',
    liveNote:
      'Jogos ao vivo servem para aprender: nunca viram notas. A página de cada jogo mostra as suas “Análises ao vivo”: as perguntas mais difíceis e o acerto de cada aluno.',

    homeworkTitle: 'Tarefa de casa',
    homework1:
      'Na página do jogo, em Tarefa de casa, escolha a data de entrega (e uma hora, ou vence no fim do dia) e clique em “Passar como tarefa”. O jogo precisa de uma turma.',
    homework2:
      'Os alunos a veem no topo da página do link com “Entrega: …”, e depois “Feita ✓” quando jogam. Podem jogar quantas vezes quiserem, sem cronômetro em cada pergunta.',
    homework3:
      'Depois da data de entrega ela continua jogável e fica marcada como atrasada. “Fechar tarefa” a tira das páginas de alunos e famílias, “Reabrir tarefa” a traz de volta e “Excluir tarefa” remove só a tarefa, nunca o jogo nem as partidas.',
    homework4:
      '“Ver progresso” mostra cada aluno como Feita, Feita com atraso ou Não começada, com tentativas, melhor pontuação e primeira partida, e as perguntas que mais alunos erraram na primeira tentativa (só números, sem nomes).',
    homework5:
      'As famílias a veem no portal com a data de entrega e se está feita, nunca com uma pontuação.',
    homeworkGrading:
      'A tarefa não cria uma nota sozinha: se conta é decidido pela configuração de Avaliação do jogo, explicada a seguir.',

    gradingTitle: 'Notas',
    gradingIntro:
      'A avaliação vem desligada em todo jogo novo. Ligue-a só quando quiser que um jogo conte.',
    grading1:
      'Na página do jogo, em Avaliação, marque “Contar como nota”, defina os pontos e a categoria do diário de notas, e escolha qual tentativa conta: Melhor tentativa, Primeira tentativa ou Média das tentativas. Salve.',
    grading2:
      'À medida que os alunos jogam, a tabela Resultados mostra uma nota provisória para cada um.',
    grading3:
      'Confira as notas, mude as que quiser e clique em “Confirmar notas”. Só as notas confirmadas chegam ao diário de notas, aos boletins e ao portal da família.',
    rulesTitle: 'Quatro regras para lembrar:',
    rule1: 'Rodadas de prática e pré-visualizações nunca contam.',
    rule2: 'Jogos ao vivo nunca viram notas.',
    rule3:
      'Com Melhor tentativa ou Média das tentativas, os alunos não veem as respostas certas depois de uma rodada. Com Primeira tentativa, veem.',
    rule4: 'Mudar a turma de um jogo desliga a avaliação: a nota pertencia à turma anterior.',

    seeTitle: 'O que alunos e famílias veem',
    seeStudents: 'Os alunos, na página do seu link:',
    student1:
      'Primeiro as tarefas de casa, com datas de entrega e “Feita ✓”; depois as atividades, as trilhas de aprendizagem e os jogos da turma.',
    student2:
      'Em um jogo: uma pergunta de cada vez, a pontuação, a revisão, “Jogar de novo” e “Praticar o que errei”.',
    student3:
      'Em um jogo ao vivo: o PIN, o seu nome na lista da turma, a pergunta no celular e a sua equipe.',
    seeFamilies:
      'As famílias, no portal da família: os jogos de tarefa com datas de entrega e se cada um está feito, e um resumo das partidas do filho ou da filha. As notas dos jogos só aparecem quando você as confirma.',

    faqTitle: 'Perguntas frequentes',
    q1: 'A prática muda uma nota?',
    a1: 'Não. Rodadas de prática e pré-visualizações nunca são salvas, então nunca mudam uma pontuação, uma nota nem uma tarefa.',
    q2: 'Os alunos podem jogar a tarefa depois da data de entrega?',
    a2: 'Sim. Ela fica marcada como atrasada até você fechá-la. Feche-a para tirá-la das páginas dos alunos.',
    q3: 'Por que não consigo passar uma tarefa nem ligar a avaliação?',
    a3: 'O jogo precisa de uma turma. Escolha uma no topo da página do jogo e salve.',
    q4: 'Por que meus alunos não veem as respostas certas depois de uma rodada?',
    a4: 'O jogo conta como uma nota que fica com a melhor tentativa ou com a média. Mostrar as respostas deixaria a nota subir jogando de novo. Escolha Primeira tentativa, ou desligue a avaliação, para mostrá-las.',
    q5: 'Quais jogos posso jogar ao vivo?',
    a5: 'Os de Quiz, Verdadeiro ou falso e Separar em grupos, e os de “Todos os modos” feitos de perguntas ou afirmações. Todo jogo pode ser jogado pelos links dos alunos e como tarefa de casa.',
    q6: 'Os alunos precisam de uma conta?',
    a6: 'Não. Usam o link pessoal, ou o PIN e o seu nome em um jogo ao vivo.',
    q7: 'O que faz “Todos os modos”?',
    a7: 'Os alunos escolhem qualquer modo que sirva para o que você escreveu. Um jogo de termos e definições também pode ser jogado como quiz.',
    q8: 'Quem vê os nomes dos alunos?',
    a8: 'Você. Os placares nunca mostram nomes completos, as perguntas mais erradas mostram números sem nomes e cada família vê só o próprio filho ou filha.',

    summaryTitle: 'Os jogos num relance',
    summaryIntro: 'Um resumo de uma página do guia de jogos, para imprimir ou ter à mão.',
    summaryWays: 'Três formas de jogar',
    summaryModes: 'Os 11 modos',
    summaryGrades: 'Notas',
    summaryGradesOff:
      'A avaliação fica desligada até você ligá-la, e só conta quando você a confirma.',
    summaryFull: 'Ler o guia completo',
  },
};
