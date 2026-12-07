import type { BusinessMessages } from './marketing-types.ts';

export const businessPt: BusinessMessages = {
  businessAssistant: {
    nav: 'Assistente de negócios',
    title: 'Assistente de negócios',
    intro:
      'Toda manhã depois das 7:00 (horário de Porto Rico), o assistente escreve um resumo curto com os números da plataforma e o envia por e-mail. Ele só sugere; você decide. Nunca lê informações de estudantes.',
    spend: 'IA gasta este mês: {spent} de {cap}',
    writeNow: 'Escrever o resumo de hoje agora',
    requested: 'Pedido feito. O resumo aparecerá aqui em alguns minutos; atualize a página.',
    exists: 'O resumo de hoje já foi escrito ou está a caminho.',
    overBudget: 'O orçamento de IA deste mês acabou. Os resumos voltam no próximo mês.',
    none: 'Ainda não há resumos. O primeiro é escrito depois das 7:00.',
    today: 'Hoje',
    status_requested: 'Pedido: será escrito nos próximos minutos.',
    status_writing: 'Sendo escrito…',
    status_failed: 'Não foi possível escrever este resumo. Você pode pedir de novo.',
    actions: 'Ações sugeridas',
    open: 'Abrir {page}',
    target_leads: 'Contatos',
    target_schools: 'Escolas',
    target_users: 'Usuários',
    target_blog: 'Artigos do blog',
    target_seo: 'Pesquisa (SEO)',
    cost: 'Custo de IA: {cost}',
    history: 'Resumos anteriores',
    emailSubject: 'Seu resumo matinal do TeacherHubPro, {day}',
    emailIntro:
      'Este é o resumo de hoje do seu assistente de negócios. Ele só sugere; você decide.',
    emailActions: 'Ações sugeridas:',
    emailButton: 'Abrir o Assistente de negócios',
  },
  seo: {
    nav: 'Pesquisa (SEO)',
    title: 'Pesquisa (SEO)',
    intro:
      'Como teacherhubpro.com se sai nas pesquisas do Google e do Bing nos últimos 28 dias com números consolidados (os buscadores levam cerca de 3 dias para consolidá-los), ao lado dos 28 dias anteriores. Os números são coletados toda manhã depois das 6:00 (horário de Porto Rico).',
    refresh: 'Atualizar agora',
    refreshStarted: 'Pedido. Os novos números aparecem aqui em um ou dois minutos.',
    refreshRunning: 'Coletando os números…',
    sample: 'Amostra',
    sampleNote: 'Números inventados para testes: este buscador não está conectado aqui.',
    notConnected: 'Não conectado',
    error_not_connected: 'Adicione a chave deste buscador no Render para ver os números dele.',
    error_unauthorized: 'O buscador recusou a chave. Verifique a chave no Render.',
    error_not_found: 'O site não está nesta conta, ou a chave não tem acesso a ele.',
    error_unavailable:
      'O buscador não respondeu. Os números são coletados de novo amanhã, ou clique em Atualizar agora.',
    never:
      'Ainda não há números. Eles são coletados depois das 6:00, ou clique em Atualizar agora.',
    period: 'De {from} a {to}',
    collected: 'Coletados {time}',
    metric: 'Número',
    last28: 'Últimos 28 dias',
    previous28: 'Os 28 dias anteriores',
    change: 'Variação',
    clicks: 'Cliques',
    impressions: 'Vezes exibido',
    clickRate: 'Taxa de cliques',
    position: 'Posição média',
    queries: 'Principais pesquisas',
    pages: 'Principais páginas',
    search: 'Pesquisa',
    page: 'Página',
    almost: 'Quase na página 1',
    almostHint:
      'Pesquisas nas posições 8 a 20: um título mais claro, uma descrição melhor ou mais algumas palavras úteis na página podem levá-las à página 1 ou fazê-las subir nela.',
    nothing: 'Nada ainda.',
    noPositions: 'O Bing ainda não informa posições aqui.',
    suggested: {
      title: 'Melhorias sugeridas',
      intro:
        'Uma vez por semana, depois da auditoria do site, o assistente redige títulos e descrições de busca melhores para as publicações do blog e os recursos gratuitos que precisam. Nada muda no site até você clicar em Usar esta, e o endereço de uma publicação nunca muda. Cada vez custa cerca de 2 centavos do orçamento de IA do assistente.',
      suggest: 'Sugerir melhorias agora',
      started: 'Pedido feito. As propostas aparecem aqui em alguns minutos.',
      drafting: 'O assistente está redigindo. Esta página se atualiza sozinha.',
      overBudget: 'O orçamento de IA deste mês acabou. As propostas voltam no próximo mês.',
      none: 'Nenhuma proposta pendente. As próximas chegam depois da auditoria semanal, ou clique em Sugerir melhorias agora.',
      now: 'Agora',
      suggested: 'Sugerido',
      titleLabel: 'Título',
      descriptionLabel: 'Descrição',
      characters: '{count} caracteres',
      why: 'Por quê: {why}',
      use: 'Usar esta',
      dismiss: 'Descartar',
      reason_title_short: 'Título curto demais',
      reason_title_long: 'Título longo demais',
      reason_description_missing: 'Sem descrição',
      reason_description_short: 'Descrição curta demais',
      reason_description_long: 'Descrição longa demais',
      reason_low_clicks: 'Muito visto no Google, pouco clicado',
    },
    audit: {
      title: 'Auditoria do site',
      intro:
        'Uma vez por semana, o assistente lê cada página do mapa do site, como fazem os buscadores, e lista o que corrigir. Também verifica a velocidade de carregamento das páginas principais em um celular.',
      run: 'Auditar agora',
      started: 'Pedido feito. A auditoria começa em até um minuto e leva alguns minutos.',
      running: 'A auditoria está em andamento. Esta página se atualiza sozinha.',
      never:
        'Ainda não há auditoria. A primeira acontece depois das 5:00 (horário de Porto Rico), ou clique em Auditar agora.',
      sampleNote:
        'Páginas e velocidades inventadas para testes: esta cópia do aplicativo não lê o site real.',
      checked: 'Auditado em {time} · Páginas verificadas: {count}',
      sitemapFailed:
        'Não foi possível ler o mapa do site, então nenhuma página foi verificada. A próxima auditoria tenta de novo, ou clique em Auditar agora.',
      problems: 'Problemas encontrados',
      none: 'Nenhum problema encontrado nas páginas.',
      pageCount: 'Páginas: {count}',
      more: 'E mais {count}.',
      speedTitle: 'Velocidade no celular',
      speedHint:
        'Do PageSpeed Insights do Google. Notas de 90 ou mais são boas; o conteúdo principal deve aparecer em até 2,5 segundos, e o deslocamento do layout deve ficar abaixo de 0,1.',
      performance: 'Nota de velocidade',
      seoScore: 'Nota de SEO',
      lcp: 'Conteúdo principal aparece',
      cls: 'Deslocamento do layout',
      seconds: '{seconds} s',
      notChecked: 'Não verificado',
      speedError_not_connected:
        'Não conectado: adicione uma chave do PageSpeed Insights (PAGESPEED_API_KEY) ao worker no Render para verificar a velocidade.',
      speedError_unauthorized:
        'O Google recusou a chave do PageSpeed. Verifique se a API do PageSpeed Insights está ativada para ela.',
      speedError_not_found: 'O Google não conseguiu verificar estas páginas.',
      speedError_unavailable:
        'O PageSpeed Insights não respondeu. A próxima auditoria tenta de novo.',
    },
    issues: {
      unreachable: 'Não carregou',
      error_status: 'Página de erro (como 404)',
      noindex: 'Oculta para os buscadores',
      redirected: 'O endereço do mapa do site redireciona',
      canonical_elsewhere: 'Envia os buscadores para outro endereço',
      missing_title: 'Sem título',
      missing_description: 'Sem descrição',
      duplicate_title: 'Mesmo título de outra página',
      duplicate_description: 'Mesma descrição de outra página',
      short_title: 'Título curto demais',
      long_title: 'Título longo demais',
      short_description: 'Descrição curta demais',
      long_description: 'Descrição longa demais',
      no_h1: 'Sem título principal',
      many_h1: 'Mais de um título principal',
      missing_lang: 'Idioma não indicado',
      thin_content: 'Pouco texto',
      images_without_alt: 'Imagens sem descrição',
    },
    fixes: {
      unreachable: 'O endereço não respondeu. Abra-o para conferir; pode ter sido uma queda breve.',
      error_status:
        'O mapa do site lista um endereço que responde com erro. Recupere a página ou tire-a do mapa do site.',
      noindex:
        'A página pede aos buscadores que não a mostrem. Tudo bem para páginas privadas, mas uma página pública não deveria fazer isso.',
      redirected:
        'O mapa do site deve listar o endereço final, não um que manda os visitantes para outro lugar.',
      canonical_elsewhere:
        'Sua tag canônica aponta para outra página, então os buscadores mostram aquela no lugar.',
      missing_title:
        'Os resultados de busca mostram o título como o link azul. Toda página precisa de um.',
      missing_description:
        'Os buscadores mostram a descrição abaixo do link. Escreva uma de 70 a 160 caracteres.',
      duplicate_title:
        'Cada página precisa do próprio título, para os buscadores saberem qual mostrar.',
      duplicate_description: 'Dê a cada página a própria descrição, dizendo o que há nela.',
      short_title:
        'Use de 30 a 60 caracteres (cerca de metade em chinês), com as palavras que as pessoas buscam.',
      long_title:
        'Os resultados de busca cortam títulos depois de uns 60 caracteres. Coloque as palavras importantes primeiro.',
      short_description:
        'Use de 70 a 160 caracteres (cerca de metade em chinês) dizendo o que a página oferece.',
      long_description: 'Os resultados de busca cortam descrições depois de uns 160 caracteres.',
      no_h1: 'Cada página deve ter um título principal (H1) dizendo do que ela trata.',
      many_h1: 'Mantenha um só título principal (H1) e transforme os outros em subtítulos.',
      missing_lang:
        'A página não diz em que idioma está, o que ajuda os buscadores a mostrá-la para as pessoas certas.',
      thin_content:
        'Menos de 200 palavras. Páginas que explicam mais costumam se posicionar melhor; acrescente texto onde ajude os leitores.',
      images_without_alt:
        'As imagens precisam de uma descrição curta (texto alternativo) para leitores de tela e busca de imagens.',
    },
  },
  inbox: {
    nav: 'Caixa de entrada',
    title: 'Caixa de entrada',
    intro:
      'E-mails dos seus contatos e clientes, cada um com uma resposta que o assistente redigiu para você. Leia, altere o que quiser e envie, ou descarte o e-mail. E-mails de qualquer outra pessoa ficam apenas na sua caixa postal.',
    studentRule:
      'E-mails que possam tratar de um aluno em particular, ou que perguntem sobre privacidade, dados pessoais, reembolsos ou cancelamentos, são sinalizados e nunca são mostrados à IA: responda você mesmo.',
    notConnected:
      'A caixa de entrada ainda não está conectada. Quando sua caixa postal encaminhar uma cópia dos seus e-mails para a Resend e o webhook da Resend estiver configurado, os novos e-mails aparecerão aqui.',
    empty: 'Nenhum e-mail aguardando resposta.',
    from: 'De {name} <{email}>',
    sender_lead: 'Contato',
    sender_customer: 'Cliente',
    received: 'Recebido em {date}',
    theirEmail: 'O e-mail recebido',
    flagged: 'Pode tratar de um aluno, por isso a IA não o leu. Escreva você mesmo a resposta.',
    flagged_privacy:
      'Pergunta sobre privacidade ou dados pessoais, por isso a IA não o leu. Escreva você mesmo a resposta.',
    flagged_refund:
      'Pergunta sobre reembolso ou cancelamento, por isso a IA não o leu. Escreva você mesmo a resposta.',
    waiting:
      'Sem rascunho: o assistente estava indisponível ou o orçamento de IA deste mês acabou. Escreva sua resposta abaixo.',
    drafted: 'Redigido pelo assistente. Revise antes de enviar.',
    language: 'Idioma da assinatura',
    subject: 'Assunto',
    reply: 'Sua resposta',
    replyHint:
      'Sua assinatura é adicionada abaixo da resposta. As respostas chegam à sua caixa postal.',
    send: 'Enviar resposta',
    dismiss: 'Descartar',
    sent: 'Resposta enviada.',
    failed: 'Não foi possível enviar a resposta. Tente de novo em um minuto.',
    emptyBody: 'Escreva uma resposta antes de enviar.',
    closedTitle: 'Respondidos recentemente',
    status_replied: 'Respondido em {date}',
    status_dismissed: 'Descartado em {date}',
  },
  social: {
    nav: 'Marketing',
    title: 'Marketing',
    intro:
      'Toda segunda-feira a partir das 8:00 (horário de Porto Rico), o assistente redige uma publicação para o LinkedIn e outra para a comunidade do YouTube sobre os artigos do blog da semana, em inglês e em espanhol. Ele só diz o que os artigos dizem. Cerca de 3 centavos por semana.',
    howTo:
      'O LinkedIn e o YouTube não permitem que pequenas empresas publiquem automaticamente: copie uma publicação, cole-a na rede e depois marque-a como publicada.',
    draftNow: 'Redigir agora',
    started: 'Solicitado. Os rascunhos aparecerão aqui em alguns minutos.',
    overBudget: 'O orçamento de IA deste mês acabou. Os rascunhos voltam no próximo mês.',
    drafting: 'O assistente está redigindo as publicações desta semana…',
    empty:
      'Ainda não há rascunhos. Os primeiros são escritos na segunda-feira depois das 8:00, ou clique em Redigir agora.',
    week: 'Semana de {date}',
    copy: 'Copiar texto e link',
    copied: 'Copiado',
    markPosted: 'Marcar como publicada',
    dismiss: 'Descartar',
    status_pending: 'Aguardando',
    status_posted: 'Publicada',
    status_dismissed: 'Descartada',
  },
  outreach: {
    waitingCount:
      '{count} contatos de escolas, distritos ou empresas esperam resposta há 3 dias ou mais.',
    waiting: 'Esperando por você',
    draft: 'Redigir carta de contato',
    drafting: 'O assistente está redigindo a carta…',
    drafted:
      'Redigida pelo assistente a partir do primeiro nome, organização, cargo e do que perguntou. Revise antes de enviar.',
    failed: 'O assistente não conseguiu redigir esta carta. Escreva-a abaixo.',
    letterFor: 'Carta para {name}',
    subject: 'Assunto',
    language: 'Idioma da assinatura',
    letter: 'Sua carta',
    hint: 'Sua assinatura é adicionada abaixo da carta. Ao enviar, o contato fica como contatado.',
    send: 'Enviar carta',
    dismiss: 'Descartar',
    sentOn: 'Carta enviada em {date}',
    notice_sent: 'Carta enviada.',
    notice_failed: 'Não foi possível enviar a carta. Tente de novo em um minuto.',
    notice_emptyBody: 'Escreva um assunto e uma carta antes de enviar.',
    notice_overBudget:
      'O orçamento de IA deste mês acabou. Escreva a carta você mesmo ou tente no próximo mês.',
  },
};
