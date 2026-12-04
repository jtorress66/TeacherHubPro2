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
    cost: 'Costo IA: {cost}',
    history: 'Riepiloghi precedenti',
    emailSubject: 'Il suo riepilogo mattutino di TeacherHubPro, {day}',
    emailIntro:
      'Ecco il riepilogo di oggi del suo assistente aziendale. Suggerisce soltanto; decide lei.',
    emailActions: 'Azioni suggerite:',
    emailButton: 'Apri l’Assistente aziendale',
  },
};
