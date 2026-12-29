import type { DemoMessages } from './marketing-types.ts';

// The product tour on /demo, in Brazilian Portuguese.
export const demoPt: DemoMessages = {
  demo: {
    metaTitle: 'Demo do TeacherHubPro: cada recurso, passo a passo',
    metaDescription:
      'Um tour guiado pelo TeacherHubPro com telas reais: planos de aula, frequência, correção com IA, jogos, jogos ao vivo, portais da família e muito mais.',
    title: 'Conheça o TeacherHubPro, passo a passo',
    intro:
      'Um tour guiado por todo o aplicativo em {steps} passos, com telas reais. Todos os alunos que você vai ver são fictícios.',
    contents: 'Capítulos',
    chapterNumber: 'Capítulo {n}',
    enlarge: 'Abrir a captura de tela em tamanho real: {title}',
    youtube: 'Mais vídeos no nosso canal do YouTube',
    player: {
      label: 'Vídeo: {title}',
      fallback: 'Este navegador não consegue reproduzir o vídeo.',
      playVideo: 'Reproduzir o vídeo',
      play: 'Reproduzir',
      pause: 'Pausar',
      mute: 'Silenciar',
      unmute: 'Ativar o som',
      captionsOn: 'Ativar legendas',
      captionsOff: 'Desativar legendas',
      speed: 'Velocidade: {rate}×',
      pictureInPicture: 'Picture-in-picture',
      fullscreen: 'Tela cheia',
      exitFullscreen: 'Sair da tela cheia',
      position: 'Posição do vídeo',
      keys: 'Teclas: Espaço reproduz ou pausa, as setas pulam 5 segundos, M silencia, C legendas, F tela cheia.',
      chipLanguages: '{count} idiomas',
      chipCaptions: 'Legendas',
      chipRealScreens: 'Telas reais do app',
    },
    madeUp:
      'Todos os nomes, turmas e notas destas capturas são fictícios. Os rascunhos de IA foram escritos pela IA do aplicativo e aparecem exatamente como ela os escreveu.',
    video: {
      introTitle: 'TeacherHubPro em dois minutos',
      outroTitle: 'Experimente grátis por {days} dias',
      fullTitle: 'O tour completo em um só vídeo',
      fullText: 'Os {count} capítulos em {minutes} minutos. Escolha um capítulo para ir direto a ele.',
      madeUp: 'Todos os alunos mostrados são fictícios.',
    },
    // What the films say and show: the overview’s story, then each chapter’s opening question.
    story: {
      clock: '23:47',
      paper1: 'Planos de aula',
      paper2: 'Testes para corrigir',
      paper3: 'Mensagens das famílias',
      paper4: 'Boletins',
      paper5: 'Segunda-feira',
      nightSay:
        'É domingo à noite. Planos de aula para escrever. Testes para corrigir. Famílias esperando uma resposta. E a segunda-feira está quase chegando.',
      nightShow: 'Domingo à noite',
      dawnSay:
        'Agora imagine abrir o seu computador e ver a sua semana já tomando forma. Este é o TeacherHubPro.',
      dawnShow: 'E se a sua semana já estivesse tomando forma?',
      prepSay: 'Escreva uma frase, e o Agente de preparação redige a sua semana inteira.',
      sentence: 'Frações na reta numérica, com um teste na sexta-feira',
      piece1: 'Plano',
      piece2: 'Slides',
      piece3: 'Exercícios',
      piece4: 'Teste',
      piece5: 'Recado para casa',
      prepShow: 'Uma frase. A semana inteira.',
      reviewSay: 'Você lê, você muda, e nada sai sem a sua aprovação.',
      reviewShow: 'Nada sai sem você',
      standardsSay:
        'Veja o seu ano inteiro em um mapa: cada padrão planejado, ensinado, avaliado e aprendido.',
      standardsShow: 'O ano inteiro em um mapa',
      createSay:
        'Folhas de exercícios, testes e rubricas, redigidos para o seu ano e o seu tema em segundos.',
      createShow: 'Pronto em segundos',
      lessonSay: 'Transforme uma aula em slides, e cada aluno responde no próprio aparelho.',
      lessonShow: 'Cada aluno responde',
      playSay:
        'Depois, transforme a revisão em um jogo. As respostas chegam dos celulares, e a turma toda joga junta.',
      playShow: 'A turma toda joga',
      revealSay: 'Depois de cada pergunta, a tela grande mostra a resposta certa, e por quê.',
      revealShow: 'A resposta certa, e por quê',
      gradingSay:
        'Quando os trabalhos chegam, a IA sugere uma nota e um comentário. Cada decisão é sua.',
      gradingShow: 'A IA sugere. Você decide.',
      skillsSay: 'Veja quem está pronto para avançar, e quem vai precisar de você amanhã.',
      skillsShow: 'Veja quem precisa de você',
      familiesSay: 'As famílias acompanham por um link privado, sem criar conta.',
      familiesShow: 'As famílias sempre por perto',
      languagesSay: 'E tudo isso fala sete idiomas.',
      languagesShow: 'Sete idiomas',
      leadersSay: 'Para a direção, a escola inteira em uma visão clara.',
      leadersShow: 'A escola inteira à vista',
      finaleSay:
        'Recupere os seus domingos à noite. Experimente o TeacherHubPro grátis por {days} dias, sem cartão, em teacherhubpro.com.',
    },
    hooks: {
      start: 'O que você consegue fazer no primeiro minuto?',
      classes: 'Quantos minutos a chamada leva?',
      planning: 'E se planejar ocupasse menos o seu fim de semana?',
      assistant: 'Precisa de uma folha de exercícios para amanhã?',
      presentations: 'E se todas as mãos se levantassem?',
      prep: 'E se uma frase preparasse a sua semana inteira?',
      assignments: 'Uma pilha de trabalhos para corrigir hoje à noite?',
      gradebook: 'Os boletins são para sexta-feira?',
      students: 'Quem mais vai precisar de você amanhã?',
      games: 'E se praticar fosse como brincar?',
      live: 'Quando a sua turma vibrou com frações pela última vez?',
      learning: 'E se cada aluno tivesse o próprio caminho?',
      families: 'As famílias sabem como foi a semana?',
      substitutes: 'Vai faltar amanhã e nada está pronto?',
      connections: 'Já usa Google, Microsoft ou Canva?',
      schools: 'O que está acontecendo de verdade na sua escola?',
      growth: 'Quem ajuda o professor a crescer?',
      courses: 'E se um curso inteiro começasse com um título?',
    },
    chapters: {
      start: {
        title: 'Primeiros passos',
        intro: 'Cadastre-se em um minuto e comece com uma turma de exemplo já pronta.',
      },
      classes: {
        title: 'Turmas, listas de alunos e frequência',
        intro: 'Traga seus alunos de uma planilha e registre a frequência em segundos.',
      },
      planning: {
        title: 'Planejamento de aulas',
        intro:
          'Planos semanais alinhados ao Common Core e aos padrões de Porto Rico, prontos para imprimir.',
      },
      assistant: {
        title: 'Assistente de IA',
        intro:
          'Fichas, quizzes e rubricas criados para a sua série e o seu tema. Você edita e decide.',
      },
      presentations: {
        title: 'Apresentações',
        intro:
          'Slides criados pela IA, prontos para apresentar ou abrir no Google Slides, no Canva ou no OneDrive.',
      },
      prep: {
        title: 'Agente de preparação',
        intro: 'Uma frase vira uma semana inteira, e você revisa tudo antes de qualquer envio.',
      },
      assignments: {
        title: 'Tarefas e correção com IA',
        intro:
          'Transforme um PDF em uma tarefa online, compartilhe com um link e confirme as notas sugeridas pela IA.',
      },
      gradebook: {
        title: 'Diário de notas e boletins',
        intro: 'Categorias com pesos, semestres e boletins, a partir das notas que você confirmou.',
      },
      students: {
        title: 'Conheça cada aluno',
        intro:
          'Veja as habilidades de cada aluno, agrupe a turma pelo que ela precisa e planeje apoios que você aprova.',
      },
      games: {
        title: 'Jogos educativos',
        intro:
          'Onze modos de jogo, com uma explicação para cada resposta e acompanhamento dos padrões.',
      },
      live: {
        title: 'Jogos ao vivo em sala',
        intro: 'Joguem juntos no telão enquanto os alunos respondem pelo celular.',
      },
      learning: {
        title: 'Aprendizagem adaptativa e análises dos alunos',
        intro:
          'Trilhas de aprendizagem personalizadas e sinais precoces de quem pode precisar de ajuda.',
      },
      families: {
        title: 'Portal da família',
        intro:
          'As famílias veem notas, frequência e notícias da escola por um link privado, sem precisar de conta.',
      },
      substitutes: {
        title: 'Pacotes para substituto',
        intro: 'Tudo o que um professor substituto precisa, impresso com um clique.',
      },
      connections: {
        title: 'Ferramentas conectadas',
        intro: 'Funciona com Google, Microsoft, Canva e o sistema de cursos da sua escola.',
      },
      schools: {
        title: 'Para escolas e redes de ensino',
        intro:
          'Uso, controles, um registro das decisões da IA e os seus dados, tudo em um só lugar.',
      },
      growth: {
        title: 'Cresça como professor',
        intro:
          'Um coach privado e uma biblioteca compartilhada entre professores ajudam você a continuar melhorando.',
      },
      courses: {
        title: 'Cursos',
        intro:
          'Crie um curso completo com padrões, imagens e perguntas de prática, e compartilhe por um link privado.',
      },
    },
    steps: {
      signup: {
        title: 'Crie sua conta',
        text: 'Cadastre-se com seu e-mail ou sua conta Google. Seu teste grátis começa na hora, sem cartão.',
        alt: 'A página de cadastro do TeacherHubPro com os campos de nome, e-mail e senha.',
      },
      commandCenter: {
        title: 'Sua Central de Comando',
        text: 'Toda manhã você vê as turmas de hoje, os trabalhos aguardando correção e os alunos que podem precisar de ajuda, tudo em uma só tela.',
        alt: 'A Central de Comando com as turmas de hoje, os trabalhos para corrigir e um aluno que pode precisar de ajuda.',
      },
      sampleClass: {
        title: 'Experimente com uma turma de exemplo',
        text: 'Com um clique, é adicionada uma turma de exemplo com alunos, notas e frequência fictícios, para você experimentar tudo antes de adicionar os seus. Remova-a quando quiser.',
        alt: 'A página da turma de exemplo com seis alunos fictícios.',
      },
      trySample: {
        title: 'Experimente sem cadastro',
        text: 'Qualquer visitante pode abrir uma escola de exemplo com um clique, sem criar conta. Uma barra mostra o tempo e as tentativas de IA restantes; e-mail, pagamentos e conexões ficam desligados, e ela é apagada depois de 24 horas.',
        alt: 'O painel de uma escola de exemplo, com a barra de tempo e tentativas de IA restantes.',
      },
      rosterImport: {
        title: 'Importe sua lista de alunos',
        text: 'Envie uma planilha com nomes e sobrenomes. Número do aluno, e-mail dos responsáveis, adaptações e idioma da família são colunas opcionais.',
        alt: 'A lista de uma turma depois de importar os alunos de uma planilha.',
      },
      accommodations: {
        title: 'Adaptações em um só lugar',
        text: 'Anote uma única vez as adaptações de cada aluno. Elas aparecem onde importam, como no pacote para substituto, e ficam restritas a você e à sua escola.',
        alt: 'O formulário de um aluno com o campo de adaptações preenchido.',
      },
      attendance: {
        title: 'Registre a frequência em segundos',
        text: 'Marque presente, ausente, atrasado ou justificado para cada aluno, informe os minutos de atraso e salve o dia.',
        alt: 'A folha de frequência com uma situação para cada aluno.',
      },
      attendanceReport: {
        title: 'A frequência num relance',
        text: 'O relatório de frequência mostra a taxa de cada aluno e todas as faltas e atrasos nas datas que você escolher.',
        alt: 'O relatório de frequência com a taxa de frequência de cada aluno.',
      },
      planner: {
        title: 'Planeje sua semana com os padrões',
        text: 'Escreva seu plano semanal dia a dia e escolha padrões das listas oficiais do Common Core e de Porto Rico. O texto de cada código preenche as suas expectativas. O aplicativo nunca inventa um código de padrão.',
        alt: 'O planejador semanal com o seletor de padrões de Porto Rico aberto.',
      },
      schoolStandards: {
        title: 'A IA segue os seus padrões',
        text: 'Escolha a lista de padrões da sua escola: Common Core, Texas ou Porto Rico. A IA prepara planos, materiais e jogos apenas com códigos oficiais dessa lista.',
        alt: 'O formulário de planos com IA e a lista de padrões de Porto Rico escolhida.',
      },
      findState: {
        title: 'Encontre os padrões do seu estado',
        text: 'Escolha seu estado e veja o que fazer. Texas, Washington, Nova Jersey, Montana e Porto Rico têm padrões incluídos. Em qualquer outro estado, use US Common Core ou envie seus próprios códigos.',
        alt: 'As configurações, com o Texas escolhido e a sua lista de padrões incluída.',
      },
      ownStandards: {
        title: 'Use os padrões da sua própria escola',
        text: 'Cole a lista da sua escola a partir do Excel, como um programa de religião ou os padrões do seu distrito. Cada linha é conferida antes de salvar, e a lista é privada da sua escola.',
        alt: 'A lista de padrões de uma escola, com cada linha conferida e pronta para salvar.',
      },
      planPrint: {
        title: 'Imprima no formato da sua escola',
        text: 'Imprima os planos no formato clássico, com o cabeçalho da sua escola, ou em um formato simples de uma página.',
        alt: 'Um plano semanal pronto para imprimir no formato clássico.',
      },
      curriculum: {
        title: 'Adicione seus guias curriculares',
        text: 'Envie ou cole os guias de sequência da sua escola. A IA os segue ao criar planos, para que os rascunhos correspondam ao que sua escola ensina.',
        alt: 'A página de guias curriculares com um guia de sequência pronto para usar.',
      },
      templates: {
        title: 'Comece por um modelo',
        text: 'Comece um plano a partir de uma unidade pronta ou de uma sua, e depois mude o que quiser.',
        alt: 'A página de modelos com unidades prontas.',
      },
      assistantForm: {
        title: 'Peça ao assistente de IA',
        text: 'Escolha uma ficha, um quiz ou um plano de aula e, em seguida, a disciplina, a série, o tema e o idioma. Marque Apoio ESL para ter material no nível dos alunos que aprendem inglês, seguindo WIDA e os padrões de Porto Rico.',
        alt: 'O formulário do assistente de IA com tipo, tema, série e Apoio ESL.',
      },
      assistantResult: {
        title: 'Revise o rascunho',
        text: 'O rascunho fica pronto em segundos. Copie, imprima, ouça em voz alta, abra no Canva ou salve no OneDrive.',
        alt: 'Uma ficha criada pelo assistente de IA.',
      },
      assistantSources: {
        title: 'Respaldada por fontes confiáveis',
        text: 'Cada rascunho está pronto para usar como está. Se quiser, adicione links para sites confiáveis e seguros para crianças, como NASA, Smithsonian e National Geographic, que o confirmam; o que eles não confirmam aparece numa lista para você verificar.',
        alt: 'Uma ficha com as fontes de sites confiáveis e as afirmações a verificar.',
      },
      rubric: {
        title: 'Crie rubricas',
        text: 'Comece uma rubrica do zero ou peça um rascunho à IA, e depois edite cada critério e nível. Use-a para corrigir respostas escritas.',
        alt: 'Uma rubrica com critérios e níveis, pronta para editar.',
      },
      presentation: {
        title: 'Crie uma apresentação',
        text: 'Informe um tema e o número de slides, escolha um visual e edite cada slide antes de apresentar.',
        alt: 'Uma apresentação criada pela IA, aberta no editor de slides.',
      },
      presentationActivity: {
        title: 'Slides de atividade',
        text: 'A IA adiciona um aquecimento e uma verificação rápida. Transforme qualquer slide em enquete, nuvem de palavras, resposta aberta, desenho, verificação rápida ou autoavaliação, e edite a pergunta e as opções.',
        alt: 'Um slide com uma verificação rápida: uma pergunta e opções com letras, no editor de slides.',
      },
      presentationLive: {
        title: 'Apresente ao vivo',
        text: 'Os alunos entram com um PIN no próprio dispositivo e respondem enquanto você apresenta: enquetes, nuvens de palavras, desenhos e verificações rápidas. Você decide quando fechar as respostas e mostrar os resultados. Os nomes ficam fora da tela grande, a menos que você os ative.',
        alt: 'A tela da aula ao vivo do professor com as respostas da turma a uma verificação rápida.',
      },
      lessonSummary: {
        title: 'O que minha turma não entendeu?',
        text: 'Depois de uma aula ao vivo, a IA lê as respostas e redige o que a turma parece não ter entendido, com o que mostra isso e uma ideia para ensinar de novo. Ela vê os alunos só como números; você vê o nome deles. Um rascunho privado, nunca uma nota.',
        alt: 'O rascunho da IA sobre o que uma turma não entendeu em uma aula ao vivo, com o nome dos alunos ao lado de cada ponto.',
      },
      presentationExport: {
        title: 'Apresente onde quiser',
        text: 'Apresente pelo navegador, baixe em PowerPoint, envie para o Google Classroom e o Slides, abra no Canva ou salve no OneDrive.',
        alt: 'As opções de uma apresentação para enviá-la ao Google Classroom, ao Canva e ao OneDrive.',
      },
      prepStart: {
        title: 'Uma frase, uma semana inteira',
        text: 'Digite o que você vai ensinar nesta semana. O Agente de preparação cria o plano, os slides e as fichas de cada dia, um quiz de sexta-feira e um recado para as famílias.',
        alt: 'O formulário do Agente de preparação com uma frase descrevendo a semana.',
      },
      prepReview: {
        title: 'Você revisa antes de qualquer envio',
        text: 'Leia cada item, mantenha ou descarte e edite o e-mail para as famílias. Nada é publicado nem enviado até você autorizar.',
        alt: 'A revisão do Agente de preparação com o plano da semana, as fichas, o quiz e o e-mail para as famílias.',
      },
      assignmentList: {
        title: 'Todas as suas tarefas em um só lugar',
        text: 'Tarefas, no menu, lista as tarefas de cada turma com a data de entrega, se os alunos já podem vê-las e quem já entregou. Crie uma nova no topo e vá direto para as perguntas.',
        alt: 'A página de Tarefas de uma turma: um formulário de nova tarefa acima da lista de tarefas com datas e entregas.',
      },
      pdfImport: {
        title: 'Transforme um PDF em uma tarefa online',
        text: 'Envie uma ficha ou uma prova em PDF. A IA leva as questões para um editor onde você confere cada uma antes de salvar.',
        alt: 'Questões importadas de um PDF, prontas para conferir e salvar.',
      },
      studentLinks: {
        title: 'Compartilhe com links dos alunos',
        text: 'Cada aluno recebe um link privado: sem contas nem senhas para gerenciar. Você pode substituir ou desativar um link a qualquer momento.',
        alt: 'A página de links dos alunos com um link para cada aluno.',
      },
      studentAnswer: {
        title: 'Os alunos respondem em qualquer dispositivo',
        text: 'Os alunos abrem o link no celular, no tablet ou no computador, respondem e entregam. As questões podem ser lidas em voz alta.',
        alt: 'Um aluno respondendo a uma tarefa no celular.',
      },
      aiGrading: {
        title: 'A IA sugere, você decide',
        text: 'As questões de múltipla escolha se corrigem sozinhas. Nas respostas escritas, a IA sugere uma nota e um comentário, e nada conta até você confirmar ou alterar.',
        alt: 'A resposta de um aluno com uma nota sugerida pela IA aguardando a confirmação do professor.',
      },
      gradebook: {
        title: 'Um diário de notas que fecha a conta',
        text: 'Categorias com pesos, a nota final de cada aluno e apenas as notas que você confirmou.',
        alt: 'O diário de notas com categorias e a nota final de cada aluno.',
      },
      reportCards: {
        title: 'Boletins em minutos',
        text: 'Adicione um comentário para cada aluno e baixe os boletins em PDF, um por um ou da turma inteira.',
        alt: 'Boletins com notas por categoria e um comentário do professor.',
      },
      gameBuilder: {
        title: 'Crie um jogo em minutos',
        text: 'Escreva suas próprias perguntas ou peça um rascunho à IA, e depois escolha entre onze modos, como Quiz, Contra o relógio, Associação, Jogo da memória e Palavras cruzadas.',
        alt: 'O criador de jogos com cartões de perguntas.',
      },
      sortGroups: {
        title: 'Separar em grupos',
        text: 'Os alunos colocam cada item no seu grupo: sozinhos, como tarefa de casa ou ao vivo, quando todos tocam no celular o grupo de cada item. Depois, podem praticar só os grupos que erraram.',
        alt: 'O criador de jogos em Separar em grupos: o grupo “Mais de 1/2” com três frações.',
      },
      questionTypes: {
        title: 'Perguntas para digitar, controle deslizante e enquete',
        text: 'Além de múltipla escolha, os alunos podem digitar a resposta (acentos e maiúsculas não importam), escolher um número num controle deslizante com pontos por chegar perto, ou votar numa enquete que não dá pontos. Depois de um jogo ao vivo você vê o que digitaram, sem nomes.',
        alt: 'Um cartão de pergunta mudado para controle deslizante, com o intervalo, o número certo e a margem.',
      },
      gameReview: {
        title: 'Os alunos entendem o porquê',
        text: 'Depois de uma rodada, os alunos veem as perguntas que erraram, com a resposta certa e uma breve explicação do porquê.',
        alt: 'A revisão de um aluno depois de um jogo, com as respostas certas e as explicações.',
      },
      practiseMistakes: {
        title: 'Praticar só o que errou',
        text: 'Depois de uma rodada, o aluno toca em “Praticar o que errei” para repetir só essas perguntas, até acertar todas. A prática nunca muda uma nota nem uma pontuação. Também funciona depois dos jogos ao vivo.',
        alt: 'A rodada de prática de um aluno só com as perguntas que errou.',
      },
      homework: {
        title: 'Jogos como tarefa de casa',
        text: 'Passe qualquer jogo da turma como tarefa com data de entrega. Os alunos jogam com calma pelo link, quantas vezes quiserem; as famílias veem no portal. Você vê quem terminou, quem atrasou ou não começou, a melhor pontuação de cada aluno e as perguntas mais erradas. A avaliação fica desligada, a menos que você a ligue.',
        alt: 'A página de progresso de uma tarefa: alunos que terminaram ou não começaram, melhores pontuações e as perguntas mais erradas.',
      },
      aiExplanations: {
        title: 'Explicações escritas para você',
        text: 'Com um clique, a IA escreve um breve “porquê” para cada cartão que não tem um. Você lê e edita antes de salvar.',
        alt: 'Explicações escritas pela IA, prontas para o professor revisar.',
      },
      coverage: {
        title: 'Veja quais padrões você já cobriu',
        text: 'O relatório de cobertura mostra o desempenho da turma em cada padrão que você marcou, com um clique para retomar o que precisa de reforço.',
        alt: 'O relatório de cobertura de padrões de uma turma.',
      },
      presentationStandards: {
        title: 'Os slides também contam no planejamento',
        text: 'Escolha as turmas e os padrões que uma apresentação ensina, e eles aparecem como planejados no mapa curricular de cada turma. Nada é marcado como ensinado até você dizer.',
        alt: 'As turmas e os padrões de uma apresentação, escolhidos da lista oficial.',
      },
      curriculumMap: {
        title: 'Veja o ano inteiro em um mapa',
        text: 'Todos os padrões da série da turma: planejados, ensinados, avaliados e aprendidos. Você marca com um toque o que ensinou, e a direção escolhe o mês de cada padrão e vê quantas turmas estão em cada etapa.',
        alt: 'O mapa curricular de uma turma, com cada padrão planejado, ensinado, avaliado ou aprendido.',
      },
      liveLobby: {
        title: 'Inicie um jogo ao vivo',
        text: 'Coloque o jogo no telão. Os alunos leem o código QR ou digitam um PIN de 6 dígitos e tocam no próprio nome, da sua lista. Da própria página, entram com um toque.',
        alt: 'A sala de espera do jogo ao vivo com um código QR, o PIN e os alunos que entraram.',
      },
      livePlayer: {
        title: 'Os alunos jogam pelo celular',
        text: 'Cada aluno responde no próprio dispositivo, contra o relógio, ganhando pontos por rapidez e por sequências de acertos.',
        alt: 'Um aluno respondendo a uma pergunta de jogo ao vivo no celular.',
      },
      liveSupports: {
        title: 'Os apoios vão junto',
        text: 'Os apoios de cada aluno o acompanham no jogo: letras fáceis de ler, perguntas lidas em voz alta, calculadora e todos os pontos de rapidez para quem precisa de mais tempo. Só a tela do próprio aluno mostra isso.',
        alt: 'Uma pergunta de jogo ao vivo no celular de um aluno, com um botão para ouvir e letras fáceis de ler.',
      },
      liveReveal: {
        title: 'Revelar, explicar e seguir em frente',
        text: 'Depois de cada pergunta, o telão mostra a resposta certa, como a turma respondeu e por quê, e depois o placar.',
        alt: 'O telão mostrando a resposta certa, as respostas da turma e a explicação.',
      },
      liveTeams: {
        title: 'Jogue em equipes',
        text: 'Divida a turma em 2 a 6 equipes de cores. Cada equipe marca a média dos seus jogadores, então uma equipe menor também pode vencer.',
        alt: 'A tela grande com as equipes de cores ordenadas pela média de pontos.',
      },
      learningPath: {
        title: 'Trilhas de aprendizagem personalizadas',
        text: 'Crie uma breve série de lições para um aluno sobre o tema de que ele precisa. Você edita e depois atribui ao link dele.',
        alt: 'Uma trilha de aprendizagem criada para um aluno, aberta no editor.',
      },
      studentLesson: {
        title: 'Lições no ritmo de cada aluno',
        text: 'O aluno lê cada lição, responde a uma verificação rápida e vê sua pontuação. Você acompanha o progresso.',
        alt: 'Um aluno fazendo uma lição no celular.',
      },
      insights: {
        title: 'Saiba quem pode precisar de ajuda',
        text: 'A página de cada aluno reúne notas, frequência e anotações. Um resumo da IA sugere próximos passos para você avaliar.',
        alt: 'A página de um aluno com notas, frequência e um resumo da IA.',
      },
      announcements: {
        title: 'Publique novidades para as famílias',
        text: 'Publique um aviso para a escola toda ou para uma turma. As famílias o leem no portal, e você também pode enviar um só e-mail a cada família, no idioma dela.',
        alt: 'A página de avisos com um passeio publicado para a escola toda.',
      },
      schoolCalendar: {
        title: 'Um calendário escolar que as famílias podem acompanhar',
        text: 'Adicione os dias sem aula e os eventos da escola. As famílias veem os próximos 90 dias no portal e podem adicionar o calendário ao celular.',
        alt: 'O calendário escolar com um dia sem aula e um evento para as famílias.',
      },
      lunchMenu: {
        title: 'O cardápio do almoço da semana',
        text: 'Digite o almoço de cada dia com as observações sobre alergias, copie a semana passada para ganhar tempo ou envie o cardápio do mês em PDF. As famílias veem esta semana e a próxima no portal.',
        alt: 'A página do cardápio do almoço com uma semana de almoços e observações sobre alergias.',
      },
      familyForms: {
        title: 'Formulários que as famílias devolvem',
        text: 'Publique o regulamento, os formulários e as autorizações. As famílias baixam e devolvem cópias assinadas pelo celular; você aprova cada uma ou pede alterações, e cada abertura fica registrada.',
        alt: 'A lista de devoluções com a situação de cada aluno para uma autorização.',
      },
      familyConsent: {
        title: 'Consentimento das famílias com assinatura digitada',
        text: 'Peça às famílias um sim ou um não: um passeio, fotos, ou o uso das informações dos alunos e de ferramentas de IA. As famílias assinam no portal digitando o nome; você vê quem respondeu, lembra quem falta e baixa o registro. Sua escola também pode exigir o consentimento antes de os links dos alunos abrirem, ou antes de a IA trabalhar com as tarefas deles.',
        alt: 'As respostas a um pedido de uso de fotos, com a resposta e a assinatura de cada família.',
      },
      progressReports: {
        title: 'Relatórios de progresso que as famílias assinam',
        text: 'Envie a cada família uma cópia do boletim do filho com um clique: as notas que você confirmou, a frequência e o seu comentário, como estavam naquele dia. As famílias leem no portal e assinam que leram; você vê quem assinou, lembra os demais com um novo link e baixa o registro.',
        alt: 'Um envio de relatórios de progresso, com a família de cada aluno marcada como assinada ou aguardando.',
      },
      pickupList: {
        title: 'Contatos e lista de saída',
        text: 'Guarde os pais e os contatos de emergência de cada aluno e imprima quem pode buscá-lo. As famílias conferem os seus no portal, com os números parcialmente ocultos.',
        alt: 'Uma lista de saída para imprimir com quem pode buscar cada aluno e para quem ligar numa emergência.',
      },
      familyMessages: {
        title: 'Mensagens com as famílias',
        text: 'As famílias escrevem ao professor do seu filho ou filha pelo portal, e o professor responde no aplicativo. O e-mail só avisa que há uma mensagem, nunca o que ela diz.',
        alt: 'Uma conversa entre uma família e o professor, com a caixa de resposta.',
      },
      parentPortal: {
        title: 'Mantenha as famílias informadas',
        text: 'As famílias abrem um link privado para ver as notas confirmadas e a frequência. Os recados semanais do Agente de preparação podem chegar a cada família no próprio idioma.',
        alt: 'O portal da família no celular, com notas e frequência.',
      },
      subPacket: {
        title: 'Esteja pronto para um substituto',
        text: 'O pacote para substituto reúne seu horário, a lista de alunos, os planos, as rotinas e os contatos, pronto para imprimir.',
        alt: 'Um pacote para substituto com horário, lista de alunos e rotinas.',
      },
      integrations: {
        title: 'Conecte suas ferramentas',
        text: 'Conecte Google Classroom, Google Drive, Microsoft OneDrive e Teams, Canva e sua agenda. Você escolhe o que é compartilhado, uma ferramenta de cada vez.',
        alt: 'A página de Ferramentas conectadas com Google, Microsoft e Canva.',
      },
      schoolSystems: {
        title: 'O sistema de cursos da sua escola',
        text: 'As escolas podem abrir o TeacherHubPro dentro do Canvas, Schoology, Moodle e D2L Brightspace e devolver as notas confirmadas, pelo padrão LTI 1.3. Disponível sob pedido.',
        alt: 'A seção de sistemas escolares em Ferramentas conectadas.',
      },
      schoolOverview: {
        title: 'A visão geral da escola',
        text: 'Os gestores escolares veem como cada professor usa o aplicativo e podem ligar ou desligar as funções de IA e os alertas sobre alunos para toda a escola.',
        alt: 'A visão geral da escola com o uso por professor e as opções para toda a escola.',
      },
      applyForm: {
        title: 'A inscrição online',
        text: 'As famílias se inscrevem por um link no site da escola. O formulário abre com o logotipo e o nome da sua escola, agradece no idioma da família e funciona em qualquer celular.',
        alt: 'A inscrição online num celular, com o logotipo e o nome da escola no topo.',
      },
      admissions: {
        title: 'Inscrições online',
        text: 'Compartilhe um link e as famílias se inscrevem online no seu idioma: pais, endereço e cada filho. Você analisa cada pedido, guarda observações que a família nunca vê, e aceita ou não.',
        alt: 'Um pedido com o aluno, os pais e a situação e as observações da escola.',
      },
      schoolUsers: {
        title: 'Gerencie os usuários da sua escola',
        text: 'Dê a professores e administradores o papel certo e passe uma turma para outro professor quando alguém sai.',
        alt: 'A página de usuários da escola com os papéis.',
      },
      approvals: {
        title: 'Um registro de cada decisão da IA',
        text: 'O trabalho da IA só chega a alunos e famílias depois que um professor o aprova. O registro de Aprovações mostra quem aprovou o quê e quando, sem nomes nem notas de alunos.',
        alt: 'O registro de Aprovações listando o que os professores aprovaram.',
      },
      dataExport: {
        title: 'Seus dados continuam seus',
        text: 'Baixe todos os dados da sua escola a qualquer momento, ou exclua você mesmo a escola e os dados dela.',
        alt: 'A página de configurações com o download e a exclusão dos dados da escola.',
      },
      languages: {
        title: 'Sete idiomas',
        text: 'Use o aplicativo em inglês, espanhol, francês, português, alemão, italiano ou chinês. A IA escreve no idioma que você escolher.',
        alt: 'A página de configurações com o seletor de idioma.',
      },
      questionStandards: {
        title: 'Padrões em cada pergunta',
        text: 'Marque cada pergunta com os padrões que ela avalia. A IA sugere e você aprova.',
        alt: 'Um editor de perguntas com padrões marcados em cada pergunta.',
      },
      skillGroups: {
        title: 'Veja quem precisa de quê',
        text: 'As notas confirmadas dão a cada aluno um nível em cada padrão. A Inteligência da sala de aula agrupa a turma em reensinar, praticar e dominado, com as evidências.',
        alt: 'A página de habilidades de uma turma com alunos agrupados por nível em cada padrão.',
      },
      supportPlan: {
        title: 'Planos de apoio para cada grupo',
        text: 'Para qualquer grupo, a IA redige um plano de apoio com atividades e minutos, sem nomes de alunos. Você edita e aprova, e depois cria a ficha ou o jogo.',
        alt: 'Um rascunho de plano de apoio da IA com uma meta e atividades com tempo.',
      },
      followUp: {
        title: 'Confira se funcionou',
        text: 'Uma verificação de acompanhamento mostra a nota de cada aluno antes e depois do plano. Você registra o resultado e a Central de Comando conta o tempo economizado.',
        alt: 'O acompanhamento de um plano de apoio com notas antes e depois.',
      },
      learningProfile: {
        title: 'Um perfil para cada aluno',
        text: 'O perfil de aprendizagem de cada aluno mostra pontos fortes, progresso, histórico de apoios e apoios, só a partir de notas confirmadas.',
        alt: 'O perfil de aprendizagem de um aluno com pontos fortes e progresso.',
      },
      learningSupports: {
        title: 'Apoios, não rótulos',
        text: 'Marque o que um aluno precisa, nunca um rótulo. As páginas dele abrem com ferramentas como letras fáceis de ler, uma pergunta por vez e leitura em voz alta.',
        alt: 'Os apoios de um aluno, marcados por área de necessidade.',
      },
      observations: {
        title: 'Veja o que se repete',
        text: 'Anote o que vê em poucos toques, nunca um diagnóstico. O TeacherHubPro mostra o padrão ao longo do tempo, sugere apoios para tentar e mantém cada registro visível só para você.',
        alt: 'O registro de observações de um professor com um gráfico semanal e apoios para tentar.',
      },
      adaptedAssignment: {
        title: 'Tarefas adaptadas',
        text: 'Peça uma versão de uma tarefa para alunos escolhidos. Eles a veem com o mesmo título, sem rótulo. Mais fácil de acessar, nunca mais fácil de passar.',
        alt: 'Uma tarefa com uma versão adaptada para alunos escolhidos.',
      },
      adaptedGame: {
        title: 'Jogos adaptados',
        text: 'Os alunos escolhidos jogam a própria versão de um jogo como lição de casa, sem rótulo, e as respostas certas continuam valendo.',
        alt: 'Um jogo com uma versão adaptada para alunos escolhidos.',
      },
      studyHelper: {
        title: 'Um ajudante de estudo',
        text: 'Quando você ativa, os alunos perguntam a um ajudante de estudo sobre os temas da turma no próprio link. Ele não sai do tema e você pode ler cada conversa.',
        alt: 'Um aluno pergunta ao ajudante de estudo sobre frações em um celular.',
      },
      projects: {
        title: 'Projetos do mundo real',
        text: 'A IA redige um projeto do mundo real com uma rubrica. Você edita e atribui, e quando os alunos entregam, a IA sugere uma nota que você confirma.',
        alt: 'Um rascunho de projeto do mundo real com dias, tarefas e uma rubrica.',
      },
      familyCards: {
        title: 'Cartões de aprendizagem para famílias',
        text: 'A IA redige um cartão que explica uma habilidade no idioma da família. As famílias só o veem depois que você confere e compartilha.',
        alt: 'O celular de uma família com um cartão sobre uma habilidade que o filho aprende.',
      },
      familySupports: {
        title: 'As famílias veem o que ajuda',
        text: 'Escolha quais apoios a família vê. O portal explica o que cada um faz na escola, com uma ideia simples para casa. Você pode parar de compartilhar quando quiser.',
        alt: 'O celular de uma família com o que ajuda o filho, na escola e em casa.',
      },
      schoolLearning: {
        title: 'A aprendizagem em toda a escola',
        text: 'A direção vê os níveis de habilidade de todas as turmas a partir de resultados confirmados, sem nomes de alunos, e como mudaram.',
        alt: 'O painel de aprendizagem da escola com níveis de habilidade por turma.',
      },
      impactReport: {
        title: 'Relatórios de impacto verificados',
        text: 'Os relatórios, feitos só com registros confirmados, comparam o antes e o durante e são publicados como um link selado que você pode compartilhar ou desativar.',
        alt: 'Um relatório de impacto verificado comparando o antes e o durante.',
      },
      privacyCenter: {
        title: 'A central de privacidade',
        text: 'Veja por quanto tempo os dados são guardados e quem abriu cada registro de aluno. Um diretor vê a aprendizagem da escola, mas não abre registros fora das próprias turmas.',
        alt: 'A central de privacidade com os dados guardados e o registro de acessos.',
      },
      pilot: {
        title: 'Um piloto estruturado',
        text: 'Monte um piloto com metas como frequência ou horas economizadas. Um painel ao vivo acompanha tudo, e Concluir congela o relatório.',
        alt: 'Um piloto da escola com metas e o progresso até agora.',
      },
      growthCoach: {
        title: 'Seu coach de crescimento privado',
        text: 'Defina metas e reflita sobre suas aulas, e o coach sugere ideias para testar. É privado: só você vê.',
        alt: 'O coach de crescimento de um professor com uma meta e ideias para testar.',
      },
      sharedLibrary: {
        title: 'Compartilhe com outros professores',
        text: 'Compartilhe rubricas e planos com sua escola ou com todos os professores. O que é compartilhado é revisado antes, e você pode copiar o que outros compartilham.',
        alt: 'A biblioteca compartilhada com rubricas e planos de professores.',
      },
      courseOutline: {
        title: 'Um curso completo a partir de um título',
        text:
          'Escreva um título e escolha a disciplina e a série. A IA sugere as unidades e lições com padrões da sua lista, e você muda o que quiser.',
        alt: 'Um curso com suas unidades e lições, cada uma com seus padrões.',
      },
      courseLesson: {
        title: 'Lições que já vêm com imagens',
        text:
          'A IA escreve a leitura, uma ilustração e perguntas de prática. Faça uma nova imagem com IA, desenhe um diagrama ou envie a sua. Os alunos não veem nada até você dizer que está pronta.',
        alt:
          'Uma lição de um curso aberta no editor, com uma ilustração feita com IA e os botões para mudá-la.',
      },
      courseStudent: {
        title: 'Os alunos aprendem por um link privado',
        text:
          'Eles leem, veem as imagens e respondem a perguntas de prática em qualquer aparelho, sem conta. Você vê quem terminou cada lição.',
        alt: 'Uma lição de um curso com uma ilustração no celular de um aluno.',
      },
    },
  },
};
