import type { MarketingMessages } from './marketing-types.ts';

// O texto do site público em português: páginas de marketing, o chat do site e as páginas
// legais. Tudo o que ele diz deve ser verdade sobre o aplicativo hoje.

export const marketingPt: MarketingMessages = {
  marketing: {
    marketplace: {
      badgeAlt: 'Acesse no Google Workspace Marketplace',
      trademark:
        'Google Workspace Marketplace e o logotipo do Google Workspace Marketplace são marcas comerciais da Google LLC.',
    },
    nav: {
      label: 'Principal',
      demo: 'Demo',
      features: 'Recursos',
      useCases: 'Casos de uso',
      pricing: 'Preços',
      freeTools: 'Ferramentas grátis',
      contact: 'Contato',
      logIn: 'Entrar',
      startTrial: 'Teste grátis',
    },
    footer: {
      tagline:
        'O sistema operacional inteligente da educação para professores, escolas e famílias que educam em casa.',
      product: 'Produto',
      useCases: 'Casos de uso',
      company: 'Empresa',
      legal: 'Informações legais e confiança',
      ai: 'Recursos de IA',
      integrations: 'Integrações',
      enterprise: 'Escolas e redes de ensino',
      help: 'Ajuda',
      rights: '© {year} TeacherHubPro',
      follow: 'Siga a TeacherHubPro',
      linkedin: 'TeacherHubPro no LinkedIn',
      youtube: 'TeacherHubPro no YouTube',
    },
    testimonials: {
      nancy:
        'O TeacherHubPro me ajudou a simplificar o planejamento das aulas, organizar as atividades da turma e reduzir o tempo que passo com tarefas administrativas. Ter essas ferramentas em uma só plataforma me permite dedicar mais tempo a ensinar e a atender às necessidades individuais de aprendizagem dos meus alunos.',
      omayra:
        'O TeacherHubPro oferece ferramentas práticas que tornam a gestão da sala de aula e o planejamento do ensino mais eficientes. Seus recursos com IA me ajudam a preparar materiais educativos, estimular o engajamento dos alunos e cuidar das minhas responsabilidades diárias de ensino com mais eficácia.',
      johana:
        'Entrei no aplicativo e explorei a parte de geração com IA: criei uma turma, escolhi padrões, criei uma tarefa e um jogo, entre outras coisas. Achei o aplicativo fácil de usar. Ele gerou as tarefas rapidamente e me permitiu salvá-las em PDF. Notei que ele gera notas, relatórios de pontuação e apresentações. Acho que é um bom aplicativo para vender às escolas, já que está em dia com a modernidade, com ferramentas de IA.',
    },
    landing: {
      translatedFromSpanish: 'Traduzido do espanhol',
      pilotCta: 'Solicite um piloto para sua escola',
      pillarPlanTitle: 'Planejar e criar',
      pillarPlanText:
        'Transforme uma frase em uma semana de planos, slides e folhas de exercícios, alinhados aos padrões que você escolher.',
      pillarTeachTitle: 'Ensinar e engajar',
      pillarTeachText:
        'Apresente ao vivo enquanto os alunos respondem no próprio aparelho, use 11 tipos de jogos educativos e registre a frequência com poucos toques.',
      pillarGradeTitle: 'Avaliar e comunicar',
      pillarGradeText:
        'Importe uma prova em PDF, confirme as notas sugeridas pela IA, imprima boletins e compartilhe as notas confirmadas com as famílias.',
      testimonialsTitle: 'O que dizem os professores',
      translatedNote: 'Traduzido do inglês',
      teacherRole: 'Docente',
      metaTitle: 'TeacherHubPro: sistema operacional inteligente da educação',
      metaDescription:
        'Planeje aulas, dê notas, apoie cada aluno e conte com as famílias em um sistema operacional inteligente da educação. A IA rascunha, você decide.',
      featuresTitle: 'Tudo o que uma semana de aulas precisa',
      featuresIntro:
        'Um só sistema conectado para planejar, ensinar, avaliar e falar com as famílias.',
      howTitle: 'Como funciona',
      how1Title: 'Configure suas turmas',
      how1Text:
        'Adicione uma turma e importe a lista de alunos de uma planilha ou do Google Classroom.',
      how2Title: 'Deixe a IA fazer o rascunho',
      how2Text:
        'Peça um plano semanal, slides, uma folha de atividades, um quiz ou a preparação de uma semana inteira. Cada resultado é um rascunho.',
      how3Title: 'Revise e use',
      how3Text:
        'Edite o que quiser e depois ensine, atribua, avalie e compartilhe. Nada chega aos alunos ou às famílias até você aprovar.',
      sourcesTitle: 'IA confiável, respaldada por fontes',
      sources1Title: 'Respaldada por fontes confiáveis',
      sources1Text:
        'Com um clique, uma ficha recebe links para sites confiáveis e seguros para crianças, como NASA, Smithsonian, National Geographic e Khan Academy, que confirmam seus fatos.',
      sources2Title: 'Aponta o que não consegue confirmar',
      sources2Text:
        'Qualquer afirmação que esses sites não confirmem aparece numa lista para você verificar.',
      sources3Title: 'A palavra final é sua',
      sources3Text: 'Nada chega aos alunos até você aprovar.',
      whoTitle: 'Feito para',
      whoIntro:
        'Professores em sala de aula, famílias que educam em casa, tutores e escolas inteiras.',
      trustTitle: 'Dados dos alunos, tratados com cuidado',
      trustIntro: 'Os alunos são menores de idade, e o aplicativo foi construído pensando nisso.',
      trust1:
        'Alunos e pais usam links privados, não contas. Os links são aleatórios, guardados apenas como hashes e podem ser revogados.',
      trust2:
        'Cada registro pertence a uma única escola, e só os professores dessa escola podem acessá-lo.',
      trust3:
        'A IA recebe apenas o que uma tarefa precisa. As análises sobre alunos recebem números, nunca um nome.',
      trust4: 'Notas e sugestões da IA continuam como rascunhos até que um professor as confirme.',
      trustMore: 'Visite a central de confiança',
      pricingTitle: 'Preços simples',
      pricingIntro: 'Comece com um teste grátis de {days} dias. Não é preciso cartão de pagamento.',
      pricingSee: 'Ver todos os planos',
      faqTitle: 'Perguntas',
      faq1Q: 'Preciso de um cartão de pagamento para o teste?',
      faq1A:
        'Não. O teste dá acesso completo por 7 dias; você só escolhe um plano se quiser continuar.',
      faq2Q: 'A IA dá as notas por mim?',
      faq2A:
        'Ela sugere notas e comentários para respostas abertas. Você confirma cada nota antes que ela conte.',
      faq3Q: 'Quais idiomas são aceitos?',
      faq3A:
        'O TeacherHubPro está totalmente disponível em sete idiomas: inglês, espanhol, francês, português, alemão, italiano e chinês, e a IA escreve no idioma que você escolher.',
      faq4Q: 'Funciona com o Google Classroom?',
      faq4A:
        'Sim. Você pode importar listas de alunos, publicar tarefas e documentos do Word, enviar apresentações como Google Slides e criar quizzes no Google Forms.',
      faq5Q: 'A escola inteira pode usar?',
      faq5A:
        'Sim. Os planos Escola e Rede adicionam professores a uma mesma escola, com páginas de administração e importação em massa.',
      faq6Q: 'Posso confiar no que a IA escreve?',
      faq6A:
        'Você pode conferir. Com um clique, uma ficha fica respaldada por links para sites confiáveis e seguros para crianças que confirmam seus fatos, e o que eles não confirmam é apontado. Nada chega aos alunos até você aprovar.',
      ctaTitle: 'Experimente com suas próprias turmas',
      ctaText:
        'Configure uma turma em minutos e deixe a IA fazer o rascunho da sua próxima semana.',
    },
    freeTools: {
      faq1Q: 'Essas ferramentas são mesmo gratuitas?',
      faq1A:
        'Sim. Use a calculadora de notas, o gerador de grupos aleatórios e o criador de rubricas quantas vezes quiser, sem conta e sem período de teste.',
      faq2Q: 'Vocês guardam o que eu digito?',
      faq2A:
        'Não. Cada ferramenta funciona no seu navegador, então nomes, notas e textos de rubricas nunca chegam até nós. Ao fechar a página, tudo é apagado; imprima ou copie o que quiser guardar.',
      faq3Q: 'Posso usá-las com a minha turma?',
      faq3A:
        'Sim. Sorteie nomes ou forme grupos no quadro, imprima uma rubrica para distribuir ou calcule uma nota ponderada numa reunião com os pais.',
      faq4Q: 'O que o TeacherHubPro acrescenta?',
      faq4A:
        'O espaço de trabalho completo reúne suas turmas, o diário de notas, a frequência e os boletins, e a IA dele redige planos de aula, fichas de exercícios e testes para você revisar. Comece um teste grátis para conhecer.',
      metaTitle: 'Ferramentas grátis: notas, grupos e rubricas',
      metaDescription:
        'Ferramentas grátis para professores, sem cadastro: média ponderada, grupos aleatórios, sorteio de nomes e criador de rubricas para imprimir.',
      title: 'Ferramentas grátis para professores',
      intro: 'Use agora mesmo, sem criar conta.',
      open: 'Abrir',
      privacy:
        'Tudo fica no seu computador: nada do que você digita aqui é enviado para nós ou salvo.',
      more: 'Mais ferramentas grátis',
      gradeName: 'Calculadora de notas',
      gradeMetaTitle: 'Calculadora de média ponderada para professores: grátis',
      gradeMetaDescription:
        'Calculadora grátis de média ponderada: digite os pesos e as notas para ver o percentual final, o conceito e o GPA. Nada sai do seu computador.',
      gradeSummary: 'Categorias com pesos na entrada; percentual final, letra e GPA na saída.',
      gradeIntro:
        'Adicione cada categoria com seu peso e digite as notas. A nota final é atualizada enquanto você digita.',
      category: 'Categoria {n}',
      name: 'Nome',
      weight: 'Peso (%)',
      scores: 'Notas',
      scoresHint: 'Uma por linha, como 18/20, 85 ou 92%.',
      unread: '{count} não puderam ser lidas e ficaram de fora.',
      addCategory: 'Adicionar categoria',
      removeCategory: 'Remover categoria',
      result: 'Nota final',
      average: 'Média: {percent}%',
      noScores: 'Ainda sem notas',
      letter: 'Letra',
      gpa: 'GPA (escala de 4,0)',
      empty: 'Digite algumas notas para ver o resultado.',
      weightWarning:
        'Os pesos somam {total}%, não 100%, então cada categoria conta na proporção do seu peso.',
      gradeCta:
        'O diário de notas do TeacherHubPro faz esse cálculo para cada aluno enquanto você lança as notas, e preenche os boletins.',
      groupName: 'Gerador de grupos aleatórios',
      groupMetaTitle: 'Gerador de grupos aleatórios e sorteio de nomes: grátis',
      groupMetaDescription:
        'Cole sua lista de turma para formar grupos aleatórios ou sortear um aluno. Grátis, sem cadastro, e os nomes não saem do seu computador.',
      groupSummary: 'Cole uma lista da turma e forme grupos aleatórios ou sorteie um nome.',
      groupIntro:
        'Cole os nomes, escolha como dividir e aperte o botão. Aperte de novo para novos grupos.',
      names: 'Nomes',
      namesHint: 'Um por linha, ou separados por vírgulas.',
      namesCount: '{count} nomes',
      splitBy: 'Dividir por',
      byCount: 'Número de grupos',
      bySize: 'Pessoas por grupo',
      howMany: 'Quantos',
      make: 'Formar grupos',
      group: 'Grupo {n}',
      pick: 'Sortear um nome',
      picked: 'Sorteado: {name}',
      groupCta:
        'No TeacherHubPro suas listas de turma já estão lá para frequência, notas e jogos ao vivo.',
      rubricName: 'Criador de rubricas',
      rubricMetaTitle: 'Criador de rubricas grátis para professores',
      rubricMetaDescription:
        'Crie uma rubrica de avaliação com seus próprios critérios e níveis, depois imprima ou copie para um documento. Grátis, sem cadastro.',
      rubricSummary: 'Critérios e níveis em uma tabela para imprimir ou copiar.',
      rubricIntro:
        'Dê nome aos critérios e níveis, descreva cada quadro e depois imprima ou copie a rubrica.',
      rubricTitle: 'Título da rubrica',
      rubricTitleDefault: 'Minha rubrica',
      print: 'Imprimir',
      copy: 'Copiar como texto',
      copied: 'Copiado.',
      rubricCta: 'O TeacherHubPro cria rubricas com IA, salva e usa na correção de redações.',
      faqTitle: 'Perguntas frequentes',
      relatedTitle: 'Mais ferramentas grátis para professores',
      gradeFaq1Q: 'Como se calcula uma média ponderada?',
      gradeFaq1A:
        'A média de cada categoria é os pontos obtidos divididos pelos pontos possíveis. Cada média é multiplicada pelo seu peso, e o total é dividido pela soma dos pesos. Uma categoria ainda sem notas fica de fora, e as outras contam em proporção ao seu peso.',
      gradeFaq2Q: 'Quais conceitos e qual GPA ela usa?',
      gradeFaq2A:
        'A é 90% ou mais, B 80%, C 70% e D 60%; abaixo de 60% é F. O GPA usa a escala de 4,0: 90% ou mais é 4,0 e, dentro de cada faixa, cada ponto vale um décimo, então 85% é 3,5.',
      gradeFaq3Q: 'Os pesos precisam somar 100%?',
      gradeFaq3A:
        'Não. Se somarem mais ou menos, cada categoria continua contando em proporção ao seu peso, e a calculadora mostra o total.',
      groupFaq1Q: 'Quantos nomes posso usar?',
      groupFaq1A: 'Até 200, um por linha ou separados por vírgulas.',
      groupFaq2Q: 'Posso formar grupos de tamanho fixo?',
      groupFaq2A:
        'Sim. Escolha “Pessoas por grupo” para grupos de um certo tamanho, ou “Número de grupos” para dividir a turma nessa quantidade de grupos. Clique no botão de novo para uma nova mistura.',
      groupFaq3Q: 'Os nomes ficam salvos em algum lugar?',
      groupFaq3A:
        'Não. Os grupos são formados no seu navegador; nada do que você cola é enviado para nós ou salvo.',
      rubricFaq1Q: 'O que é uma rubrica?',
      rubricFaq1A:
        'Um guia de correção: uma tabela com os critérios avaliados ao lado, os níveis de desempenho no topo e uma descrição de cada nível para cada critério.',
      rubricFaq2Q: 'Como crio uma rubrica aqui?',
      rubricFaq2A:
        'Dê um título, nomeie os critérios e os níveis e descreva cada quadro. Depois clique em Imprimir, ou em Copiar como texto para colar num documento.',
      rubricFaq3Q: 'A IA pode escrever a rubrica para mim?',
      rubricFaq3A:
        'No TeacherHubPro, sim: a IA faz um rascunho da rubrica e você o edita antes de usar. Esta ferramenta grátis é a versão manual, sem precisar de conta.',
    },
    home: {
      bestValue: 'Melhor custo-benefício',
      seeItWork: 'Veja funcionando',
      fullTour: 'Veja o tour completo, passo a passo',
      factTrial: 'Teste grátis de {days} dias',
      factNoCard: 'Sem cartão de pagamento',
      factLanguages: '7 idiomas',
      factSources: 'IA respaldada por fontes confiáveis',
      demoEyebrow: 'Veja funcionando',
      demoTitle: 'Uma frase. Uma semana inteira.',
      demoIntro:
        'Escolha uma tarefa e veja o TeacherHubPro fazê-la. A IA cria rascunhos, e nada chega aos alunos nem às famílias até você aprovar.',
      demoLabel: 'Demonstração',
      sampleNote: 'Turma de exemplo, apenas para ilustrar.',
      replay: 'Ver de novo',
      tabPrep: 'Planejar minha semana',
      tabGrade: 'Corrigir uma prova',
      tabGame: 'Jogar ao vivo',
      tabFamily: 'Informar as famílias',
      prepTitle: 'Agente de preparação',
      prepText:
        'Digite uma frase. Você recebe um plano de segunda a sexta, slides, folhas de exercícios, um quiz de sexta e um e-mail para as famílias, prontos para revisar.',
      prepRule: 'Tudo fica como rascunho até você aprovar.',
      prepPrompt: 'Frações para minha turma do 4.º ano, semana de 23 de novembro',
      prepMon: 'Seg',
      prepTue: 'Ter',
      prepWed: 'Qua',
      prepThu: 'Qui',
      prepFri: 'Sex',
      prepDay1: 'O que é uma fração?',
      prepDay2: 'Frações na reta numérica',
      prepDay3: 'Frações equivalentes',
      prepDay4: 'Comparando frações',
      prepDay5: 'Revisão e quiz',
      prepSlides: '5 apresentações',
      prepWorksheets: '5 folhas de exercícios',
      prepQuiz: 'Quiz de sexta',
      prepEmail: 'E-mail às famílias',
      draft: 'Rascunho',
      approved: 'Aprovado',
      prepReview: 'Revise cada parte, mude o que quiser e depois aprove.',
      prepApprove: 'Aprovar a semana',
      prepDone:
        'Aprovado. Os slides e as folhas de exercícios estão prontos, e o e-mail às famílias foi enviado.',
      gradeTitle: 'Correção com IA',
      gradeText:
        'Os alunos respondem por um link privado. A IA sugere uma nota e explica o motivo, e você mantém ou muda com um clique.',
      gradeRule: 'Só as notas que você confirma vão para o diário de notas e os boletins.',
      gradeQuestionLabel: 'Pergunta 4 · Resposta curta',
      gradeQuestion: 'Por que precisamos de um denominador comum antes de somar 1/3 e 1/4?',
      gradeAnswerLabel: 'Resposta do aluno',
      gradeAnswer:
        'Porque as partes têm tamanhos diferentes, então não dá para somar direto. Mudamos as duas para doze avos para que combinem: 4/12 + 3/12 = 7/12.',
      gradeSuggestion: 'Sugestão da IA',
      gradeReason1: 'Explica por que as partes precisam combinar',
      gradeReason2: 'Denominador comum e soma corretos',
      gradeReason3: 'Poderia citar o termo “frações equivalentes”',
      gradeKeep: 'Manter {score}',
      gradeChange: 'Mudar para {score}',
      gradeKept: 'Confirmada por você · já está no diário de notas',
      gradeChanged: 'Mudada para {score} por você · já está no diário de notas',
      gameTitle: 'Jogos ao vivo',
      gameText:
        'Comece um jogo, mostre o PIN, e a turma entra de qualquer celular, tablet ou computador. A pontuação atualiza ao vivo.',
      gameRule: 'Os alunos entram com um PIN e o nome. Sem contas.',
      gameJoin: 'Entre em teacherhubpro.com/play',
      gameTeam1: 'Time Coruja',
      gameTeam2: 'Time Raposa',
      gameTeam3: 'Time Abelha',
      gameQuestion: 'Qual é maior?',
      gameEqual: 'São iguais',
      gameUnsure: 'Não dá para saber',
      familyTitle: 'Portal das famílias',
      familyText:
        'Cada família recebe um link privado, só de leitura, com as notas confirmadas e a frequência.',
      familyRule: 'As notas que você não confirmou ficam ocultas.',
      familyPortal: 'Portal das famílias · link privado',
      familyQuiz: 'Quiz de frações',
      familyReading: 'Registro de leitura, semana 3',
      familyScience: 'Projeto de ciências',
      familyTest: 'Prova da unidade',
      familyHidden: 'Aparece depois que o professor confirma',
      familyAttendance: 'Frequência neste período',
      prepRow1: 'Plano de aula, de segunda a sexta',
      prepRow2: 'Slides e folhas de exercícios',
      prepRow3: 'E-mail às famílias',
      ready: 'Pronto',
      waiting: 'Esperando por você',
      languagesEyebrow: 'Sete idiomas, totalmente traduzidos',
      languagesWrites: 'A IA escreve no idioma que você escolher:',
      languagesPick: 'Escolha um idioma',
      pauseMotion: 'Pausar animações',
      playMotion: 'Retomar animações',
      hello: 'Olá, turma!',
      sampleTitle: 'Folha de exercícios de frações',
      toolsEyebrow: 'Funciona com o que você já usa',
      toolsTitle: 'Combina com o seu dia na escola',
      toolsIntro: 'Envie o trabalho para as ferramentas que seus alunos já abrem.',
      toolsReady: 'Prontas para usar',
      pathStep1: 'A IA prepara',
      pathText1: 'Notas, planos e e-mails às famílias começam como rascunhos.',
      pathStep2: 'Você revisa',
      pathText2: 'Mantenha, mude ou descarte.',
      pathStep3: 'Você aprova',
      pathText3: 'Cada aprovação fica registrada com quem e quando.',
      pathStep4: 'As famílias veem',
      pathText4: 'Só as notas confirmadas chegam aos boletins e aos portais.',
      save: 'Economize {percent}%',
      stickyText: 'Teste todas as ferramentas grátis por {days} dias',
    },
    video: {
      title: 'Conheça o TeacherHubPro em dois minutos',
      note: 'Narrado em português, com legendas: escolha CC no player.',
      scriptTitle: 'Ler o roteiro do vídeo',
    },
    feature: {
      lesson_planner: {
        title: 'Planejador de aulas',
        text: 'Planos semanais que seguem os padrões que você escolher, rascunhados pela IA e editados por você.',
      },
      courses: {
        title: 'Cursos',
        text: 'Cursos completos com unidades, lições, imagens e perguntas de prática, rascunhados pela IA e conferidos por você.',
      },
      ai_assistant: {
        title: 'Assistente de IA',
        text: 'Folhas de atividades, quizzes, resumos e atividades no seu idioma.',
      },
      presentations: {
        title: 'Apresentações',
        text: 'Slides rascunhados pela IA, apresentados em tela cheia, impressos ou enviados ao Google Classroom.',
      },
      gradebook: {
        title: 'Diário de notas e boletins',
        text: 'Categorias com pesos, tarefas e boletins em PDF com o logotipo da sua escola.',
      },
      attendance: {
        title: 'Frequência',
        text: 'Chamada diária com atrasos, faltas justificadas e relatórios.',
      },
      assignments: {
        title: 'Provas on-line e correção com IA',
        text: 'Crie questões ou importe uma prova em PDF; os alunos respondem por um link; você confirma as notas sugeridas pela IA.',
      },
      games: {
        title: 'Jogos e jogos ao vivo',
        text: 'Jogos educativos em vários modos e jogos ao vivo em sala, em que os alunos entram com um PIN.',
      },
      learning: {
        title: 'Trilhas de aprendizagem',
        text: 'Lições rascunhadas pela IA, com verificações, atribuídas aos alunos por links privados.',
      },
      interventions: {
        title: 'Apoio e intervenções',
        text: 'Veja quem precisa de ajuda, aprove um plano de apoio e confira se funcionou.',
      },
      families: {
        title: 'Portal da família',
        text: 'Cada família recebe um link privado, somente leitura, com as notas confirmadas e a frequência.',
      },
      command_center: {
        title: 'Central de Comando',
        text: 'As turmas de hoje, o que falta corrigir, alunos que podem precisar de ajuda e sugestões.',
      },
      prep_agent: {
        title: 'Agente de Preparação',
        text: 'Uma frase vira uma semana: plano, slides, folhas de atividades, um quiz de sexta-feira e um e-mail aos pais para revisar.',
      },
      schools: {
        title: 'Para escolas',
        text: 'Administradores da escola gerenciam usuários e funções; importam professores e alunos em massa.',
      },
    },
    featuresPage: {
      howTitle: 'Como funciona',
      pointsTitle: 'O que você recebe',
      relatedTitle: 'Recursos relacionados',
      tourLink: 'Veja cada passo no tour do produto',
      faqTitle: 'Perguntas frequentes',
      metaTitle: 'Recursos: planos, notas e IA | TeacherHubPro',
      metaDescription:
        'Planejamento de aulas, ferramentas de IA, notas, intervenções, frequência e famílias, em um sistema operacional inteligente da educação.',
      title: 'Recursos',
      intro: 'Tudo funciona em conjunto, do primeiro plano de aula à família em casa.',
      learnMore: 'Saiba mais sobre {feature}',
      allFeatures: 'Todos os recursos',
    },
    included: {
      title: 'Tudo incluído',
      intro: 'Todos os recursos que o TeacherHubPro tem hoje, numa só lista.',
      prepAgent:
        'Agente de preparação: uma frase vira uma semana de planos de aula, slides, fichas, um quiz de sexta-feira e um e-mail para as famílias, prontos para você revisar',
      planner:
        'Planejador de aulas com IA e padrões Common Core, de Porto Rico e do Texas, as listas disponíveis de Washington, Nova Jersey e Montana, ou a da sua escola, em layout simples ou clássico',
      courses:
        'Cursos: cursos completos com unidades e lições que seguem seus padrões, com leituras, imagens e perguntas de prática rascunhadas pela IA, compartilhados por links privados',
      assistant:
        'Assistente de IA para fichas, quizzes, resumos e atividades, com apoio a alunos de inglês (ESL)',
      presentations:
        'Apresentações com IA para mostrar em tela cheia, imprimir, baixar em PowerPoint ou enviar ao Google Classroom',
      tests:
        'Provas online que os alunos respondem por um link privado; escreva as perguntas ou importe uma prova em PDF',
      aiGrading: 'Correção com IA de respostas abertas, como sugestões que o professor confirma',
      gradebook: 'Diário de notas ponderado e boletins em PDF com o logotipo da sua escola',
      attendance: 'Chamada diária com atrasos, faltas justificadas e relatórios',
      games: 'Jogos educativos em vários modos e jogos ao vivo em que os alunos entram com um PIN',
      learning:
        'Trilhas de aprendizagem: lições redigidas pela IA com verificações, atribuídas por links privados',
      families:
        'Portal da família: um link privado, somente leitura, com notas confirmadas e frequência, além de resumos semanais por e-mail',
      interventions:
        'Apoio e intervenções: grupos pelo nível em cada padrão, planos de apoio rascunhados pela IA que você aprova e verificações de acompanhamento com notas antes e depois',
      commandCenter:
        'Central de comando: as aulas de hoje, o que corrigir e os alunos que podem precisar de ajuda',
      subPacket: 'Pacotes para professores substitutos',
      listen: 'Ouvir: planos e materiais lidos em voz alta',
      google:
        'Integração com o Google: login com Google, Google Classroom (importar turmas, publicar tarefas, documentos Word e apresentações), quizzes no Google Forms e arquivos no seu próprio Google Drive',
      canva:
        'Canva: abra apresentações e fichas de atividades na sua própria conta do Canva como designs editáveis',
      microsoft:
        'Microsoft OneDrive: salve apresentações em PowerPoint e fichas de atividades em Word no seu próprio OneDrive',
      teams:
        'Microsoft Teams, para escolas que usam o Teams nas aulas: sob pedido, importe listas de turma de uma turma do Teams e compartilhe tarefas com ela. O administrador de TI da sua escola aprova a conexão uma única vez.',
      languages:
        'Sete idiomas: inglês, espanhol, francês, português, alemão, italiano e chinês; a IA escreve no idioma que você escolher',
      privacy:
        'Sem contas para alunos ou famílias: links privados guardados só como hash, que você pode revogar e que expiram; feito para FERPA e COPPA',
      aiDrafts:
        'A IA sugere, o professor decide: notas, análises e e-mails às famílias ficam como rascunho até você aprovar',
      schools:
        'Para escolas e redes de ensino: páginas de administração, funções e importação em massa de professores e alunos',
      audiences: 'Para professores, escolas, tutores e famílias que educam em casa',
    },
    features: {
      'prep-agent': {
        faq1Q: 'Quanto tempo leva?',
        faq1A:
          'O agente trabalha em segundo plano e mostra o progresso passo a passo: o plano, depois os slides e as folhas de atividades, o quiz e o e-mail. A página se atualiza sozinha, então você pode continuar trabalhando.',
        faq2Q: 'Os rascunhos podem ter erros?',
        faq2A:
          'Sim. Rascunhos da IA podem conter erros, e é por isso que você lê cada um antes de publicar. Os códigos dos padrões vêm das listas oficiais, e cada folha de atividades pode ser respaldada por fontes confiáveis em um clique.',
        faq3Q: 'O que acontece depois que eu publico?',
        faq3A:
          'Cada rascunho que você manteve fica salvo na sua conta, e você pode editá-lo no editor de sempre, como qualquer coisa que você mesmo criou.',
        faq4Q: 'E se o agente parar antes de terminar?',
        faq4A:
          'Clique em Retomar para continuar de onde ele parou, ou em Tentar novamente para recomeçar o lote.',
        metaDescription:
          'Escreva uma frase sobre a próxima semana. O Agente de Preparação rascunha plano, slides, folhas de atividades, quiz e e-mail às famílias para você revisar.',
        metaTitle: 'Agente de Preparação: uma semana de aulas em uma frase',
        title: 'Agente de Preparação',
        description:
          'Uma frase vira uma semana: plano, slides, folhas de atividades, um quiz de sexta-feira e um e-mail aos pais para revisar.',
        intro:
          'Escreva uma frase sobre a próxima semana. O Agente de Preparação rascunha a semana inteira enquanto você faz outra coisa, e nada sai sem a sua aprovação.',
        p1Title: 'Uma frase, uma semana inteira',
        p1Text:
          'Escolha a turma, a semana e quantas aulas. Diga o que a semana vai abordar, como “Unidade 3 de História: a Guerra Civil”, e escolha a disciplina, a série e o idioma dos rascunhos.',
        p2Title: 'Tudo de que a semana precisa',
        p2Text:
          'Um plano semanal, slides e uma folha de atividades para cada aula, um quiz de sexta-feira lançado na categoria do diário de notas que você escolher e um e-mail para as famílias. Deixe de fora o que não precisar.',
        p3Title: 'Você aprova antes de qualquer coisa sair',
        p3Text:
          'Marque o que manter, leia cada rascunho e edite o e-mail às famílias. Nada é publicado nem enviado até você aprovar.',
        p4Title: 'Famílias no próprio idioma',
        p4Text:
          'A IA pode traduzir o e-mail para o idioma de cada família. Você confere cada tradução antes do envio; famílias sem tradução recebem o e-mail como você o escreveu.',
      },
      games: {
        faq1Q: 'Os alunos precisam de conta?',
        faq1A:
          'Não. Num jogo ao vivo, eles entram com um PIN e escolhem o próprio nome na lista da sua turma. Para praticar no próprio ritmo, jogam pelo link privado de aluno.',
        faq2Q: 'Os jogos podem valer nota?',
        faq2A:
          'Sim, se você quiser. As rodadas que os alunos jogam pelo link podem contar como a melhor pontuação, a primeira ou a média, e essas notas aguardam a sua confirmação. Jogos ao vivo são para praticar e nunca viram nota.',
        faq3Q: 'Os alunos podem jogar no celular?',
        faq3A:
          'Sim. Os jogos funcionam no navegador de celulares, tablets e computadores, sem instalar nada.',
        faq4Q: 'Em que idiomas os jogos podem estar?',
        faq4A:
          'A IA rascunha o conteúdo dos jogos no idioma que você escolher: inglês, espanhol, francês, português, alemão, italiano ou chinês.',
        metaDescription:
          'Onze modos de jogo com uma explicação para cada resposta, acompanhamento de padrões e jogos ao vivo em que os alunos entram com um PIN.',
        metaTitle: 'Jogos educativos e jogos ao vivo em sala de aula',
        title: 'Jogos e jogos ao vivo',
        description:
          'Jogos educativos em vários modos e jogos ao vivo em sala, em que os alunos entram com um PIN.',
        intro:
          'Transforme qualquer tema em um jogo em minutos e jogue com a turma toda na tela grande, ou deixe os alunos praticarem sozinhos.',
        p1Title: 'Onze modos de jogo',
        p1Text:
          'Quiz, contra o relógio, verdadeiro ou falso, preencher as lacunas, cartões de memorização, associação, jogo da memória, caça-palavras, palavras cruzadas, sequência e separar em grupos. Escreva as perguntas você mesmo ou peça que a IA as rascunhe.',
        p2Title: 'Um “porquê” para cada resposta',
        p2Text:
          'Depois de uma rodada, os alunos veem o que erraram, com a resposta certa e uma breve explicação. A IA pode rascunhar as explicações para você ler e editar.',
        p3Title: 'Jogos ao vivo na tela grande',
        p3Text:
          'Os alunos entram com um PIN de 6 dígitos e tocam no próprio nome na sua lista de alunos. Respondem no próprio dispositivo, com pontos por rapidez e por sequências de acertos, e a tela grande mostra como a turma respondeu.',
        p4Title: 'Cobertura dos padrões',
        p4Text:
          'Marque as perguntas com padrões e veja o desempenho da turma em cada um, com um clique para retomar o que precisa de reforço.',
      },
      'learning-paths': {
        faq1Q: 'As notas das verificações vão para o diário de notas?',
        faq1A:
          'Não. As trilhas de aprendizagem são só para praticar, então as notas das verificações nunca vão para o diário de notas.',
        faq2Q: 'Posso imprimir uma trilha?',
        faq2A: 'Sim. Imprima qualquer trilha, com o gabarito, se quiser.',
        faq3Q: 'O que é enviado à IA?',
        faq3A:
          'Só o que a tarefa precisa. Instruções e trabalhos dos alunos nunca são gravados em registros, e a análise do aluno é rascunhada só a partir de números.',
        faq4Q: 'O que acontece com uma trilha antiga?',
        faq4A:
          'Quando você atribui uma nova trilha em uma disciplina, a trilha anterior do aluno nessa disciplina é arquivada, então ele sempre vê a atual.',
        metaDescription:
          'Lições curtas rascunhadas pela IA, com verificações, no nível de cada aluno, revisadas pelo professor e atribuídas por um link privado.',
        metaTitle: 'Trilhas de aprendizagem personalizadas para cada aluno',
        title: 'Trilhas de aprendizagem',
        description:
          'Lições rascunhadas pela IA, com verificações, atribuídas aos alunos por links privados.',
        intro:
          'Dê a cada aluno uma curta série de lições no nível dele e veja quem pode precisar de ajuda antes que isso apareça nas notas.',
        p1Title: 'Rascunhadas para cada aluno',
        p1Text:
          'Escolha um aluno ou a turma toda, a disciplina, a série e o número de lições. A IA rascunha uma trilha por aluno, no nível dele; deixe o tema em branco para continuar de onde cada aluno está.',
        p2Title: 'Você revisa antes de os alunos verem',
        p2Text:
          'Edite o texto de leitura, o objetivo e cada pergunta de verificação e depois atribua a trilha. Ela só aparece no link privado do aluno depois que você a atribui.',
        p3Title: 'Acompanha o aprendizado',
        p3Text:
          'Os alunos leem cada lição, respondem a uma verificação rápida e veem a nota. A próxima trilha se adapta aos resultados, em cinco níveis em cada disciplina.',
        p4Title: 'Análises dos alunos',
        p4Text:
          'A página de cada aluno reúne notas, frequência e anotações, e um resumo da IA sugere próximos passos para você considerar.',
      },
      'command-center': {
        faq1Q: 'Preciso configurar?',
        faq1A:
          'Não. Ela se preenche com suas turmas, horários, frequência, tarefas e planos de aula à medida que você usa o TeacherHubPro.',
        faq2Q: 'Quem vê a lista de alunos que podem precisar de ajuda?',
        faq2A: 'Ela aparece só no app do professor. Alunos e famílias nunca a veem.',
        faq3Q: 'O que é o Aluno 360?',
        faq3A:
          'Uma página por aluno com a média, a frequência, os trabalhos pendentes, uma linha do tempo e suas anotações privadas.',
        faq4Q: 'Funciona no celular?',
        faq4A: 'Sim. O TeacherHubPro funciona no navegador de celulares, tablets e computadores.',
        metaDescription:
          'As turmas de hoje, a frequência, o que corrigir, os alunos que podem precisar de ajuda e as aulas da semana em um só painel do professor.',
        metaTitle: 'Central de Comando: seu dia de aulas em uma só tela',
        title: 'Central de Comando',
        description:
          'As turmas de hoje, o que falta corrigir, alunos que podem precisar de ajuda e sugestões.',
        intro:
          'As turmas de hoje, a chamada, o que corrigir, os alunos que podem precisar de ajuda e suas próximas aulas, juntos em uma só tela.',
        p1Title: 'As turmas de hoje',
        p1Text:
          'Cada turma que tem aula hoje, com o período, o número de alunos e se a chamada já foi feita, além de um botão para fazê-la.',
        p2Title: 'O que corrigir',
        p2Text:
          'Trabalhos entregues à sua espera, tarefas sem nota e o que está atrasado, cada um a um clique.',
        p3Title: 'Alunos que podem precisar de ajuda',
        p3Text:
          'Uma lista montada a partir de notas baixas e reprovações, trabalhos não entregues, faltas e atrasos, para você agir cedo. É um sinal para você, nunca um rótulo que alunos ou famílias veem.',
        p4Title: 'Sugestões e o que vem a seguir',
        p4Text:
          'Sugestões marcadas como urgentes, em breve ou quando puder, suas aulas dos próximos 7 dias e um lembrete quando uma preparação semanal está pronta para revisão.',
      },
      'online-tests': {
        faq1Q: 'Os alunos veem a nota sugerida pela IA?',
        faq1A:
          'Não. Uma sugestão continua como rascunho até você confirmar ou mudar. Só as notas confirmadas chegam ao diário de notas, aos boletins e às famílias.',
        faq2Q: 'O PDF que eu envio fica guardado?',
        faq2A: 'Não. O PDF é apagado assim que as questões são lidas.',
        faq3Q: 'E se um aluno compartilhar o link?',
        faq3A:
          'Desative o link ou substitua-o por um novo. O link antigo para de funcionar na hora.',
        faq4Q: 'O trabalho dos alunos é enviado à IA?',
        faq4A:
          'Só o que a correção precisa. Os nomes dos alunos não são enviados quando não são necessários, e as instruções e os trabalhos dos alunos não são gravados em registros.',
        metaDescription:
          'Transforme uma prova em PDF em uma tarefa on-line, compartilhe por links privados dos alunos e confirme as notas sugeridas pela IA.',
        metaTitle: 'Provas on-line com sugestões de correção por IA',
        title: 'Provas on-line e correção com IA',
        description:
          'Crie questões ou importe uma prova em PDF; os alunos respondem por um link; você confirma as notas sugeridas pela IA.',
        intro:
          'Transforme a prova que você já tem em uma tarefa on-line e dedique seu tempo de correção às respostas que precisam de você.',
        p1Title: 'De PDF para prova on-line',
        p1Text:
          'Envie uma folha de atividades ou uma prova em PDF. A IA passa as questões para um editor, onde você confere cada uma antes de salvar. Ou escreva as questões você mesmo.',
        p2Title: 'Links privados para os alunos',
        p2Text:
          'Cada aluno recebe um link privado, sem contas nem senhas. Cada resposta fica ligada ao aluno certo da sua lista, e você pode substituir ou desativar um link a qualquer momento.',
        p3Title: 'Qualquer dispositivo, com leitura em voz alta',
        p3Text:
          'Os alunos respondem no celular, tablet ou computador e entregam. As questões podem ser lidas em voz alta para alunos que aprendem melhor ouvindo.',
        p4Title: 'A IA sugere, você decide',
        p4Text:
          'As questões de múltipla escolha se corrigem sozinhas. Nas respostas escritas, a IA sugere uma nota e um comentário, e nada conta até você confirmar ou mudar.',
      },
      interventions: {
        faq1Q: 'Como ele sabe quem precisa de ajuda?',
        faq1A:
          'Com regras fixas, não com IA. Adicione padrões às suas perguntas e confirme as notas. As tarefas mais recentes de um padrão decidem cada nível: 80% ou mais é dominado, de 70 a 79% precisa de prática e abaixo de 70% precisa ser reensinado.',
        faq2Q: 'A IA vê os nomes dos meus alunos?',
        faq2A:
          'Não. Para rascunhar um plano de apoio, ela vê o padrão, o tamanho do grupo, a faixa de notas, as perguntas mais erradas e as áreas em que alguém tem apoios, nunca os nomes.',
        faq3Q: 'E se não houver informação suficiente sobre um aluno?',
        faq3A:
          'O aluno aparece como ainda sem evidências suficientes até você confirmar mais notas nesse padrão. O TeacherHubPro nunca adivinha um nível.',
        faq4Q: 'O TeacherHubPro diagnostica alunos?',
        faq4A:
          'Não. Você escolhe o que ajuda um aluno e anota o que observa. Ele nunca dá um diagnóstico nem um rótulo, e toda decisão é sua.',
        metaDescription:
          'Veja quem precisa de ajuda em cada padrão, aprove um plano de apoio rascunhado pela IA e compare as notas antes e depois para conferir se funcionou.',
        metaTitle: 'Intervenções e planos de apoio para alunos',
        title: 'Apoio e intervenções',
        description:
          'Grupos por nível, planos de apoio que você aprova e uma verificação que mostra se funcionaram.',
        intro:
          'Veja quais alunos precisam de ajuda, aja com um plano que você aprova e confira se funcionou.',
        p1Title: 'Veja quem precisa de quê',
        p1Text:
          'As notas confirmadas agrupam a turma em cada padrão: apoio direcionado, reforço ou enriquecimento, com as evidências de cada nível.',
        p2Title: 'Um plano pronto para usar',
        p2Text:
          'A IA rascunha uma meta, uma estratégia e atividades com tempo para o grupo. Você edita e aprova, e depois cria a folha de exercícios, o quiz ou o jogo.',
        p3Title: 'Apoios, não rótulos',
        p3Text:
          'Ative as ferramentas de que um aluno precisa, como letras fáceis de ler, uma pergunta por vez e leitura em voz alta, ou dê uma versão adaptada de uma tarefa ou jogo.',
        p4Title: 'Confira se funcionou',
        p4Text:
          'Escolha uma verificação de acompanhamento para comparar a nota de cada aluno antes e depois do plano e registre o resultado.',
      },
      'family-portal': {
        faq1Q: 'As famílias precisam de conta?',
        faq1A:
          'Não. Cada família recebe um link privado, e você pode substituí-lo ou desativá-lo a qualquer momento.',
        faq2Q: 'Em que idiomas o portal está disponível?',
        faq2A:
          'Inglês, espanhol, francês, português, alemão, italiano e chinês. Os avisos e os resumos semanais também podem ser enviados por e-mail a cada família no seu idioma.',
        faq3Q: 'As famílias podem ver as notas sugeridas pela IA?',
        faq3A: 'Não. As famílias veem só as notas que você confirmou.',
        faq4Q: 'Posso imprimir quem pode buscar uma criança?',
        faq4A:
          'Sim. Registre os pais e os contatos de emergência de cada criança e imprima a lista de retirada. As famílias conferem a sua no portal, com os números de telefone parcialmente ocultos.',
        metaDescription:
          'As famílias veem notas confirmadas, frequência, notícias da escola, formulários e mensagens por um link privado, sem precisar de conta.',
        metaTitle: 'Portal dos pais: notas, frequência e notícias da escola',
        title: 'Portal da família',
        description:
          'Cada família recebe um link privado, somente leitura, com as notas confirmadas e a frequência.',
        intro:
          'Faça das famílias parte da aprendizagem: notas confirmadas, notícias da escola, mensagens e ideias para tentar em casa, no idioma delas e sem contas.',
        p1Title: 'Notas e frequência',
        p1Text:
          'Cada família vê as notas confirmadas e a frequência do filho. As notas sugeridas pela IA nunca aparecem antes de você confirmá-las.',
        p2Title: 'Notícias da escola em um só lugar',
        p2Text:
          'Avisos, o calendário escolar dos próximos 90 dias, o cardápio da merenda com observações sobre alergias, e formulários e autorizações, tudo no portal.',
        p3Title: 'Assinaturas e consentimento',
        p3Text:
          'As famílias assinam formulários, autorizações e boletins pelo celular, digitando o próprio nome. Você vê quem respondeu, lembra os demais e baixa o registro.',
        p4Title: 'Mensagens com o professor',
        p4Text:
          'As famílias escrevem ao professor do filho pelo portal, e o professor responde no app. Os e-mails só avisam que há uma mensagem esperando, nunca o que ela diz.',
      },
      courses: {
        faq1Q: 'Posso usar meus próprios padrões?',
        faq1A:
          'Sim. Escolha a lista de padrões do curso, inclusive a da sua escola. A IA usa só códigos reais dessa lista.',
        faq2Q: 'As perguntas de prática valem nota?',
        faq2A:
          'Não. São só prática, e os alunos veem as respostas certas depois de terminar a lição.',
        faq3Q: 'Quantas imagens a IA pode criar?',
        faq3A:
          'Até 30 ilustrações por professor a cada mês. Diagramas e suas próprias imagens não têm limite mensal.',
        faq4Q: 'Posso usar o curso de novo no próximo ano?',
        faq4A: 'Sim. Copie o curso para outra turma ou outro ano e mude o que quiser.',
        metaDescription:
          'Crie um curso completo a partir de um título: a IA prepara unidades, lições, imagens e perguntas de prática com seus padrões, e você confere tudo.',
        metaTitle: 'Criador de cursos com IA para professores',
        title: 'Cursos',
        description:
          'Cursos completos com imagens e perguntas de prática, compartilhados por link privado.',
        intro:
          'Crie um curso completo a partir de um só título. A IA sugere as unidades e lições, e você decide o que os alunos veem.',
        p1Title: 'Um curso completo a partir de um título',
        p1Text:
          'Escreva um título e escolha a disciplina e a série. A IA sugere as unidades e lições com padrões da sua lista, ou você escreve as suas.',
        p2Title: 'Lições com imagens e prática',
        p2Text:
          'A IA escreve a leitura, uma ilustração e perguntas de prática. Você também pode desenhar um diagrama, enviar sua imagem e adicionar suas apresentações, tarefas e jogos.',
        p3Title: 'Você confere primeiro',
        p3Text:
          'Uma lição escrita pela IA fica oculta até você dizer que está pronta. Adicione fontes confiáveis com um clique, ou as suas.',
        p4Title: 'Veja quem terminou',
        p4Text:
          'Os alunos abrem o curso por um link privado e avançam lição por lição. Você vê quem terminou cada uma e quem pode precisar de ajuda.',
      },
      'lesson-planning': {
        faq1Q: 'Quais padrões posso usar?',
        faq1A:
          'Common Core, Porto Rico e Texas. Também inglês, matemática e estudos sociais de Washington; inglês e matemática de Nova Jersey; e estudos sociais e computação de Montana. Em qualquer outro estado, use o Common Core ou adicione a lista da sua escola. Os códigos vêm das listas oficiais, e a IA nunca inventa um.',
        faq2Q: 'Posso imprimir meus planos?',
        faq2A:
          'Sim. Escolha um formato de plano simples ou clássico e depois imprima ou salve como PDF. Você também pode salvar seus próprios modelos e duplicar uma semana.',
        faq3Q: 'E se eu não gostar do rascunho da IA?',
        faq3A:
          'Mude qualquer parte, peça um novo rascunho ou escreva o plano você mesmo. Nada é salvo até você salvar.',
        faq4Q: 'Ele pode planejar uma semana inteira para mim?',
        faq4A:
          'Sim. O Agente de Preparação transforma uma frase sobre a próxima semana em planos, slides, folhas de atividades, um quiz de sexta-feira e um e-mail para as famílias, tudo como rascunho para você revisar.',
        metaDescription:
          'Planos de aula semanais com padrões Common Core, de Porto Rico, Texas, Washington, Nova Jersey ou Montana, rascunhados pela IA e editados por você.',
        metaTitle: 'Planejamento de aulas com IA e padrões',
        title: 'Planejamento de aulas',
        description:
          'Planos de aula semanais com padrões Common Core, de Porto Rico, Texas, Washington, Nova Jersey ou Montana, rascunhados pela IA e editados por você.',
        intro:
          'Planeje uma semana em minutos, siga seus padrões e veja o ano inteiro em um mapa: planejado, ensinado, avaliado e aprendido.',
        p1Title: 'Planos semanais e de Inglês Conversacional',
        p1Text:
          'Objetivos, habilidades, padrões e atividades dia a dia, no formato que os professores já usam.',
        p2Title: 'A IA faz o rascunho, você decide',
        p2Text:
          'Peça um rascunho para sua disciplina, série e tema; nada é salvo até você editar e salvar.',
        p3Title: 'Códigos de padrões reais',
        p3Text:
          'Os códigos vêm da lista oficial que você escolher ou da lista da sua escola. São verificados, nunca inventados.',
        p4Title: 'Modelos, pastas e impressão',
        p4Text:
          'Salve modelos, organize planos em pastas, duplique uma semana, veja um calendário e imprima ou salve em PDF.',
      },
      gradebook: {
        faq1Q: 'Posso usar as categorias de notas da minha escola?',
        faq1A:
          'Sim. Defina suas próprias categorias e pesos para cada turma, ou comece pelas categorias padrão. As médias seguem esses pesos.',
        faq2Q: 'O que as famílias veem?',
        faq2A:
          'Só as notas que você confirmou. As notas sugeridas pela IA ficam como rascunho até você aprovar, então nunca chegam aos boletins nem aos links das famílias.',
        faq3Q: 'O que vai em um boletim?',
        faq3A:
          'As notas de cada aluno no semestre, com o logotipo da sua escola e seus comentários, em um PDF para imprimir ou compartilhar.',
        faq4Q: 'Funciona com provas online?',
        faq4A:
          'Sim. As questões fechadas são corrigidas automaticamente, a IA sugere notas para as respostas abertas e as notas que você confirma vão para o diário de notas.',
        metaDescription:
          'Um diário de notas com categorias com pesos e tarefas, que transforma as notas confirmadas pelo professor em boletins em PDF para cada aluno.',
        metaTitle: 'Diário de notas e boletins para professores',
        title: 'Diário de notas e boletins',
        description: 'Categorias com pesos, tarefas, notas e boletins em PDF.',
        intro:
          'Notas que somam do jeito que sua escola conta e mostram como cada aluno avança em cada padrão que você avalia.',
        p1Title: 'Categorias com pesos',
        p1Text: 'Defina categorias e pesos por turma, ou comece pelas categorias padrão.',
        p2Title: 'Pontos reais, médias reais',
        p2Text:
          'Cada tarefa mantém sua própria pontuação máxima, e as médias usam os pesos das categorias.',
        p3Title: 'Boletins',
        p3Text:
          'Boletins em PDF por semestre, com o logotipo da sua escola e comentários do professor.',
        p4Title: 'Só notas confirmadas',
        p4Text:
          'As notas sugeridas pela IA continuam como rascunhos; boletins e famílias veem apenas as notas que você confirmou.',
      },
      attendance: {
        faq1Q: 'Quanto tempo leva fazer a chamada?',
        faq1A:
          'Alguns segundos. Todos começam como presentes, então você marca só quem faltou, chegou atrasado ou tem falta justificada, com os minutos de atraso e uma observação quando precisar.',
        faq2Q: 'Posso corrigir um erro depois de enviar?',
        faq2A:
          'Sim. Um dia enviado fica bloqueado para não ser alterado por engano. Reabra, corrija e envie de novo.',
        faq3Q: 'Um atraso conta como falta?',
        faq3A:
          'Não. Um atraso conta como presença na taxa de frequência, e o relatório de cada aluno mostra atrasos e faltas separadamente.',
        faq4Q: 'As famílias podem ver a frequência?',
        faq4A:
          'Sim. O link privado do portal da família mostra a frequência do filho junto com as notas que você confirmou.',
        metaDescription:
          'Chamada diária com presente, ausente, atrasado e falta justificada, e relatórios.',
        metaTitle: 'Controle de frequência diária para professores',
        title: 'Frequência',
        description:
          'Chamada diária com presente, ausente, atrasado e falta justificada, e relatórios.',
        intro: 'Faça a chamada em segundos e veja padrões ao longo do tempo.',
        p1Title: 'Folha diária rápida',
        p1Text:
          'Todos começam como presentes; marque os demais, com minutos de atraso e observações.',
        p2Title: 'Enviar e reabrir',
        p2Text: 'Um dia enviado fica bloqueado até você reabri-lo.',
        p3Title: 'Relatórios',
        p3Text: 'Os totais e a taxa de frequência de cada aluno nos dias que você escolher.',
        p4Title: 'Alimenta a Central de Comando',
        p4Text: 'Faltas e atrasos contam para a lista de alunos em risco no seu painel.',
      },
      'ai-tools': {
        faq1Q: 'O que a IA pode criar?',
        faq1A:
          'Folhas de atividades, quizzes, resumos de temas, atividades, planos de aula, slides, conteúdo de jogos e lições de trilhas de aprendizagem, no idioma que você escolher.',
        faq2Q: 'A IA dá nota aos meus alunos?',
        faq2A:
          'Não. Ela sugere uma nota e um comentário para as respostas abertas. Você confirma ou muda cada uma, e só as notas confirmadas contam.',
        faq3Q: 'Informações dos alunos são enviadas à IA?',
        faq3A:
          'Só o que a tarefa precisa. Os nomes dos alunos não são enviados quando não são necessários, e as instruções e os trabalhos dos alunos não são gravados em registros.',
        faq4Q: 'Ele pode transformar minha prova em papel em uma prova online?',
        faq4A:
          'Sim. Envie a prova em PDF. A IA a divide em questões que você revisa antes de os alunos verem, e o PDF é apagado depois de lido.',
        metaDescription:
          'Folhas de atividades, quizzes, resumos, atividades, slides, jogos e sugestões de correção.',
        metaTitle: 'Ferramentas de IA para atividades, quizzes e slides',
        title: 'Ferramentas de IA',
        description:
          'Folhas de atividades, quizzes, resumos, atividades, slides, jogos e sugestões de correção.',
        intro:
          'Uma IA que parte do seu tema, da sua série e dos seus padrões, e deixa todas as decisões com você.',
        p1Title: 'Assistente de IA',
        p1Text:
          'Folhas de atividades, quizzes, resumos de temas, atividades e planos de aula no idioma que você escolher. Respalde qualquer ficha com fontes confiáveis em um clique.',
        p2Title: 'De PDF para prova on-line',
        p2Text:
          'Envie uma prova em PDF; a IA a divide em questões que você revisa antes que os alunos as vejam.',
        p3Title: 'Sugestões de correção',
        p3Text:
          'A IA sugere notas e comentários para respostas abertas; você confirma ou altera cada uma.',
        p4Title: 'Ouvir',
        p4Text: 'Peça que o texto seja lido em voz alta para alunos que aprendem melhor ouvindo.',
      },
      presentations: {
        faq1Q: 'Posso editar os slides que a IA cria?',
        faq1A:
          'Sim. Mude qualquer texto, escolha layouts de título, conteúdo, duas colunas ou citação, e adicione temas, emojis e transições.',
        faq2Q: 'Posso usá-los no Google Slides, Canva ou PowerPoint?',
        faq2A:
          'Envie uma apresentação para uma turma do Google Classroom como Google Slides, abra no seu próprio Canva como design editável ou salve no OneDrive como PowerPoint.',
        faq3Q: 'Posso apresentar pelo TeacherHubPro?',
        faq3A:
          'Sim. Apresente em tela cheia no navegador, apresente ao vivo enquanto os alunos respondem no próprio dispositivo ou imprima um slide por página.',
        faq4Q: 'Em que idiomas os slides podem estar?',
        faq4A:
          'A IA escreve os slides no idioma que você escolher: inglês, espanhol, francês, português, alemão, italiano ou chinês.',
        metaDescription:
          'Slides rascunhados pela IA, editados, apresentados, impressos ou enviados ao Google Classroom.',
        metaTitle: 'Apresentações e slides com IA para professores',
        title: 'Apresentações',
        description:
          'Slides rascunhados pela IA, editados, apresentados, impressos ou enviados ao Google Classroom.',
        intro: 'Monte os slides da aula de amanhã em poucos minutos.',
        p1Title: 'Rascunhados pela IA ou em branco',
        p1Text:
          'Informe um tema, uma disciplina e uma série, ou comece com uma apresentação vazia.',
        p2Title: 'Layouts e temas',
        p2Text: 'Layouts de título, conteúdo, duas colunas e citação, emojis, temas e transições.',
        p3Title: 'Apresente ao vivo, os alunos respondem',
        p3Text:
          'Apresente em tela cheia enquanto os alunos entram com um PIN e respondem a enquetes, nuvens de palavras, verificações rápidas e desenhos no próprio dispositivo. Depois, a IA pode rascunhar um resumo do que a turma não entendeu.',
        p4Title: 'Google Slides no Classroom',
        p4Text:
          'Envie uma apresentação para uma turma do Google Classroom como uma apresentação do Google Slides que os alunos podem ver.',
      },
      workflow: {
        faq1Q: 'Como adiciono meus alunos?',
        faq1A:
          'Importe uma lista de um arquivo CSV ou do Google Classroom e depois defina o horário de cada turma.',
        faq2Q: 'O que é a Central de Comando?',
        faq2A:
          'Seu painel diário: as aulas de hoje, o que falta corrigir, os alunos que podem precisar de ajuda e as próximas aulas.',
        faq3Q: 'O que é o Aluno 360?',
        faq3A:
          'Uma página por aluno com a média, a frequência, os trabalhos pendentes, uma linha do tempo e suas anotações privadas.',
        faq4Q: 'O que o Agente de Preparação faz?',
        faq4A:
          'Você escreve uma frase sobre a próxima semana. Ele prepara planos, slides, folhas de atividades, um quiz de sexta-feira e um e-mail para as famílias, e nada é publicado antes da sua revisão. Cada ficha pode ser respaldada por fontes confiáveis em um clique.',
        metaDescription:
          'Turmas, listas de alunos, um painel diário, o Aluno 360 e o Agente de Preparação.',
        metaTitle: 'Fluxo de trabalho pensado para professores',
        title: 'Fluxo de trabalho pensado para professores',
        description:
          'Turmas, listas de alunos, um painel diário, o Aluno 360 e o Agente de Preparação.',
        intro: 'Menos cliques, mais aula.',
        p1Title: 'Turmas e listas de alunos',
        p1Text:
          'Turmas com horários e listas de alunos a partir de um arquivo CSV ou do Google Classroom.',
        p2Title: 'Central de Comando',
        p2Text:
          'As turmas de hoje, o que ainda falta corrigir, alunos que podem precisar de ajuda e as próximas aulas.',
        p3Title: 'Aluno 360',
        p3Text:
          'A média de um aluno, a frequência, as tarefas pendentes, uma linha do tempo e suas anotações privadas.',
        p4Title: 'Agente de Preparação',
        p4Text:
          'Escreva uma frase sobre a próxima semana e revise uma semana inteira de rascunhos antes de publicar.',
      },
    },
    ai: {
      metaTitle: 'Recursos de IA | TeacherHubPro',
      metaDescription:
        'O que a IA do TeacherHubPro rascunha, o que ela recebe e por que o professor sempre decide.',
      title: 'A IA faz o rascunho, o professor decide',
      intro:
        'Todo recurso de IA do TeacherHubPro cria um rascunho. Você revisa, edita e aprova antes que algo chegue aos alunos ou às famílias.',
      listTitle: 'O que a IA pode rascunhar',
      planner: 'Planos de aula semanais com códigos dos padrões que você escolher',
      assistant: 'Folhas de atividades, quizzes, resumos e atividades',
      slides: 'Slides de apresentação',
      extractor: 'Questões de provas on-line a partir de um PDF',
      grader: 'Notas e comentários sugeridos para respostas abertas',
      games: 'Conteúdo de jogos para todos os modos de jogo',
      paths: 'Lições de trilhas de aprendizagem com verificações',
      insight: 'Uma breve análise das tendências de um aluno, feita só a partir de números',
      prep: 'Uma semana de planos, slides, folhas de atividades, um quiz e um e-mail aos pais',
      principlesTitle: 'Como usamos a IA',
      principle1: 'O resultado da IA é sempre um rascunho até que um professor o aprove.',
      principle2:
        'A IA recebe apenas os campos de que uma tarefa precisa; os nomes dos alunos não são enviados quando não são necessários.',
      principle3: 'Prompts, trabalhos dos alunos e dados pessoais não são gravados em logs.',
      principle4: 'A IA escreve no idioma que o professor escolher.',
      principle5:
        'Respaldada por fontes: as fichas do Assistente de IA e do Agente de preparação podem mostrar links para sites confiáveis e seguros para crianças que confirmam seus fatos, e apontar qualquer afirmação que esses sites não confirmem.',
      governance: 'Leia nossa página de governança da IA',
    },
    useCasesPage: {
      faqTitle: 'Perguntas frequentes',
      faq1Q: 'Qual plano devo escolher?',
      faq1A:
        'Um professor, tutor ou família que educa em casa usa o plano Individual. As escolas escolhem o plano Escola a partir de 10 professores, e as redes o plano Rede a partir de 100. Todos os planos incluem todos os recursos.',
      faq2Q: 'Alunos ou pais precisam de conta?',
      faq2A:
        'Não. Os alunos abrem o trabalho por links privados, e as famílias recebem um link do portal somente para leitura.',
      faq3Q: 'Posso experimentar antes de me cadastrar?',
      faq3A:
        'Sim. Abra uma escola de exemplo com uma turma fictícia por 24 horas, sem cadastro, ou comece um teste grátis sem cartão.',
      faq4Q: 'Quais idiomas estão disponíveis?',
      faq4A:
        'Inglês, espanhol, francês, português, alemão, italiano e chinês, totalmente traduzidos, e a IA escreve no idioma que você escolher.',
      metaDescription:
        'Como professores, famílias que educam em casa, tutores e escolas usam o TeacherHubPro para planejar aulas, avaliar e compartilhar o progresso.',
      metaTitle: 'Para quem é o TeacherHubPro: professores, escolas, famílias',
      title: 'Casos de uso',
      intro: 'O TeacherHubPro para o seu jeito de ensinar.',
    },
    // Courses, as the homeschool page shows them.
    homeCourses: {
      cardTitle: 'Cursos com imagens',
      cardText:
        'Um curso completo para seu filho ou filha: a IA escreve as lições com imagens e perguntas de prática, e você decide o que aparece.',
      title: 'Um curso completo para sua família, pronto para ensinar',
      intro:
        'Escolha um tema e a série. A IA cria o curso com padrões, imagens e perguntas de prática, e você confere cada lição.',
      faqQ: 'Posso criar um curso completo para meus filhos?',
      faqA: 'Sim. Escreva um título, escolha a disciplina e a série, e a IA sugere as unidades e lições. Ela escreve cada lição com uma ilustração e perguntas de prática. Você pode mudar tudo, usar suas próprias imagens, adicionar fontes e ver quais lições seus filhos terminaram.',
    },
    useCases: {
      'classroom-teachers': {
        faq1Q: 'Meus alunos precisam de conta?',
        faq1A:
          'Não. Os alunos abrem o trabalho por um link privado, e as famílias recebem um link do portal somente para leitura. Os links são guardados apenas como hashes, expiram e podem ser revogados.',
        faq2Q: 'Funciona com o Google Classroom?',
        faq2A:
          'Sim. Importe listas do Google Classroom e envie apresentações para uma turma como Google Slides.',
        faq3Q: 'Posso criar jogos de revisão?',
        faq3A:
          'Sim. Jogos educativos em vários modos e jogos ao vivo em sala, nos quais os alunos entram com um PIN.',
        faq4Q: 'De qual plano eu preciso?',
        faq4A:
          'Um professor usa o plano Individual, mensal ou anual. Todos os planos incluem todos os recursos, e o teste grátis não pede cartão.',
        metaDescription:
          'Planos de aula, frequência, diário de notas e boletins, correção sugerida pela IA que você confirma e links para as famílias, tudo em um só lugar.',
        metaTitle: 'TeacherHubPro para professores em sala de aula',
        title: 'Professores em sala de aula',
        description: 'Planos, frequência, notas e famílias para professores em sala de aula.',
        intro: 'Resolva o planejamento e a papelada e dedique sua energia a ensinar.',
        n1Title: 'Planeje mais rápido',
        n1Text:
          'Planos semanais, slides e folhas de atividades rascunhados pela IA, prontos para você ajustar.',
        n2Title: 'Corrija com menos esforço',
        n2Text:
          'Provas on-line por link, correção automática das questões fechadas e sugestões da IA para as abertas.',
        n3Title: 'Mantenha as famílias informadas',
        n3Text: 'Links privados para as famílias mostram as notas confirmadas e a frequência.',
      },
      homeschool: {
        faq1Q: 'Posso manter os registros da minha educação em casa?',
        faq1A:
          'Sim. Frequência, notas e boletins em PDF ficam em um só lugar, prontos para imprimir ou compartilhar.',
        faq2Q: 'Meus filhos precisam de conta?',
        faq2A:
          'Não. Eles abrem cursos, lições, jogos e trilhas de aprendizagem por um link privado que você pode revogar.',
        faq3Q: 'Posso ensinar mais de um ano escolar?',
        faq3A:
          'Sim. Crie uma turma para cada filho ou disciplina e peça à IA planos e materiais para cada ano.',
        faq4Q: 'O que é uma trilha de aprendizagem?',
        faq4A:
          'Uma série de lições curtas com verificações, preparadas pela IA e revisadas por você antes de seu filho começar.',
        metaDescription:
          'O sistema operacional inteligente da educação para quem educa em casa: cursos com imagens, planos, frequência, notas e progresso, tudo conectado.',
        metaTitle: 'TeacherHubPro para famílias que educam em casa',
        title: 'Famílias que educam em casa',
        description:
          'Planos, cursos com imagens, registros e progresso para famílias que educam em casa.',
        intro:
          'O sistema operacional inteligente da educação para quem educa em casa: cursos, planos, registros e progresso, tudo conectado.',
        n1Title: 'Um plano para cada semana',
        n1Text: 'Planos semanais para cada disciplina e série, com os padrões que você escolher.',
        n2Title: 'Registros que você pode mostrar',
        n2Text: 'Frequência, notas e boletins guardados em um só lugar.',
        n3Title: 'Aprendendo no ritmo deles',
        n3Text:
          'Trilhas de aprendizagem rascunhadas pela IA e jogos que seus filhos abrem por um link privado.',
      },
      tutors: {
        faq1Q: 'Posso preparar materiais de qualquer disciplina?',
        faq1A:
          'Sim. Peça folhas de atividades, quizzes ou slides por tema, disciplina e nível, no idioma em que seu aluno aprende.',
        faq2Q: 'Como os alunos praticam entre as sessões?',
        faq2A:
          'Envie um link privado para uma prova, um jogo ou uma trilha de aprendizagem. Os alunos não precisam de conta, e você vê os resultados.',
        faq3Q: 'Como os pais veem o progresso?',
        faq3A:
          'Compartilhe um link da família somente para leitura que mostra apenas os resultados que você confirmou.',
        faq4Q: 'Qual plano serve para um tutor?',
        faq4A:
          'O plano Individual cobre um tutor com todos os recursos, mensal ou anual, depois de um teste grátis sem cartão.',
        metaDescription:
          'Crie atividades, quizzes e jogos com IA, compartilhe prática com os alunos por link, sem contas, e acompanhe o progresso de cada um.',
        metaTitle: 'Materiais e prática para tutores',
        title: 'Tutores',
        description: 'Materiais, prática e progresso para tutores.',
        intro: 'Prepare as sessões rapidamente e mostre o progresso com clareza.',
        n1Title: 'Materiais sob demanda',
        n1Text: 'Folhas de atividades, quizzes e slides para qualquer tema e nível.',
        n2Title: 'Prática entre as sessões',
        n2Text:
          'Atribua provas, jogos e trilhas de aprendizagem por links; os alunos não precisam de conta.',
        n3Title: 'Progresso para os pais',
        n3Text: 'Compartilhe um link da família, somente leitura, com os resultados confirmados.',
      },
      schools: {
        faq1Q: 'Como adicionamos professores e alunos?',
        faq1A:
          'Importe de arquivos CSV, conferidos linha por linha antes de criar qualquer coisa, ou deixe os professores trazerem as listas do Google Classroom.',
        faq2Q: 'Quem pode ver os dados dos alunos?',
        faq2A:
          'Os dados de cada escola ficam dentro dessa escola. Os professores veem as próprias turmas, e os administradores da escola cuidam de usuários e funções.',
        faq3Q: 'E se um professor sair?',
        faq3A:
          'Os administradores podem passar as turmas desse professor para outro professor da mesma escola, sem precisar configurar tudo de novo.',
        faq4Q: 'O que a IA faz com os dados dos alunos?',
        faq4A:
          'Ela só faz rascunhos e recebe apenas os campos que a tarefa precisa. As instruções e os trabalhos dos alunos não são gravados em registros, e os professores aprovam cada rascunho.',
        metaDescription:
          'Um sistema operacional inteligente da educação para toda a escola: administração, importação em massa, progresso das turmas e exportação de dados.',
        metaTitle: 'TeacherHubPro para escolas e redes de ensino',
        title: 'Escolas',
        description:
          'Um só sistema conectado para todos os professores, com páginas de administração e o progresso de toda a escola.',
        intro:
          'Um sistema operacional inteligente da educação para toda a escola, com os dados dos alunos sempre dentro dela.',
        n1Title: 'Páginas de administração',
        n1Text:
          'Os administradores da escola veem seus usuários, alteram funções e passam turmas de um professor para outro.',
        n2Title: 'Importação em massa',
        n2Text: 'Importe professores e listas de alunos a partir de planilhas.',
        n3Title: 'Plano Escola',
        n3Text: 'Preço por professor com cobrança anual, a partir de 10 professores.',
      },
    },
    pricingPage: {
      faq4Q: 'Todos os planos incluem todos os recursos?',
      faq4A:
        'Sim. Os planos Individual, Escola e Rede incluem os mesmos recursos. Mudam só a quantidade de professores cobertos e a forma de cobrança.',
      faq5Q: 'Alunos ou famílias pagam alguma coisa?',
      faq5A: 'Não. Alunos e famílias usam links privados, não contas, e nunca são cobrados.',
      faq6Q: 'Nossa escola pode experimentar primeiro?',
      faq6A:
        'Sim. Cada professor pode começar um teste grátis sem cartão ou abrir a escola de exemplo por 24 horas. Escreva para nós e peça uma demonstração para sua equipe.',
      metaTitle: 'Preços para professores e escolas | TeacherHubPro',
      metaDescription:
        'Planos Individual, Escola e Rede, com teste grátis de 7 dias e sem precisar de cartão de pagamento.',
      title: 'Preços',
      intro:
        'Todos os planos incluem todos os recursos. Comece com um teste grátis de {days} dias; não é preciso cartão de pagamento.',
      minimum: 'A partir de {count} professores',
      start: 'Começar teste grátis',
      contactSales: 'Fale conosco',
      faqTitle: 'Perguntas sobre preços',
      faq1Q: 'O que acontece quando o teste termina?',
      faq1A:
        'Você mantém seus dados. Para continuar usando o aplicativo, escolha um plano na página Planos e cobrança.',
      faq2Q: 'Como funcionam os planos Escola e Rede?',
      faq2A:
        'Você paga por professor, com cobrança anual: Escola a partir de 10 professores, Rede a partir de 100.',
      faq3Q: 'Como faço o pagamento?',
      faq3A:
        'Os pagamentos são processados pela Stripe. O TeacherHubPro nunca vê nem guarda números de cartão.',
    },
    integrationsPage: {
      metaTitle: 'Integrações com Google, Canva e Microsoft | TeacherHubPro',
      metaDescription:
        'Login com Google, Google Classroom, Forms, Drive e Slides, Canva, Microsoft OneDrive, Stripe e e-mail.',
      title: 'Integrações',
      intro: 'Os serviços com que o TeacherHubPro funciona hoje, por meio de suas APIs oficiais.',
    },
    enterprisePage: {
      faqTitle: 'Perguntas frequentes',
      faq1Q: 'Como funciona a cobrança para uma escola?',
      faq1A:
        'Você paga por professor, com cobrança anual: Escola a partir de 10 professores e Rede a partir de 100. Os pagamentos passam pelo Stripe, e o TeacherHubPro nunca vê números de cartão.',
      faq2Q: 'Onde nossos dados ficam guardados?',
      faq2A:
        'Em um único banco de dados na Virgínia, EUA, operado pelo nosso provedor de hospedagem, a Render. Os links de alunos e famílias são guardados apenas como hashes, e os tokens do Google são criptografados.',
      faq3Q: 'Vocês assinam nosso acordo de privacidade de dados?',
      faq3A:
        'Sim. Podemos assinar o National Data Privacy Agreement (NDPA) do Student Data Privacy Consortium ou analisar o acordo próprio da sua rede.',
      faq4Q: 'Podemos baixar ou apagar os dados da nossa escola?',
      faq4A:
        'Sim. Os administradores podem baixar todos os dados da escola em planilhas dentro de um ZIP, ou apagar tudo depois de uma espera de 30 dias que pode ser cancelada.',
      metaTitle: 'Escolas e redes de ensino | TeacherHubPro',
      metaDescription:
        'O sistema operacional inteligente da educação para escolas e redes de ensino: administração, importação em massa, progresso das turmas e planos.',
      title: 'Para escolas e redes de ensino',
      intro:
        'Todos os professores conectados, o progresso de cada turma e os dados dos alunos dentro da sua escola.',
      p1Title: 'Páginas de administração',
      p1Text:
        'Veja todos os usuários da sua escola, altere funções, envie links de senha e transfira turmas.',
      p2Title: 'Importação em massa',
      p2Text:
        'Professores e listas de alunos a partir de arquivos CSV, verificados linha por linha antes de qualquer coisa ser criada.',
      p3Title: 'Privacidade desde a concepção',
      p3Text:
        'Dados restritos a cada escola, links de alunos e famílias guardados como hashes, tokens do Google criptografados e uma IA que apenas faz rascunhos.',
      p4Title: 'Planos por professor',
      p4Text: 'Escola a partir de 10 professores e Rede a partir de 100, com cobrança anual.',
      cta: 'Fale conosco sobre a sua escola',
    },
    contactPage: {
      pilotMessage:
        'Gostaríamos de experimentar o TeacherHubPro na nossa escola. Poderiam nos falar sobre um piloto escolar?',
      metaTitle: 'Contato: dúvidas, demonstrações e ajuda | TeacherHubPro',
      metaDescription:
        'Dúvidas, uma demonstração para sua escola ou ajuda: escreva para a equipe do TeacherHubPro.',
      title: 'Fale conosco',
      intro:
        'Dúvidas, uma demonstração para sua escola ou ajuda com sua conta: lemos todas as mensagens.',
      name: 'Seu nome',
      email: 'E-mail',
      organization: 'Escola ou organização (opcional)',
      role: 'Eu sou',
      phone: 'Telefone (opcional)',
      interest: 'Tenho interesse em',
      message: 'Mensagem',
      consent: 'Usamos estes dados apenas para responder a você. Nunca os vendemos.',
      send: 'Enviar',
      sent: 'Obrigado. Responderemos em breve.',
    },
    roles: {
      teacher: 'Professor(a)',
      homeschool: 'Pai ou mãe que educa em casa',
      tutor: 'Tutor(a)',
      school_admin: 'Administrador(a) escolar',
      principal: 'Diretor(a)',
      district: 'Gestor(a) de rede de ensino',
      parent: 'Pai ou mãe',
      other: 'Outro',
    },
    interests: {
      features: 'Recursos',
      pricing: 'Preços',
      demo: 'Uma demonstração',
      school: 'Um plano para minha escola',
      enterprise: 'Um plano para uma rede de ensino',
      support: 'Ajuda com minha conta',
      other: 'Outra coisa',
    },
    helpPage: {
      metaTitle: 'Central de ajuda e perguntas frequentes | TeacherHubPro',
      metaDescription: 'Comece a usar o TeacherHubPro e encontre respostas para dúvidas comuns.',
      title: 'Ajuda',
      intro: 'Comece por aqui ou escreva para nós pela página de contato.',
      startTitle: 'Primeiros passos',
      step1: 'Cadastre-se com seu e-mail ou sua conta Google.',
      step2: 'Crie uma turma e importe a lista de alunos de um arquivo CSV ou do Google Classroom.',
      step3: 'Configure as categorias de notas e faça sua primeira chamada.',
      step4: 'Peça à IA um plano semanal, ou ao Agente de Preparação uma semana inteira.',
      videosTitle: 'Tutoriais em vídeo',
      videosIntro:
        'Vídeos curtos narrados e com legendas, um para cada parte do TeacherHubPro. No app, procure “Ver como funciona” no topo de cada página.',
      faqTitle: 'Dúvidas comuns',
      faq1Q: 'Como os alunos recebem as tarefas?',
      faq1A:
        'Você cria links privados por aluno a partir de uma tarefa; os alunos os abrem sem precisar de conta.',
      faq2Q: 'Como as famílias acompanham o progresso?',
      faq2A:
        'Envie a cada família um link privado do portal, somente leitura; ele mostra apenas as notas que você confirmou.',
      faq3Q: 'Esqueci minha senha.',
      faq3A:
        'Use “Esqueceu a senha?” na página de login; enviaremos por e-mail um link de uso único.',
      faq4Q: 'Como conecto o Google Classroom?',
      faq4A:
        'Abra Ferramentas conectadas, escolha Conectar o Google Classroom e depois selecione sua conta de professor.',
    },
    chat: {
      open: 'Converse com o Ed',
      close: 'Fechar chat',
      title: 'Ed, o assistente de IA do TeacherHubPro',
      intro:
        'Olá! Eu sou o Ed, um assistente de IA. Posso responder a perguntas sobre os recursos e os preços do TeacherHubPro.',
      rolePrompt: 'O que melhor descreve você?',
      interestPrompt: 'Sobre o que você gostaria de saber?',
      placeholder: 'Digite sua pergunta',
      send: 'Enviar',
      you: 'Você',
      ed: 'Ed',
      thinking: 'O Ed está escrevendo…',
      failed: 'Desculpe, não consegui responder a isso. Tente de novo ou use a página de contato.',
      limit: 'Este chat atingiu o limite. Use a página de contato para falar com a equipe.',
      leadPrompt: 'Quer que a equipe entre em contato? Deixe seus dados.',
      leadOpen: 'Deixar meus dados',
      leadSent: 'Obrigado! A equipe entrará em contato.',
      aiNote:
        'As respostas vêm de uma IA e podem estar erradas; os preços da página Preços são a referência.',
    },
    leads: {
      title: 'Contatos',
      intro:
        'Pessoas que deixaram seus dados no chat do site ou no formulário de contato, e professores que criaram uma conta.',
      score_high: 'Alta',
      score_medium: 'Média',
      score_low: 'Baixa',
      source_chat: 'Chat',
      source_contact: 'Formulário de contato',
      source_signup: 'Cadastro',
      channel_google: 'Pesquisa no Google',
      channel_bing: 'Pesquisa no Bing',
      channel_other_search: 'Outro buscador',
      channel_ai_chat: 'Um chat de IA (ChatGPT, Gemini…)',
      channel_linkedin: 'LinkedIn',
      channel_youtube: 'YouTube',
      channel_facebook: 'Facebook',
      channel_instagram: 'Instagram',
      channel_x: 'X (Twitter)',
      channel_email: 'Um e-mail',
      channel_other_site: 'Outro site',
      channel_campaign: 'Um link com etiqueta',
      channel_direct: 'Digitou o endereço ou um favorito',
      foundVia: 'Encontrou-nos por: {channel}',
      foundUnknown: 'Como nos encontrou: não se sabe',
      arrivalCampaign: 'campanha “{name}”',
      arrivalPage: 'primeira página {page}',
      status_new: 'Novo',
      status_contacted: 'Contatado',
      status_closed: 'Encerrado',
      search: 'Pesquisar por nome, e-mail ou organização',
      score: 'Prioridade',
      source: 'Origem',
      status: 'Status',
      all: 'Todos',
      filter: 'Filtrar',
      empty: 'Nenhum contato ainda.',
      received: 'Recebido',
      saveStatus: 'Salvar status',
      statusFor: 'Status de {name}',
    },
  },
  legal: {
    updated: 'Última atualização: {date}',
    contact: 'Dúvidas sobre esta página? Escreva para nós pela página de contato.',
    privacy: {
      metaDescription:
        'Quais dados o TeacherHubPro guarda, por quê, e como as informações de professores, alunos e famílias são protegidas e excluídas.',
      metaTitle: 'Política de privacidade: como protegemos seus dados',
      title: 'Política de privacidade',
      description: 'Quais dados o TeacherHubPro guarda, por quê e como eles são protegidos.',
      s1Title: 'A quem se aplica',
      s1Text:
        'Esta política se aplica a professores, funcionários de escolas e pais que educam em casa e usam o TeacherHubPro, e às informações de alunos e famílias que eles inserem. Alunos e famílias não criam contas; eles usam links privados que um professor lhes fornece.',
      s2Title: 'O que guardamos',
      s2Text:
        'Dados da conta (nome, e-mail, escola, idioma), o que os professores criam (turmas, planos, tarefas, notas, frequência, anotações) e o que os alunos enviam pelos seus links. Os registros dos alunos contêm apenas o que um recurso precisa: nomes, um número de matrícula opcional, um e-mail opcional do responsável, adaptações opcionais e, opcionalmente, o idioma que a família lê. Uma escola também pode enviar seus próprios guias curriculares: material da escola, não dados de alunos. O texto é guardado até a escola removê-los (o arquivo enviado é apagado depois que o texto é lido) e só é enviado ao provedor de IA com os pedidos que o usam.',
      s3Title: 'Como usamos',
      s3Text:
        'Apenas para operar o serviço para a escola ou o professor que inseriu os dados. Não vendemos dados pessoais nem usamos dados de alunos para publicidade.',
      s4Title: 'Com quem compartilhamos',
      s4Text:
        'Prestadores de serviços que fazem o aplicativo funcionar: nosso provedor de hospedagem e banco de dados, a Stripe para pagamentos, um provedor de e-mail para mensagens, a Anthropic (Claude) para rascunhos de IA, a OpenAI para o áudio de leitura em voz alta, o Google quando um professor conecta o Google Classroom, o Canva quando um professor conecta o Canva (apenas a apresentação ou ficha que ele abre lá, nunca dados de alunos) e a Microsoft quando um professor conecta a Microsoft (apenas os arquivos que ele salva no OneDrive, nunca dados de alunos). Cada um recebe apenas o que sua tarefa precisa.',
      s5Title: 'Onde os dados ficam guardados',
      s5Text:
        'Todos os dados, incluindo os arquivos enviados, ficam guardados em um banco de dados na Virgínia, EUA, operado pelo nosso provedor de hospedagem, Render.',
      s6Title: 'Como são protegidos',
      s6Text:
        'As senhas são guardadas como hashes unidirecionais. Os links de sessão, de alunos, de famílias e de senha são aleatórios e guardados apenas como hashes. Os tokens do Google Classroom, do Canva e da Microsoft são criptografados. Cada registro pertence a uma única escola e só pode ser acessado pelos usuários dessa escola. O link do calendário de um professor também é aleatório e guardado apenas como hash: ele mostra só os títulos dos planos e das atividades com as datas, nunca informações dos alunos, e o professor pode substituí-lo ou desativá-lo nas Configurações. As conexões usam TLS 1.3 com troca de chaves pós-quântica (ML-KEM), e os tokens armazenados usam criptografia AES-256, ambos pensados para resistir aos futuros computadores quânticos.',
      s7Title: 'Retenção e exclusão de dados',
      s7Text:
        'Os dados ficam guardados enquanto a conta estiver ativa. Os PDFs enviados são excluídos assim que são lidos. As conversas do site são excluídas após 30 dias. Para pedir uma cópia ou a exclusão dos seus dados, escreva para privacy@teacherhubpro.com. Os administradores da escola e o titular da conta também podem fazer isso sozinhos em Configurações: “Baixar todos os dados da escola” gera um ZIP de planilhas, e “Excluir todos os dados da escola” apaga tudo após uma espera de 30 dias que pode ser cancelada. Quando o contrato de uma escola termina, devolvemos os dados dela em arquivos mediante pedido, depois os excluímos do serviço e confirmamos por escrito.',
      s8Title: 'Se algo der errado',
      s8Text:
        'Se uma violação de segurança afetar os dados da sua escola, avisamos você em até 72 horas após descobri-la: o que aconteceu, quais dados foram envolvidos e o que estamos fazendo a respeito.',
      s9Title: 'Para escolas e distritos',
      s9Text:
        'Escolas e distritos podem assinar conosco o National Data Privacy Agreement (NDPA) do Student Data Privacy Consortium, o acordo padrão que muitos distritos dos EUA já usam. Se o seu distrito tiver um acordo próprio, envie-o e nós o analisaremos. Escreva para privacy@teacherhubpro.com para começar.',
      s10Title: 'Dados de usuário do Google',
      s10Text:
        'O uso e a transferência, pelo TeacherHubPro, de informações recebidas das APIs do Google seguem a Google API Services User Data Policy (Política de dados do usuário dos serviços de API do Google), incluindo os requisitos de uso limitado (Limited Use). Usamos os dados do Google (seu nome e e-mail para entrar com o Google, suas turmas e listas do Google Classroom, e os arquivos do Google Drive e do Google Forms que o app cria para você) apenas para oferecer os recursos que você pede, e nunca os vendemos nem os usamos para publicidade. Não usamos dados de usuário do Google para desenvolver, melhorar ou treinar modelos gerais de IA ou de aprendizado de máquina.',
      s11Title: 'Contato',
      s11Text: 'Dúvidas sobre privacidade, acordos e pedidos de dados: privacy@teacherhubpro.com.',
    },
    terms: {
      metaDescription:
        'Os termos para usar o TeacherHubPro: o serviço, sua conta, os rascunhos da IA, planos e pagamento, seu conteúdo e como os termos mudam.',
      metaTitle: 'Termos de uso para professores e escolas',
      title: 'Termos de uso',
      description: 'Os termos para usar o TeacherHubPro.',
      s1Title: 'O serviço',
      s1Text:
        'O TeacherHubPro é um aplicativo web para o ensino: planejamento, turmas, frequência, notas, tarefas, ferramentas de rascunho com IA e portais da família.',
      s2Title: 'Sua conta',
      s2Text:
        'As contas são para adultos: professores, funcionários da escola, tutores e pais. Os alunos não têm contas; eles usam os links privados que o professor compartilha. Mantenha sua senha em segurança, use o aplicativo para ensinar e aprender e siga as regras de uso aceitável. Você é responsável pelo conteúdo que cria e pelas informações de alunos que insere, e por ter o direito de inseri-las.',
      s3Title: 'Rascunhos de IA',
      s3Text:
        'Os recursos de IA criam rascunhos que podem conter erros. Você os revisa e aprova antes de usá-los; notas e relatórios só contam depois que você os confirma.',
      s4Title: 'Planos e pagamento',
      s4Text:
        'Novas contas recebem um teste grátis de 7 dias. Os planos pagos são renovados até serem cancelados; os preços estão na página Preços. Os pagamentos são processados pela Stripe.',
      s5Title: 'Seu conteúdo',
      s5Text:
        'Você mantém os direitos sobre o que cria. Você nos permite armazená-lo e processá-lo apenas para operar o serviço para você.',
      s6Title: 'Alterações',
      s6Text:
        'Podemos atualizar estes termos; mostraremos a data da versão mais recente nesta página.',
    },
    cookies: {
      metaDescription:
        'Quais cookies o TeacherHubPro usa e por quê: os que o app precisa, um que lembra como você chegou ao site e o que o chat guarda.',
      metaTitle: 'Cookies: o que o TeacherHubPro usa e por quê',
      title: 'Cookies',
      description: 'Os cookies que o TeacherHubPro usa.',
      s1Title: 'Nenhum cookie de publicidade',
      s1Text:
        'O TeacherHubPro usa alguns cookies para funcionar e um que lembra como você encontrou o site pela primeira vez. Não usamos cookies de publicidade, e nada segue você para outros sites.',
      s2Title: 'Os cookies',
      s2Text:
        'thp_session mantém você conectado (30 dias). thp_oauth_state protege o login com Google e a conexão com o Classroom enquanto acontecem. thp_tz lembra seu fuso horário para que “hoje” seja o seu hoje. thp_tour_seen lembra que você fechou o tour de boas-vindas. thp_arrival lembra como você encontrou o site pela primeira vez, como uma pesquisa no Google ou uma publicação no LinkedIn, sem nada sobre você (90 dias); se você nos escrever ou criar uma conta, ele é guardado com sua mensagem ou conta. Não é usado quando seu navegador envia Global Privacy Control.',
      s3Title: 'O chat do site',
      s3Text:
        'O chat do site guarda a chave da conversa apenas na aba do seu navegador, e ela termina quando você fecha a aba.',
    },
    accessibility: {
      metaDescription:
        'Como o TeacherHubPro cumpre as normas de acessibilidade e o que ainda falta.',
      metaTitle: 'Declaração de acessibilidade do TeacherHubPro',
      title: 'Acessibilidade',
      description: 'Como o TeacherHubPro cumpre as normas de acessibilidade e o que ainda falta.',
      s1Title: 'A nossa norma',
      s1Text:
        'O TeacherHubPro é feito para cumprir as WCAG 2.2 nível AA, a versão mais recente da norma exigida às escolas dos EUA. O nosso relatório de acessibilidade (VPAT), que percorre cada requisito, é público: o link está abaixo.',
      s2Title: 'Como verificamos',
      s2Text:
        'Cada página que um professor, aluno ou família pode abrir é testada automaticamente quanto aos critérios WCAG 2.2 A e AA a cada alteração, em inglês e espanhol, num ecrã do tamanho de um telemóvel. Os testes também verificam que o texto pode ser espaçado sem ficar cortado, que um botão com o foco nunca fica escondido atrás de outro e que as tarefas principais funcionam só com o teclado.',
      s3Title: 'O que ajuda',
      s3Text:
        'Formulários com rótulos, títulos e regiões; bom contraste do texto no ecrã e impressões a preto sobre branco; um botão Pausar animações na página inicial, e menos movimento quando o seu dispositivo o pede; o material da IA noutro idioma, marcado para que os leitores de ecrã o leiam com a voz certa; toda a interface em sete idiomas; e um botão Ouvir que lê em voz alta as lições, as apresentações e as perguntas das tarefas.',
      s4Title: 'Ainda por fazer',
      s4Text:
        'O PDF descarregável dos boletins não está etiquetado para leitores de ecrã; a página de impressão dos boletins está, quando a guarda como PDF a partir do navegador. Ainda não fizemos testes com pessoas que usam leitores de ecrã. As páginas geridas por outros, como o pagamento Stripe e o início de sessão Google, seguem a sua própria acessibilidade.',
      s5Title: 'Diga-nos',
      s5Text:
        'Se algo for difícil de usar, escreva-nos a partir da página de contacto e indique a página e o que aconteceu.',
      reportLink: 'Leia o nosso relatório de acessibilidade completo (VPAT)',
      reportShort: 'Relatório de acessibilidade (VPAT)',
      reportMetaTitle: 'Relatório de conformidade de acessibilidade (VPAT) do TeacherHubPro',
      reportMetaDescription:
        'O relatório de acessibilidade do TeacherHubPro, baseado no modelo VPAT 2.5: cada requisito WCAG 2.2 A e AA e como a aplicação o cumpre.',
      reportIntro:
        'Este relatório está em inglês, a língua em que as escolas o pedem. Pode imprimi-lo ou partilhá-lo.',
    },
    acceptableUse: {
      metaDescription:
        'Para que o TeacherHubPro pode e não pode ser usado: para ensinar, o que não é permitido e o que acontece se as regras forem quebradas.',
      metaTitle: 'Política de uso aceitável',
      title: 'Uso aceitável',
      description: 'Para que o TeacherHubPro pode e não pode ser usado.',
      s1Title: 'Use para ensinar',
      s1Text: 'Use o TeacherHubPro para planejar, ensinar, avaliar e se comunicar com as famílias.',
      s2Title: 'Não faça',
      s2Text:
        'Não insira informações de alunos que você não tem permissão para compartilhar, não tente acessar dados de outra escola, não compartilhe publicamente links privados de alunos ou famílias, não sobrecarregue nem ataque o serviço, não use as ferramentas de IA para criar conteúdo prejudicial, ilegal ou não relacionado e não o use como aluno para fazer suas próprias tarefas escolares.',
      s3Title: 'Se as regras forem descumpridas',
      s3Text: 'Podemos suspender o acesso que coloque em risco alunos, escolas ou o serviço.',
    },
    ferpa: {
      metaDescription:
        'Como o TeacherHubPro trata os registros educacionais dos alunos segundo a FERPA: quem pode acessá-los e por que nunca têm outro uso.',
      metaTitle: 'FERPA e registros educacionais dos alunos',
      title: 'FERPA',
      description: 'Como o TeacherHubPro trata os registros educacionais.',
      s1Title: 'Registros educacionais',
      s1Text:
        'Notas, frequência, tarefas e anotações que os professores inserem são registros educacionais. Nós os processamos apenas para prestar o serviço à escola ou ao professor, sob a orientação deles.',
      s2Title: 'Acesso',
      s2Text:
        'Os registros só podem ser acessados pelos usuários da escola a que pertencem. As famílias veem as notas confirmadas e a frequência do próprio filho por meio de um link privado.',
      s3Title: 'Nenhum outro uso',
      s3Text: 'Não vendemos registros educacionais nem os usamos para publicidade.',
    },
    coppa: {
      metaDescription:
        'Como o TeacherHubPro protege as informações das crianças segundo a COPPA: sem contas de alunos, só os dados necessários e os direitos dos pais.',
      metaTitle: 'Privacidade das crianças (COPPA)',
      title: 'Privacidade das crianças (COPPA)',
      description: 'Como o TeacherHubPro protege as informações das crianças.',
      s1Title: 'Sem contas de alunos',
      s1Text:
        'Os alunos não se cadastram nem nos fornecem informações pessoais diretamente. Professores, escolas e pais inserem as informações de que um recurso precisa, e os alunos usam links privados.',
      s2Title: 'Só o necessário',
      s2Text:
        'Coletamos apenas o que um recurso precisa, enviamos à IA apenas o que uma tarefa precisa e nunca usamos informações de crianças para publicidade.',
      s3Title: 'Pais',
      s3Text:
        'Os pais podem pedir ao professor ou à escola do filho que revise ou exclua as informações da criança, ou escrever para nós pela página de contato.',
    },
    aiGovernance: {
      metaDescription:
        'As regras da IA do TeacherHubPro: só rascunhos, o mínimo de dados, nenhum fato inventado, transparência sobre a IA e os fornecedores que ela usa.',
      metaTitle: 'Governança da IA e uso responsável',
      title: 'Governança da IA',
      description: 'As regras que os recursos de IA do TeacherHubPro seguem.',
      s1Title: 'Apenas rascunhos',
      s1Text:
        'Notas da IA, análises sobre alunos, planos, lotes de preparação e e-mails aos pais são rascunhos até que um professor os aprove. Boletins, o total do diário de notas e os portais da família mostram apenas notas confirmadas pelo professor.',
      s2Title: 'Mínimo de dados',
      s2Text:
        'Cada tarefa de IA recebe apenas os campos de que precisa. As análises sobre alunos recebem números e títulos de tarefas, não nomes. Prompts, trabalhos dos alunos e dados pessoais não são gravados em logs.',
      s3Title: 'Nenhum fato inventado',
      s3Text:
        'A IA é instruída a não inventar notas, frequência, códigos de padrões, preços ou recursos, e suas respostas são verificadas: por exemplo, os códigos de padrões precisam existir e o chat do site só pode informar preços reais.',
      s4Title: 'Transparente sobre a IA',
      s4Text: 'O chat do site é um assistente de IA e diz isso quando perguntado.',
      s5Title: 'Provedores',
      s5Text:
        'Os rascunhos de IA são feitos com o Claude, da Anthropic; o áudio de leitura em voz alta, com a OpenAI. Pelos termos empresariais, nenhuma das duas o usa para treinar os seus modelos e ambas o excluem em até 30 dias, a menos que precisem guardá-lo por mais tempo para investigar abusos ou por exigência legal.',
    },
    trust: {
      metaDescription:
        'Como o TeacherHubPro protege escolas, professores, alunos e famílias: dados de menores, cada escola separada, senhas, limites da IA e acordos.',
      metaTitle: 'Central de confiança: segurança e privacidade',
      title: 'Central de confiança',
      description: 'Como o TeacherHubPro protege escolas, professores, alunos e famílias.',
      s1Title: 'Feito para dados de menores',
      s1Text:
        'Alunos e famílias usam links privados em vez de contas. Os links são aleatórios, guardados apenas como hashes, podem ser revogados e expiram.',
      s2Title: 'Restrição por escola',
      s2Text:
        'Cada registro pertence a uma única escola, e cada ação verifica a escola e a função do usuário.',
      s3Title: 'Segredos e senhas',
      s3Text:
        'As senhas são guardadas como hashes; os tokens do Google são criptografados; segredos nunca são gravados em logs; o código é verificado em busca de segredos vazados a cada alteração. As conexões usam TLS 1.3 com troca de chaves pós-quântica (ML-KEM), e os tokens armazenados usam criptografia AES-256, ambos pensados para resistir aos futuros computadores quânticos.',
      s4Title: 'IA com limites',
      s4Text:
        'A IA apenas faz rascunhos, recebe só o que uma tarefa precisa e é verificada contra fatos inventados. Veja a página de governança da IA.',
      s5Title: 'Acordos',
      s5Text:
        'Precisa de um acordo de privacidade de dados de alunos ou tem uma dúvida de segurança para sua escola? Veja a política de privacidade ou escreva para privacy@teacherhubpro.com.',
      whitePaperLink:
        'Documento técnico: como o TeacherHubPro protege os dados dos alunos e usa a IA com segurança (PDF, em inglês)',
    },
  },
};
