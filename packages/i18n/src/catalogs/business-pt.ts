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
    cost: 'Custo de IA: {cost}',
    history: 'Resumos anteriores',
    emailSubject: 'Seu resumo matinal do TeacherHubPro, {day}',
    emailIntro:
      'Este é o resumo de hoje do seu assistente de negócios. Ele só sugere; você decide.',
    emailActions: 'Ações sugeridas:',
    emailButton: 'Abrir o Assistente de negócios',
  },
};
