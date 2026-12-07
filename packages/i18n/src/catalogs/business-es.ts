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
    target_seo: 'Búsqueda (SEO)',
    cost: 'Costo de IA: {cost}',
    history: 'Resúmenes anteriores',
    emailSubject: 'Su resumen matutino de TeacherHubPro, {day}',
    emailIntro: 'Este es el resumen de hoy de su asistente de negocio. Solo sugiere; usted decide.',
    emailActions: 'Acciones sugeridas:',
    emailButton: 'Abrir el Asistente de negocio',
  },
  seo: {
    nav: 'Búsqueda (SEO)',
    title: 'Búsqueda (SEO)',
    intro:
      'Cómo le va a teacherhubpro.com en las búsquedas de Google y Bing en los últimos 28 días con números ya asentados (los buscadores tardan unos 3 días en asentarlos), junto a los 28 días anteriores. Los números se recogen cada mañana después de las 6:00 (hora de Puerto Rico).',
    refresh: 'Actualizar ahora',
    refreshStarted: 'Pedido. Los números nuevos aparecen aquí en uno o dos minutos.',
    refreshRunning: 'Recogiendo los números…',
    sample: 'Muestra',
    sampleNote: 'Números inventados para pruebas: este buscador no está conectado aquí.',
    notConnected: 'No conectado',
    error_not_connected: 'Añada la clave de este buscador en Render para ver sus números.',
    error_unauthorized: 'El buscador rechazó la clave. Revise la clave en Render.',
    error_not_found: 'El sitio no está en esta cuenta, o la clave no tiene acceso a él.',
    error_unavailable:
      'El buscador no respondió. Los números se recogen de nuevo mañana, o pulse Actualizar ahora.',
    never: 'Aún no hay números. Se recogen después de las 6:00, o pulse Actualizar ahora.',
    period: 'Del {from} al {to}',
    collected: 'Recogidos {time}',
    metric: 'Número',
    last28: 'Últimos 28 días',
    previous28: 'Los 28 días anteriores',
    change: 'Cambio',
    clicks: 'Clics',
    impressions: 'Veces mostrado',
    clickRate: 'Tasa de clics',
    position: 'Posición media',
    queries: 'Búsquedas principales',
    pages: 'Páginas principales',
    search: 'Búsqueda',
    page: 'Página',
    almost: 'Casi en la página 1',
    almostHint:
      'Búsquedas en las posiciones 8 a 20: un título más claro, una mejor descripción o unas palabras útiles más en la página pueden subirlas a la página 1 o dentro de ella.',
    nothing: 'Nada todavía.',
    noPositions: 'Bing aún no da posiciones aquí.',
    suggested: {
      title: 'Mejoras sugeridas',
      intro:
        'Una vez por semana, después de la auditoría del sitio, el asistente redacta mejores títulos y descripciones de búsqueda para las publicaciones del blog y los recursos gratis que los necesitan. Nada cambia en el sitio hasta que pulse Usar esta, y la dirección de una publicación nunca cambia. Cada vez cuesta unos 2 centavos del presupuesto de IA del asistente.',
      suggest: 'Sugerir mejoras ahora',
      started: 'Solicitado. Las propuestas aparecerán aquí en unos minutos.',
      drafting: 'El asistente está redactando. Esta página se actualiza sola.',
      overBudget:
        'El presupuesto de IA de este mes se agotó. Las propuestas vuelven el próximo mes.',
      none: 'No hay propuestas pendientes. Las próximas llegan después de la auditoría semanal, o pulse Sugerir mejoras ahora.',
      now: 'Ahora',
      suggested: 'Sugerido',
      titleLabel: 'Título',
      descriptionLabel: 'Descripción',
      characters: '{count} caracteres',
      why: 'Por qué: {why}',
      use: 'Usar esta',
      dismiss: 'Descartar',
      reason_title_short: 'Título demasiado corto',
      reason_title_long: 'Título demasiado largo',
      reason_description_missing: 'Sin descripción',
      reason_description_short: 'Descripción demasiado corta',
      reason_description_long: 'Descripción demasiado larga',
      reason_low_clicks: 'Se ve mucho en Google, pero recibe pocos clics',
    },
    audit: {
      title: 'Revisión del sitio',
      intro:
        'Una vez por semana, el asistente lee cada página del mapa del sitio, como lo hacen los buscadores, y enumera lo que hay que corregir. También revisa qué tan rápido cargan las páginas principales en un teléfono.',
      run: 'Revisar ahora',
      started: 'Solicitado. La revisión empieza en menos de un minuto y tarda unos minutos.',
      running: 'La revisión está en curso. Esta página se actualiza sola.',
      never:
        'Aún no hay revisión. La primera se hace después de las 5:00 (hora de Puerto Rico), o pulsa Revisar ahora.',
      sampleNote:
        'Páginas y velocidades inventadas para pruebas: esta copia de la aplicación no lee el sitio real.',
      checked: 'Revisado {time} · Páginas revisadas: {count}',
      sitemapFailed:
        'No se pudo leer el mapa del sitio, así que no se revisó ninguna página. La próxima revisión lo intenta de nuevo, o pulsa Revisar ahora.',
      problems: 'Problemas encontrados',
      none: 'No se encontraron problemas en ninguna página.',
      pageCount: 'Páginas: {count}',
      more: 'Y {count} más.',
      speedTitle: 'Velocidad en un teléfono',
      speedHint:
        'Según PageSpeed Insights de Google. Una puntuación de 90 o más es buena; el contenido principal debería aparecer en 2,5 segundos o menos, y el desplazamiento del diseño debería quedar por debajo de 0,1.',
      performance: 'Puntuación de velocidad',
      seoScore: 'Puntuación SEO',
      lcp: 'Aparece el contenido principal',
      cls: 'Desplazamiento del diseño',
      seconds: '{seconds} s',
      notChecked: 'Sin revisar',
      speedError_not_connected:
        'No conectado: añade una clave de PageSpeed Insights (PAGESPEED_API_KEY) al worker en Render para revisar la velocidad.',
      speedError_unauthorized:
        'Google rechazó la clave de PageSpeed. Comprueba que la API de PageSpeed Insights esté activada para ella.',
      speedError_not_found: 'Google no pudo revisar estas páginas.',
      speedError_unavailable:
        'PageSpeed Insights no respondió. La próxima revisión lo intenta de nuevo.',
    },
    issues: {
      unreachable: 'No cargó',
      error_status: 'Página de error (como 404)',
      noindex: 'Oculta para los buscadores',
      redirected: 'La dirección del mapa del sitio redirige',
      canonical_elsewhere: 'Envía a los buscadores a otra dirección',
      missing_title: 'Sin título',
      missing_description: 'Sin descripción',
      duplicate_title: 'Mismo título que otra página',
      duplicate_description: 'Misma descripción que otra página',
      short_title: 'Título demasiado corto',
      long_title: 'Título demasiado largo',
      short_description: 'Descripción demasiado corta',
      long_description: 'Descripción demasiado larga',
      no_h1: 'Sin encabezado principal',
      many_h1: 'Más de un encabezado principal',
      missing_lang: 'Sin idioma indicado',
      thin_content: 'Poco texto',
      images_without_alt: 'Imágenes sin descripción',
    },
    fixes: {
      unreachable:
        'La dirección no respondió. Ábrela para comprobarlo; puede haber sido una caída breve.',
      error_status:
        'El mapa del sitio incluye una dirección que responde con un error. Recupera la página o quítala del mapa del sitio.',
      noindex:
        'La página pide a los buscadores que no la muestren. Está bien para páginas privadas, pero una página pública no debería hacerlo.',
      redirected:
        'El mapa del sitio debería incluir la dirección final, no una que envía a los visitantes a otro lugar.',
      canonical_elsewhere:
        'Su etiqueta canónica nombra otra página, así que los buscadores muestran esa en su lugar.',
      missing_title:
        'Los resultados de búsqueda muestran el título como el enlace azul. Toda página necesita uno.',
      missing_description:
        'Los buscadores muestran la descripción debajo del enlace. Escribe una de 70 a 160 caracteres.',
      duplicate_title:
        'Cada página necesita su propio título, para que los buscadores sepan cuál mostrar.',
      duplicate_description: 'Dale a cada página su propia descripción que diga lo que contiene.',
      short_title:
        'Usa de 30 a 60 caracteres (más o menos la mitad en chino), con las palabras que la gente busca.',
      long_title:
        'Los resultados de búsqueda cortan los títulos después de unos 60 caracteres. Pon primero las palabras importantes.',
      short_description:
        'Usa de 70 a 160 caracteres (más o menos la mitad en chino) que digan lo que ofrece la página.',
      long_description:
        'Los resultados de búsqueda cortan las descripciones después de unos 160 caracteres.',
      no_h1: 'Cada página debería tener un encabezado principal (H1) que diga de qué trata.',
      many_h1:
        'Deja un solo encabezado principal (H1) y convierte los demás en encabezados más pequeños.',
      missing_lang:
        'La página no indica en qué idioma está, algo que ayuda a los buscadores a mostrarla a las personas adecuadas.',
      thin_content:
        'Menos de 200 palabras. Las páginas que explican más suelen posicionarse mejor; añade texto donde ayude a los lectores.',
      images_without_alt:
        'Las imágenes necesitan una descripción breve (texto alternativo) para los lectores de pantalla y la búsqueda de imágenes.',
    },
  },
  inbox: {
    nav: 'Bandeja de entrada',
    title: 'Bandeja de entrada',
    intro:
      'Correos de sus prospectos y clientes, cada uno con una respuesta que el asistente redactó para usted. Léala, cambie lo que quiera y envíela, o descarte el correo. Los correos de cualquier otra persona se quedan solo en su buzón.',
    studentRule:
      'Los correos que podrían tratar de un estudiante en particular, o que preguntan sobre privacidad, datos personales, reembolsos o cancelaciones, se marcan y nunca se le muestran a la IA: respóndalos usted.',
    notConnected:
      'La bandeja de entrada aún no está conectada. Cuando su buzón reenvíe una copia de sus correos a Resend y el webhook de Resend esté configurado, los correos nuevos aparecerán aquí.',
    empty: 'No hay correos esperando respuesta.',
    from: 'De {name} <{email}>',
    sender_lead: 'Prospecto',
    sender_customer: 'Cliente',
    received: 'Recibido el {date}',
    theirEmail: 'Su correo',
    flagged:
      'Podría tratar de un estudiante, así que la IA no lo leyó. Escriba usted la respuesta.',
    flagged_privacy:
      'Pregunta sobre privacidad o datos personales, así que la IA no lo leyó. Escriba usted la respuesta.',
    flagged_refund:
      'Pregunta sobre un reembolso o una cancelación, así que la IA no lo leyó. Escriba usted la respuesta.',
    waiting:
      'Sin borrador: el asistente no estaba disponible o se agotó el presupuesto de IA de este mes. Escriba su respuesta abajo.',
    drafted: 'Redactado por el asistente. Revíselo antes de enviarlo.',
    language: 'Idioma de la firma',
    subject: 'Asunto',
    reply: 'Su respuesta',
    replyHint: 'Su firma se añade debajo de la respuesta. Las respuestas llegan a su buzón.',
    send: 'Enviar respuesta',
    dismiss: 'Descartar',
    sent: 'Respuesta enviada.',
    failed: 'No se pudo enviar la respuesta. Inténtelo de nuevo en un minuto.',
    emptyBody: 'Escriba una respuesta antes de enviar.',
    closedTitle: 'Respondidos recientemente',
    status_replied: 'Respondido el {date}',
    status_dismissed: 'Descartado el {date}',
  },
  social: {
    nav: 'Marketing',
    title: 'Marketing',
    intro:
      'Cada lunes desde las 8:00 (hora de Puerto Rico) el asistente redacta una publicación para LinkedIn y otra para la comunidad de YouTube sobre los artículos del blog de la semana, en inglés y en español. Solo dice lo que dicen los artículos. Unos 3 centavos por semana.',
    howTo:
      'LinkedIn y YouTube no permiten que las empresas pequeñas publiquen automáticamente: copie una publicación, péguela en la red y luego márquela como publicada.',
    draftNow: 'Redactar ahora',
    started: 'Solicitado. Los borradores aparecerán aquí en unos minutos.',
    overBudget: 'Se agotó el presupuesto de IA de este mes. Los borradores vuelven el próximo mes.',
    drafting: 'El asistente está redactando las publicaciones de esta semana…',
    empty:
      'Aún no hay borradores. Los primeros se escriben el lunes después de las 8:00, o pulse Redactar ahora.',
    week: 'Semana del {date}',
    copy: 'Copiar texto y enlace',
    copied: 'Copiado',
    markPosted: 'Marcar como publicada',
    dismiss: 'Descartar',
    status_pending: 'En espera',
    status_posted: 'Publicada',
    status_dismissed: 'Descartada',
  },
  outreach: {
    waitingCount:
      '{count} prospectos de escuelas, distritos o empresas llevan 3 días o más esperando respuesta.',
    waiting: 'Esperando por usted',
    draft: 'Redactar carta de contacto',
    drafting: 'El asistente está redactando la carta…',
    drafted:
      'Redactada por el asistente a partir de su nombre, organización, puesto y lo que preguntó. Revísela antes de enviarla.',
    failed: 'El asistente no pudo redactar esta carta. Escríbala abajo.',
    letterFor: 'Carta para {name}',
    subject: 'Asunto',
    language: 'Idioma de la firma',
    letter: 'Su carta',
    hint: 'Su firma se añade debajo de la carta. Al enviarla, el prospecto queda como contactado.',
    send: 'Enviar carta',
    dismiss: 'Descartar',
    sentOn: 'Carta enviada el {date}',
    notice_sent: 'Carta enviada.',
    notice_failed: 'No se pudo enviar la carta. Inténtelo de nuevo en un minuto.',
    notice_emptyBody: 'Escriba un asunto y una carta antes de enviar.',
    notice_overBudget:
      'Se agotó el presupuesto de IA de este mes. Escriba la carta usted o inténtelo el próximo mes.',
  },
};
