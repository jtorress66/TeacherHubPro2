import type { BusinessMessages } from './marketing-types.ts';

export const businessEs: BusinessMessages = {
  businessAssistant: {
    nav: 'Asistente de negocio',
    title: 'Asistente de negocio',
    intro:
      'Cada mañana después de las 7:00 (hora de Puerto Rico) el asistente escribe un resumen breve con los números de la plataforma y se lo envía por correo. Solo sugiere; usted decide. Nunca lee información de estudiantes.',
    spend: 'IA gastada este mes: {spent} de {cap}',
    writeNow: 'Escribir el resumen de hoy ahora',
    requested: 'Pedido. El resumen aparecerá aquí en unos minutos; actualice la página.',
    exists: 'El resumen de hoy ya está escrito o en camino.',
    overBudget: 'Se agotó el presupuesto de IA de este mes. Los resúmenes vuelven el próximo mes.',
    none: 'Aún no hay resúmenes. El primero se escribe después de las 7:00.',
    today: 'Hoy',
    status_requested: 'Pedido: se escribirá en los próximos minutos.',
    status_writing: 'Escribiéndose…',
    status_failed: 'No se pudo escribir este resumen. Puede pedirlo de nuevo.',
    actions: 'Acciones sugeridas',
    open: 'Abrir {page}',
    target_leads: 'Contactos',
    target_schools: 'Escuelas',
    target_users: 'Usuarios',
    target_blog: 'Publicaciones del blog',
    cost: 'Costo de IA: {cost}',
    history: 'Resúmenes anteriores',
    emailSubject: 'Su resumen matutino de TeacherHubPro, {day}',
    emailIntro: 'Este es el resumen de hoy de su asistente de negocio. Solo sugiere; usted decide.',
    emailActions: 'Acciones sugeridas:',
    emailButton: 'Abrir el Asistente de negocio',
  },
};
