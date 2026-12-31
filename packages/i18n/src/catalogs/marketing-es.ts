import type { MarketingMessages } from './marketing-types.ts';

// El texto del sitio público en español: páginas de marketing, el chat del sitio y las páginas
// legales. Todo lo que dice debe ser cierto de la app hoy.

export const marketingEs: MarketingMessages = {
  marketing: {
    marketplace: {
      badgeAlt: 'Disponible en Google Workspace Marketplace',
      trademark:
        'Google Workspace Marketplace y el logotipo de Google Workspace Marketplace son marcas comerciales de Google LLC.',
    },
    nav: {
      label: 'Principal',
      demo: 'Demo',
      features: 'Funciones',
      useCases: 'Para quién',
      pricing: 'Precios',
      freeTools: 'Herramientas gratis',
      contact: 'Contacto',
      logIn: 'Entrar',
      startTrial: 'Prueba gratis',
    },
    footer: {
      tagline:
        'El sistema operativo educativo inteligente para maestros, escuelas y familias que educan en casa.',
      product: 'Producto',
      useCases: 'Para quién',
      company: 'Empresa',
      legal: 'Legal y confianza',
      ai: 'Funciones de IA',
      integrations: 'Integraciones',
      enterprise: 'Escuelas y distritos',
      help: 'Ayuda',
      rights: '© {year} TeacherHubPro',
      follow: 'Siga a TeacherHubPro',
      linkedin: 'TeacherHubPro en LinkedIn',
      youtube: 'TeacherHubPro en YouTube',
    },
    testimonials: {
      nancy:
        'TeacherHubPro me ha ayudado a simplificar la planificación de clases, organizar las actividades del salón y reducir el tiempo que dedico a tareas administrativas. Tener estas herramientas en una sola plataforma me permite dedicar más tiempo a enseñar y a atender las necesidades de aprendizaje individuales de mis estudiantes.',
      omayra:
        'TeacherHubPro ofrece herramientas prácticas que hacen más eficientes el manejo del salón y la planificación de la enseñanza. Sus funciones asistidas por IA me ayudan a preparar materiales educativos, fomentar la participación de los estudiantes y manejar con más eficacia mis responsabilidades diarias como docente.',
      johana:
        'Entré a la aplicación. Exploré la parte de generar con IA, hice una clase, escogí estándares, creé una tarea, juego, entre otras. Encontré fácil manejar la aplicación. Generó rápido las tareas, me permitió guardar en formato PDF. Observé que genera notas, informes de puntuaciones, presentaciones. Creo que es una buena aplicación para venderla a las escuelas, puesto que está al día con la modernidad con herramientas de IA.',
    },
    landing: {
      translatedFromSpanish: 'Traducido del español',
      pilotCta: 'Solicite un piloto para su escuela',
      pillarPlanTitle: 'Planificar y crear',
      pillarPlanText:
        'Convierta una oración en una semana de planes, diapositivas y hojas de trabajo, alineados con los estándares que elija.',
      pillarTeachTitle: 'Enseñar y motivar',
      pillarTeachText:
        'Presente en vivo mientras los estudiantes responden desde sus propios dispositivos, use 11 tipos de juegos educativos y tome la asistencia con unos pocos toques.',
      pillarGradeTitle: 'Calificar y comunicar',
      pillarGradeText:
        'Importe una prueba en PDF, confirme las calificaciones que sugiere la IA, imprima boletas de calificaciones y comparta las calificaciones confirmadas con las familias.',
      testimonialsTitle: 'Lo que dicen los maestros',
      translatedNote: 'Traducido del inglés',
      teacherRole: 'Docente',
      metaTitle: 'TeacherHubPro: sistema operativo educativo inteligente',
      metaDescription:
        'Planifique clases, califique, apoye a cada estudiante y colabore con las familias en un sistema operativo educativo inteligente. La IA prepara, usted decide.',
      featuresTitle: 'Todo lo que necesita una semana de clases',
      featuresIntro:
        'Un solo sistema conectado para planificar, enseñar, calificar y comunicarse con las familias.',
      howTitle: 'Cómo funciona',
      how1Title: 'Prepare sus clases',
      how1Text:
        'Cree una clase e importe su lista desde una hoja de cálculo o desde Google Classroom.',
      how2Title: 'Deje que la IA prepare borradores',
      how2Text:
        'Pida un plan semanal, diapositivas, una hoja de trabajo, una prueba o toda una semana de preparación. Todo es un borrador.',
      how3Title: 'Revise y úselo',
      how3Text:
        'Edite lo que quiera; luego enseñe, asigne, califique y comparta. Nada llega a los estudiantes ni a las familias hasta que usted lo apruebe.',
      sourcesTitle: 'IA confiable, respaldada por fuentes',
      sources1Title: 'Respaldada por fuentes confiables',
      sources1Text:
        'Con un clic, una hoja de trabajo recibe enlaces a sitios web confiables y seguros para niños, como NASA, Smithsonian, National Geographic y Khan Academy, que respaldan sus datos.',
      sources2Title: 'Señala lo que no puede confirmar',
      sources2Text:
        'Cualquier afirmación que esos sitios no respalden aparece en una lista para que usted la verifique.',
      sources3Title: 'Usted tiene la última palabra',
      sources3Text: 'Nada llega a los estudiantes hasta que usted lo aprueba.',
      whoTitle: 'Hecho para',
      whoIntro: 'Maestros de aula, familias que educan en casa, tutores y escuelas completas.',
      trustTitle: 'Datos de estudiantes, con cuidado',
      trustIntro: 'Los estudiantes son menores de edad, y la app está hecha pensando en eso.',
      trust1:
        'Estudiantes y familias usan enlaces privados, no cuentas. Los enlaces son aleatorios, se guardan solo como hash y se pueden revocar.',
      trust2:
        'Cada registro pertenece a una escuela, y solo los maestros de esa escuela pueden verlo.',
      trust3:
        'La IA recibe solo lo que una tarea necesita. Los análisis de estudiantes reciben números, nunca un nombre.',
      trust4: 'Las notas y sugerencias de la IA son borradores hasta que un maestro las confirma.',
      trustMore: 'Visite el centro de confianza',
      pricingTitle: 'Precios sencillos',
      pricingIntro: 'Empiece con una prueba gratis de {days} días. No necesita tarjeta.',
      pricingSee: 'Ver todos los planes',
      faqTitle: 'Preguntas',
      faq1Q: '¿Necesito una tarjeta para la prueba?',
      faq1A:
        'No. La prueba le da acceso completo por 7 días; elige un plan solo si quiere continuar.',
      faq2Q: '¿La IA califica por mí?',
      faq2A:
        'Sugiere notas y comentarios para las respuestas abiertas. Usted confirma cada nota antes de que cuente.',
      faq3Q: '¿Qué idiomas tiene?',
      faq3A:
        'TeacherHubPro está disponible por completo en siete idiomas: inglés, español, francés, portugués, alemán, italiano y chino, y la IA escribe en el idioma que usted elija.',
      faq4Q: '¿Funciona con Google Classroom?',
      faq4A:
        'Sí. Puede importar listas, publicar tareas y documentos de Word, enviar presentaciones como Google Slides y crear pruebas de Google Forms.',
      faq5Q: '¿Puede usarlo toda mi escuela?',
      faq5A:
        'Sí. Los planes Escuela y Distrito agregan maestros a una escuela, con páginas de administración e importación masiva.',
      faq6Q: '¿Puedo confiar en lo que escribe la IA?',
      faq6A:
        'Puede comprobarlo. Con un clic, una hoja de trabajo queda respaldada por enlaces a sitios web confiables y seguros para niños que respaldan sus datos, y se señala lo que no confirman. Nada llega a los estudiantes hasta que usted lo aprueba.',
      ctaTitle: 'Pruébelo con sus propias clases',
      ctaText: 'Prepare una clase en minutos y deje que la IA prepare su próxima semana.',
    },
    freeTools: {
      faq1Q: '¿De verdad son gratis estas herramientas?',
      faq1A:
        'Sí. Usa la calculadora de notas, el generador de grupos al azar y el creador de rúbricas tantas veces como quieras, sin cuenta y sin prueba.',
      faq2Q: '¿Guardan lo que escribo?',
      faq2A:
        'No. Cada herramienta funciona en tu navegador, así que los nombres, las notas y el texto de las rúbricas nunca nos llegan. Al cerrar la página se borra, así que imprime o copia lo que quieras conservar.',
      faq3Q: '¿Puedo usarlas con mi clase?',
      faq3A:
        'Sí. Elige nombres o forma grupos en la pizarra, imprime una rúbrica para repartir o calcula una nota ponderada durante una reunión con padres.',
      faq4Q: '¿Qué añade TeacherHubPro?',
      faq4A:
        'El espacio de trabajo completo reúne tus clases, el registro de notas, la asistencia y las boletas, y su IA redacta planes de clase, hojas de trabajo y pruebas para que los revises. Empieza una prueba gratis para conocerlo.',
      metaTitle: 'Herramientas gratis: notas, grupos y rúbricas',
      metaDescription:
        'Herramientas gratis para docentes, sin registro: calculadora de notas ponderadas, grupos al azar, selector de nombres y creador de rúbricas.',
      title: 'Herramientas gratis para docentes',
      intro: 'Úsalas ya, sin crear una cuenta.',
      open: 'Abrir',
      privacy:
        'Todo se queda en tu computadora: nada de lo que escribes aquí se nos envía ni se guarda.',
      more: 'Más herramientas gratis',
      gradeName: 'Calculadora de notas',
      gradeMetaTitle: 'Calculadora de notas ponderadas para maestros: gratis',
      gradeMetaDescription:
        'Calculadora gratis de promedio ponderado: ponga el peso de cada categoría y las notas, y vea el porcentaje final, la letra y el GPA. Todo queda en su equipo.',
      gradeSummary: 'Categorías con su peso; sale el porcentaje final, la letra y el GPA.',
      gradeIntro:
        'Añade cada categoría con su peso y escribe las puntuaciones. La nota final se actualiza mientras escribes.',
      category: 'Categoría {n}',
      name: 'Nombre',
      weight: 'Peso (%)',
      scores: 'Puntuaciones',
      scoresHint: 'Una por línea, como 18/20, 85 o 92%.',
      unread: '{count} no se pudieron leer y no se cuentan.',
      addCategory: 'Añadir categoría',
      removeCategory: 'Quitar categoría',
      result: 'Nota final',
      average: 'Promedio: {percent}%',
      noScores: 'Aún sin puntuaciones',
      letter: 'Letra',
      gpa: 'GPA (escala de 4.0)',
      empty: 'Escribe algunas puntuaciones para ver la nota.',
      weightWarning:
        'Los pesos suman {total}%, no 100%, así que cada categoría cuenta en proporción a su peso.',
      gradeCta:
        'El registro de notas de TeacherHubPro calcula esto para cada estudiante mientras anotas las notas, y llena las boletas.',
      groupName: 'Generador de grupos al azar',
      groupMetaTitle: 'Generador de grupos aleatorios y selector de nombres: gratis',
      groupMetaDescription:
        'Pegue su lista de clase para formar grupos al azar o elegir un estudiante al azar. Gratis, sin registro, y los nombres no salen de su computadora.',
      groupSummary: 'Pega una lista de clase y forma grupos al azar o elige un nombre.',
      groupIntro:
        'Pega los nombres, elige cómo dividirlos y pulsa el botón. Púlsalo otra vez para nuevos grupos.',
      names: 'Nombres',
      namesHint: 'Uno por línea o separados por comas.',
      namesCount: '{count} nombres',
      splitBy: 'Dividir por',
      byCount: 'Número de grupos',
      bySize: 'Personas por grupo',
      howMany: 'Cuántos',
      make: 'Formar grupos',
      group: 'Grupo {n}',
      pick: 'Elegir un nombre',
      picked: 'Elegido: {name}',
      groupCta:
        'En TeacherHubPro tus listas de clase ya están ahí para la asistencia, las notas y los juegos en vivo.',
      rubricName: 'Creador de rúbricas',
      rubricMetaTitle: 'Creador de rúbricas gratis para maestros',
      rubricMetaDescription:
        'Cree una rúbrica de evaluación con sus propios criterios y niveles, y luego imprímala o cópiela en un documento. Gratis, sin registro.',
      rubricSummary: 'Criterios y niveles en una tabla que puedes imprimir o copiar.',
      rubricIntro:
        'Nombra tus criterios y niveles, describe cada casilla y luego imprime o copia la rúbrica.',
      rubricTitle: 'Título de la rúbrica',
      rubricTitleDefault: 'Mi rúbrica',
      print: 'Imprimir',
      copy: 'Copiar como texto',
      copied: 'Copiado.',
      rubricCta:
        'TeacherHubPro redacta rúbricas con IA, las guarda y las usa al calificar ensayos.',
      faqTitle: 'Preguntas frecuentes',
      relatedTitle: 'Más herramientas gratis para maestros',
      gradeFaq1Q: '¿Cómo se calcula una nota ponderada?',
      gradeFaq1A:
        'El promedio de cada categoría es los puntos obtenidos entre los puntos posibles. Cada promedio se multiplica por su peso y el total se divide entre la suma de los pesos. Una categoría sin notas todavía no cuenta, y las demás cuentan en proporción a su peso.',
      gradeFaq2Q: '¿Qué letras y qué GPA usa?',
      gradeFaq2A:
        'A es 90% o más, B 80%, C 70% y D 60%; menos de 60% es F. El GPA está en escala de 4.0: 90% o más es 4.0 y, dentro de cada banda, cada punto cuenta una décima, así que 85% es 3.5.',
      gradeFaq3Q: '¿Los pesos tienen que sumar 100%?',
      gradeFaq3A:
        'No. Si suman más o menos, cada categoría cuenta igual en proporción a su peso, y la calculadora le muestra el total.',
      groupFaq1Q: '¿Cuántos nombres puedo usar?',
      groupFaq1A: 'Hasta 200, uno por línea o separados por comas.',
      groupFaq2Q: '¿Puedo formar grupos de un tamaño fijo?',
      groupFaq2A:
        'Sí. Elija «Personas por grupo» para grupos de cierto tamaño, o «Número de grupos» para dividir la clase en esa cantidad de grupos. Pulse el botón otra vez para una mezcla nueva.',
      groupFaq3Q: '¿Se guardan los nombres en algún sitio?',
      groupFaq3A:
        'No. Los grupos se forman en su navegador; nada de lo que pega se nos envía ni se guarda.',
      rubricFaq1Q: '¿Qué es una rúbrica?',
      rubricFaq1A:
        'Una guía de evaluación: una tabla con los criterios que evalúa en un lado, los niveles de desempeño arriba y una descripción de cada nivel para cada criterio.',
      rubricFaq2Q: '¿Cómo creo una rúbrica aquí?',
      rubricFaq2A:
        'Póngale un título, nombre los criterios y los niveles, y describa cada casilla. Luego pulse Imprimir, o Copiar como texto para pegarla en un documento.',
      rubricFaq3Q: '¿La IA puede escribir la rúbrica por mí?',
      rubricFaq3A:
        'En TeacherHubPro, sí: la IA hace un borrador de la rúbrica y usted lo edita antes de usarlo. Esta herramienta gratis es la versión manual, sin necesidad de cuenta.',
    },
    home: {
      bestValue: 'Mejor valor',
      seeItWork: 'Míralo en acción',
      fullTour: 'Vea el recorrido completo, paso a paso',
      factTrial: 'Prueba gratis de {days} días',
      factNoCard: 'Sin tarjeta de pago',
      factLanguages: '7 idiomas',
      factSources: 'IA respaldada por fuentes confiables',
      demoEyebrow: 'Míralo en acción',
      demoTitle: 'Una frase. Una semana completa.',
      demoIntro:
        'Elige una tarea y mira cómo la hace TeacherHubPro. La IA prepara borradores, y nada llega a los estudiantes ni a las familias hasta que tú lo apruebes.',
      demoLabel: 'Demostración',
      sampleNote: 'Clase de ejemplo, solo para ilustrar.',
      replay: 'Ver de nuevo',
      tabPrep: 'Planificar mi semana',
      tabGrade: 'Calificar un examen',
      tabGame: 'Jugar en vivo',
      tabFamily: 'Informar a las familias',
      prepTitle: 'Agente de preparación',
      prepText:
        'Escribe una frase. Recibes un plan de lunes a viernes, presentaciones, hojas de trabajo, una prueba del viernes y un correo para las familias, listos para revisar.',
      prepRule: 'Todo queda como borrador hasta que lo apruebes.',
      prepPrompt: 'Fracciones para mi clase de 4.º grado, semana del 23 de noviembre',
      prepMon: 'Lun',
      prepTue: 'Mar',
      prepWed: 'Mié',
      prepThu: 'Jue',
      prepFri: 'Vie',
      prepDay1: '¿Qué es una fracción?',
      prepDay2: 'Fracciones en la recta numérica',
      prepDay3: 'Fracciones equivalentes',
      prepDay4: 'Comparar fracciones',
      prepDay5: 'Repaso y prueba',
      prepSlides: '5 presentaciones',
      prepWorksheets: '5 hojas de trabajo',
      prepQuiz: 'Prueba del viernes',
      prepEmail: 'Correo a las familias',
      draft: 'Borrador',
      approved: 'Aprobado',
      prepReview: 'Revisa cada parte, cambia lo que quieras y luego aprueba.',
      prepApprove: 'Aprobar la semana',
      prepDone:
        'Aprobado. Las presentaciones y hojas de trabajo están listas, y el correo a las familias se envió.',
      gradeTitle: 'Calificación con IA',
      gradeText:
        'Los estudiantes responden desde un enlace privado. La IA sugiere una nota y explica por qué, y tú la mantienes o la cambias con un clic.',
      gradeRule: 'Solo las notas que confirmas llegan al registro de notas y a las libretas.',
      gradeQuestionLabel: 'Pregunta 4 · Respuesta corta',
      gradeQuestion: '¿Por qué necesitamos un denominador común antes de sumar 1/3 y 1/4?',
      gradeAnswerLabel: 'Respuesta del estudiante',
      gradeAnswer:
        'Porque las partes son de distinto tamaño, así que no se pueden sumar directamente. Se cambian las dos a doceavos para que coincidan: 4/12 + 3/12 = 7/12.',
      gradeSuggestion: 'Sugerencia de la IA',
      gradeReason1: 'Explica por qué las partes deben coincidir',
      gradeReason2: 'Denominador común y suma correctos',
      gradeReason3: 'Podría mencionar el término «fracciones equivalentes»',
      gradeKeep: 'Mantener {score}',
      gradeChange: 'Cambiar a {score}',
      gradeKept: 'Confirmada por ti · ya está en el registro de notas',
      gradeChanged: 'Cambiada a {score} por ti · ya está en el registro de notas',
      gameTitle: 'Juegos en vivo',
      gameText:
        'Empieza un juego, muestra el PIN y la clase entra desde cualquier teléfono, tableta o computadora. Los puntos se actualizan en vivo.',
      gameRule: 'Los estudiantes entran con un PIN y su nombre. Sin cuentas.',
      gameJoin: 'Entra en teacherhubpro.com/play',
      gameTeam1: 'Equipo Búho',
      gameTeam2: 'Equipo Zorro',
      gameTeam3: 'Equipo Abeja',
      gameQuestion: '¿Cuál es mayor?',
      gameEqual: 'Son iguales',
      gameUnsure: 'No se sabe',
      familyTitle: 'Portal para familias',
      familyText:
        'Cada familia recibe un enlace privado, de solo lectura, con las notas confirmadas y la asistencia.',
      familyRule: 'Las notas que no has confirmado no se muestran.',
      familyPortal: 'Portal para familias · enlace privado',
      familyQuiz: 'Prueba de fracciones',
      familyReading: 'Registro de lectura, semana 3',
      familyScience: 'Proyecto de ciencias',
      familyTest: 'Examen de la unidad',
      familyHidden: 'Se muestra cuando el maestro confirma',
      familyAttendance: 'Asistencia este período',
      prepRow1: 'Plan de clases, de lunes a viernes',
      prepRow2: 'Presentaciones y hojas de trabajo',
      prepRow3: 'Correo a las familias',
      ready: 'Listo',
      waiting: 'Esperando por ti',
      languagesEyebrow: 'Siete idiomas, totalmente traducidos',
      languagesWrites: 'La IA escribe en el idioma que elijas:',
      languagesPick: 'Elige un idioma',
      pauseMotion: 'Pausar animaciones',
      playMotion: 'Reanudar animaciones',
      hello: '¡Hola, clase!',
      sampleTitle: 'Hoja de trabajo de fracciones',
      toolsEyebrow: 'Funciona con lo que ya usas',
      toolsTitle: 'Se adapta a tu día escolar',
      toolsIntro: 'Envía el trabajo a las herramientas que tus estudiantes ya abren.',
      toolsReady: 'Listas para usar',
      pathStep1: 'La IA prepara',
      pathText1: 'Notas, planes y correos a las familias empiezan como borradores.',
      pathStep2: 'Tú revisas',
      pathText2: 'Lo mantienes, lo cambias o lo descartas.',
      pathStep3: 'Tú apruebas',
      pathText3: 'Cada aprobación queda registrada con quién y cuándo.',
      pathStep4: 'Las familias lo ven',
      pathText4: 'Solo las notas confirmadas llegan a las libretas y a los portales.',
      save: 'Ahorra {percent} %',
      stickyText: 'Prueba todas las herramientas gratis por {days} días',
    },
    video: {
      title: 'Conozca TeacherHubPro en dos minutos',
      note: 'Narrado en español, con subtítulos: elija CC en el reproductor.',
      scriptTitle: 'Leer el guion del video',
    },
    feature: {
      lesson_planner: {
        title: 'Planificador de clases',
        text: 'Planes semanales que siguen los estándares que usted elija, preparados por la IA y editados por usted.',
      },
      courses: {
        title: 'Cursos',
        text: 'Cursos completos con unidades, lecciones, imágenes y preguntas de práctica, preparados por la IA y revisados por usted.',
      },
      ai_assistant: {
        title: 'Asistente de IA',
        text: 'Hojas de trabajo, pruebas, resúmenes y actividades en su idioma.',
      },
      presentations: {
        title: 'Presentaciones',
        text: 'Diapositivas preparadas por la IA, para presentar, imprimir o enviar a Google Classroom.',
      },
      gradebook: {
        title: 'Registro de notas y boletas',
        text: 'Categorías con peso, tareas y boletas en PDF con el logo de su escuela.',
      },
      attendance: {
        title: 'Asistencia',
        text: 'Asistencia diaria con tardanzas, ausencias justificadas e informes.',
      },
      assignments: {
        title: 'Pruebas en línea y calificación con IA',
        text: 'Cree preguntas o importe una prueba en PDF; los estudiantes responden desde un enlace; usted confirma las notas sugeridas.',
      },
      games: {
        title: 'Juegos y juegos en vivo',
        text: 'Juegos educativos de muchos tipos y juegos en vivo en clase a los que se entra con un PIN.',
      },
      learning: {
        title: 'Rutas de aprendizaje',
        text: 'Lecciones con preguntas de comprobación preparadas por la IA, asignadas con enlaces privados.',
      },
      interventions: {
        title: 'Apoyo e intervenciones',
        text: 'Vea quién necesita ayuda, apruebe un plan de apoyo y compruebe si funcionó.',
      },
      families: {
        title: 'Portal familiar',
        text: 'Cada familia recibe un enlace privado, solo de lectura, con notas confirmadas y asistencia.',
      },
      command_center: {
        title: 'Centro de mando',
        text: 'Las clases de hoy, lo que falta por calificar, estudiantes que pueden necesitar ayuda y sugerencias.',
      },
      prep_agent: {
        title: 'Agente de preparación',
        text: 'Una oración se convierte en una semana: plan, diapositivas, hojas de trabajo, una prueba del viernes y un correo a las familias para revisar.',
      },
      schools: {
        title: 'Para escuelas',
        text: 'Los administradores gestionan usuarios y roles; importan maestros y estudiantes en bloque.',
      },
    },
    featuresPage: {
      howTitle: 'Cómo funciona',
      pointsTitle: 'Lo que obtiene',
      relatedTitle: 'Funciones relacionadas',
      tourLink: 'Vea cada paso en el recorrido del producto',
      faqTitle: 'Preguntas frecuentes',
      metaTitle: 'Funciones: planes, notas e IA | TeacherHubPro',
      metaDescription:
        'Planificación de clases, herramientas de IA, notas, intervenciones, asistencia y familias, en un sistema operativo educativo inteligente.',
      title: 'Funciones',
      intro: 'Todo funciona en conjunto, desde el primer plan de clase hasta la familia en casa.',
      learnMore: 'Más sobre {feature}',
      allFeatures: 'Todas las funciones',
    },
    included: {
      title: 'Todo incluido',
      intro: 'Todas las funciones que TeacherHubPro tiene hoy, en una sola lista.',
      prepAgent:
        'Agente de preparación: una frase se convierte en una semana de planes, presentaciones, hojas de trabajo, un examen del viernes y un correo para las familias, listos para que los revise',
      planner:
        'Planificador de clases con IA y estándares Common Core, de Puerto Rico y de Texas, las listas disponibles de Washington, Nueva Jersey y Montana, o la de su propia escuela, en formato sencillo o clásico',
      courses:
        'Cursos: cursos completos con unidades y lecciones según sus estándares, con lecturas, imágenes y preguntas de práctica preparadas por la IA, que se comparten con enlaces privados',
      assistant:
        'Asistente de IA para hojas de trabajo, exámenes, resúmenes y actividades, con apoyo para estudiantes de inglés (ESL)',
      presentations:
        'Presentaciones con IA que puede presentar a pantalla completa, imprimir, descargar en PowerPoint o enviar a Google Classroom',
      tests:
        'Exámenes en línea que los estudiantes contestan desde un enlace privado; escriba las preguntas o importe un examen en PDF',
      aiGrading:
        'Corrección con IA de respuestas abiertas, como sugerencias que el maestro confirma',
      gradebook:
        'Registro de notas ponderado y boletas de calificaciones en PDF con el logo de su escuela',
      attendance: 'Asistencia diaria con tardanzas, ausencias justificadas e informes',
      games:
        'Juegos educativos en muchos modos y juegos en vivo a los que los estudiantes entran con un PIN',
      learning:
        'Rutas de aprendizaje: lecciones redactadas por IA con comprobaciones, asignadas con enlaces privados',
      families:
        'Portal familiar: un enlace privado de solo lectura con notas confirmadas y asistencia, además de resúmenes semanales por correo',
      interventions:
        'Apoyo e intervenciones: grupos según el nivel en cada estándar, planes de apoyo preparados por la IA que usted aprueba y pruebas de seguimiento con la puntuación antes y después',
      commandCenter:
        'Centro de mando: las clases de hoy, lo que falta corregir y los estudiantes que pueden necesitar ayuda',
      subPacket: 'Paquetes para maestros sustitutos',
      listen: 'Escuchar: planes y materiales leídos en voz alta',
      google:
        'Integración con Google: inicio de sesión con Google, Google Classroom (importar listas, publicar tareas, documentos Word y presentaciones), exámenes en Google Forms y archivos en su propio Google Drive',
      canva:
        'Canva: abra presentaciones y hojas de trabajo en su propia cuenta de Canva como diseños editables',
      microsoft:
        'Microsoft OneDrive: guarde presentaciones en PowerPoint y hojas de trabajo en Word en su propio OneDrive',
      teams:
        'Microsoft Teams, para escuelas que usan Teams en sus clases: a pedido, importe listas de clase desde una clase de Teams y comparta tareas con ella. El administrador de TI de su escuela aprueba la conexión una sola vez.',
      languages:
        'Siete idiomas: inglés, español, francés, portugués, alemán, italiano y chino; la IA escribe en el idioma que usted elija',
      privacy:
        'Sin cuentas para estudiantes ni familias: enlaces privados guardados solo como hashes, que puede revocar y que caducan; pensado para FERPA y COPPA',
      aiDrafts:
        'La IA sugiere, el maestro decide: notas, análisis y correos a las familias son borradores hasta que usted los aprueba',
      schools:
        'Para escuelas y distritos: páginas de administración, roles e importación masiva de maestros y estudiantes',
      audiences: 'Para maestros, escuelas, tutores y familias que educan en casa',
    },
    features: {
      'prep-agent': {
        faq1Q: '¿Cuánto tarda?',
        faq1A:
          'El agente trabaja en segundo plano y muestra su avance paso a paso: el plan, luego las diapositivas y las hojas de trabajo, la prueba y el correo. La página se actualiza sola, así que puede seguir trabajando.',
        faq2Q: '¿Los borradores pueden tener errores?',
        faq2A:
          'Sí. Los borradores de la IA pueden tener errores; por eso usted lee cada uno antes de publicarlo. Los códigos de los estándares vienen de las listas oficiales, y cada hoja de trabajo puede respaldarse con fuentes confiables en un clic.',
        faq3Q: '¿Qué pasa después de publicar?',
        faq3A:
          'Cada borrador que conservó se guarda en su cuenta, y puede editarlo en su editor habitual, como cualquier cosa que haya creado usted.',
        faq4Q: '¿Y si el agente se detiene antes de terminar?',
        faq4A:
          'Pulse Continuar para seguir donde se quedó, o Intentar de nuevo para empezar el lote otra vez.',
        metaDescription:
          'Escriba una oración sobre la próxima semana y el agente de preparación redacta plan, diapositivas, hojas de trabajo, prueba y correo a las familias.',
        metaTitle: 'Agente de preparación: una semana de clases en una oración',
        title: 'Agente de preparación',
        description:
          'Una oración se convierte en una semana: plan, diapositivas, hojas de trabajo, una prueba del viernes y un correo a las familias para revisar.',
        intro:
          'Escriba una oración sobre la próxima semana. El agente de preparación redacta la semana completa mientras usted hace otra cosa, y nada sale hasta que usted lo apruebe.',
        p1Title: 'Una oración, una semana completa',
        p1Text:
          'Elija la clase, la semana y cuántas lecciones. Diga qué abarca la semana, por ejemplo “Unidad 3 de Historia: la Guerra Civil”, y elija la materia, el grado y el idioma de los borradores.',
        p2Title: 'Todo lo que necesita la semana',
        p2Text:
          'Un plan semanal, diapositivas y una hoja de trabajo para cada lección, una prueba del viernes archivada en la categoría del registro de notas que usted elija y un correo para las familias. Deje fuera lo que no necesite.',
        p3Title: 'Usted aprueba antes de que algo salga',
        p3Text:
          'Marque lo que quiere conservar, lea cada borrador y edite el correo a las familias. Nada se publica ni se envía hasta que usted lo apruebe.',
        p4Title: 'Las familias, en su propio idioma',
        p4Text:
          'La IA puede traducir el correo al idioma de cada familia. Usted revisa cada traducción antes de enviarla; las familias sin traducción reciben su correo tal como lo escribió.',
      },
      games: {
        faq1Q: '¿Los estudiantes necesitan cuentas?',
        faq1A:
          'No. En un juego en vivo entran con un PIN y eligen su nombre de la lista de su clase. Para practicar a su propio ritmo, juegan desde su enlace privado de estudiante.',
        faq2Q: '¿Los juegos pueden contar como notas?',
        faq2A:
          'Sí, si usted quiere. Las rondas que los estudiantes juegan desde su enlace pueden contar como su mejor puntuación, la primera o el promedio, y esas notas esperan a que usted las confirme. Los juegos en vivo son de práctica y nunca se convierten en notas.',
        faq3Q: '¿Los estudiantes pueden jugar en el teléfono?',
        faq3A:
          'Sí. Los juegos funcionan en el navegador de teléfonos, tabletas y computadoras, sin instalar nada.',
        faq4Q: '¿En qué idiomas pueden estar los juegos?',
        faq4A:
          'La IA redacta el contenido de los juegos en el idioma que usted elija: inglés, español, francés, portugués, alemán, italiano o chino.',
        metaDescription:
          'Once modos de juego con una explicación para cada respuesta, seguimiento de estándares y juegos en vivo a los que se entra con un PIN.',
        metaTitle: 'Juegos educativos y juegos en vivo para la clase',
        title: 'Juegos y juegos en vivo',
        description:
          'Juegos educativos de muchos tipos y juegos en vivo en clase a los que los estudiantes entran con un PIN.',
        intro:
          'Convierta cualquier tema en un juego en minutos; luego juéguelo con toda la clase en la pantalla grande o deje que los estudiantes practiquen por su cuenta.',
        p1Title: 'Once modos de juego',
        p1Text:
          'Cuestionario, contrarreloj, verdadero o falso, completa los espacios, tarjetas, emparejar, memoria, sopa de letras, crucigrama, secuencia y clasificar en grupos. Escriba usted las preguntas o deje que la IA las redacte.',
        p2Title: 'Un “porqué” para cada respuesta',
        p2Text:
          'Después de una ronda, los estudiantes ven lo que fallaron, con la respuesta correcta y una breve explicación. La IA puede redactar las explicaciones para que usted las lea y las edite.',
        p3Title: 'Juegos en vivo en la pantalla grande',
        p3Text:
          'Los estudiantes entran con un PIN de 6 dígitos y tocan su nombre en su lista de clase. Responden desde su propio dispositivo, con puntos por rapidez y por rachas, y la pantalla grande muestra cómo respondió la clase.',
        p4Title: 'Cobertura de estándares',
        p4Text:
          'Etiquete las preguntas con estándares y vea cómo le fue a la clase en cada uno, con un clic para volver a enseñar lo que necesita más trabajo.',
      },
      'learning-paths': {
        faq1Q: '¿Las puntuaciones de las comprobaciones van al registro de notas?',
        faq1A:
          'No. Las rutas de aprendizaje son solo de práctica, así que esas puntuaciones nunca llegan al registro de notas.',
        faq2Q: '¿Puedo imprimir una ruta?',
        faq2A: 'Sí. Imprima cualquier ruta, con su clave de respuestas si la desea.',
        faq3Q: '¿Qué se envía a la IA?',
        faq3A:
          'Solo lo que la tarea necesita. Las instrucciones y los trabajos de los estudiantes nunca se guardan en registros, y el análisis de cada estudiante se redacta solo a partir de números.',
        faq4Q: '¿Qué pasa con una ruta anterior?',
        faq4A:
          'Cuando asigna una ruta nueva en una materia, la ruta anterior del estudiante en esa materia se archiva, así que siempre ve la actual.',
        metaDescription:
          'Lecciones breves redactadas por la IA, con comprobaciones, al nivel de cada estudiante, revisadas por el maestro y asignadas con un enlace privado.',
        metaTitle: 'Rutas de aprendizaje personales para cada estudiante',
        title: 'Rutas de aprendizaje',
        description:
          'Lecciones con preguntas de comprobación preparadas por la IA, asignadas a los estudiantes con enlaces privados.',
        intro:
          'Dé a cada estudiante una breve serie de lecciones a su nivel y vea quién podría necesitar ayuda antes de que se refleje en sus notas.',
        p1Title: 'Redactadas para cada estudiante',
        p1Text:
          'Elija un estudiante o toda la clase, la materia, el grado y el número de lecciones. La IA redacta una ruta por estudiante, a su nivel; deje el tema en blanco para continuar desde donde está cada estudiante.',
        p2Title: 'Usted revisa antes de que la vean',
        p2Text:
          'Edite la lectura, el objetivo y cada pregunta de comprobación, y luego asigne la ruta. Aparece en el enlace privado del estudiante solo después de que usted la asigne.',
        p3Title: 'Se adapta a medida que aprenden',
        p3Text:
          'Los estudiantes leen cada lección, responden una comprobación rápida y ven su puntuación. La siguiente ruta se adapta a sus resultados, en cinco niveles por materia.',
        p4Title: 'Análisis de cada estudiante',
        p4Text:
          'La página de cada estudiante reúne notas, asistencia y anotaciones, y un resumen de la IA sugiere próximos pasos para que usted los considere.',
      },
      'command-center': {
        faq1Q: '¿Tengo que configurarlo?',
        faq1A:
          'No. Se llena con sus clases, horarios, asistencia, tareas y planes de clase a medida que usa TeacherHubPro.',
        faq2Q: '¿Quién ve la lista de estudiantes que pueden necesitar ayuda?',
        faq2A: 'Solo aparece en la app del maestro. Los estudiantes y las familias nunca la ven.',
        faq3Q: '¿Qué es Estudiante 360?',
        faq3A:
          'Una página por estudiante con su promedio, asistencia, trabajos pendientes, una línea de tiempo y sus notas privadas.',
        faq4Q: '¿Funciona en el teléfono?',
        faq4A: 'Sí. TeacherHubPro funciona en el navegador de teléfonos, tabletas y computadoras.',
        metaDescription:
          'Las clases de hoy, la asistencia, lo que falta por calificar, los estudiantes que pueden necesitar ayuda y las lecciones de la semana en un solo panel.',
        metaTitle: 'Centro de mando: su día de clases en una sola pantalla',
        title: 'Centro de mando',
        description:
          'Las clases de hoy, lo que falta por calificar, estudiantes que pueden necesitar ayuda y sugerencias.',
        intro:
          'Las clases de hoy, la asistencia, lo que falta por calificar, los estudiantes que podrían necesitar ayuda y sus próximas clases, juntos en una sola pantalla.',
        p1Title: 'Las clases de hoy',
        p1Text:
          'Cada clase que se reúne hoy, con su período, su número de estudiantes y si ya se tomó la asistencia, además de un botón para tomarla.',
        p2Title: 'Lo que falta por calificar',
        p2Text:
          'Trabajos entregados que esperan por usted, tareas sin nota y lo que está atrasado, cada cosa a un clic.',
        p3Title: 'Estudiantes que pueden necesitar ayuda',
        p3Text:
          'Una lista basada en notas bajas y reprobadas, trabajos pendientes, ausencias y tardanzas, para que pueda intervenir a tiempo. Es una señal para usted, nunca una etiqueta que vean los estudiantes o las familias.',
        p4Title: 'Sugerencias y lo que viene',
        p4Text:
          'Sugerencias marcadas como urgentes, pronto o cuando pueda, sus lecciones de los próximos 7 días y un aviso cuando una preparación semanal está lista para revisar.',
      },
      'online-tests': {
        faq1Q: '¿Los estudiantes ven la nota que sugiere la IA?',
        faq1A:
          'No. Una sugerencia sigue siendo un borrador hasta que usted la confirma o la cambia. Solo las notas confirmadas llegan al registro de notas, a las boletas y a las familias.',
        faq2Q: '¿Se guarda el PDF que subo?',
        faq2A: 'No. El PDF se borra en cuanto se leen sus preguntas.',
        faq3Q: '¿Y si un estudiante comparte su enlace?',
        faq3A:
          'Desactive el enlace o reemplácelo por uno nuevo. El enlace anterior deja de funcionar de inmediato.',
        faq4Q: '¿Se envía el trabajo de los estudiantes a la IA?',
        faq4A:
          'Solo lo que la calificación necesita. Los nombres de los estudiantes no se envían cuando no hacen falta, y las instrucciones y los trabajos de los estudiantes no se guardan en registros.',
        metaDescription:
          'Convierta una prueba en PDF en una tarea en línea, compártala con enlaces privados para estudiantes y confirme las notas que sugiere la IA.',
        metaTitle: 'Pruebas en línea con sugerencias de calificación de IA',
        title: 'Pruebas en línea y calificación con IA',
        description:
          'Cree preguntas o importe una prueba en PDF; los estudiantes responden desde un enlace; usted confirma las notas sugeridas por la IA.',
        intro:
          'Convierta la prueba que ya tiene en una tarea en línea y dedique su tiempo de calificación a las respuestas que realmente lo necesitan.',
        p1Title: 'De PDF a prueba en línea',
        p1Text:
          'Suba una hoja de trabajo o una prueba en PDF. La IA pasa sus preguntas a un editor donde usted revisa cada una antes de guardar. O escriba usted mismo las preguntas.',
        p2Title: 'Enlaces privados para estudiantes',
        p2Text:
          'Cada estudiante recibe un enlace privado, sin cuentas ni contraseñas. Cada respuesta queda vinculada al estudiante correcto de su lista, y puede reemplazar o desactivar un enlace en cualquier momento.',
        p3Title: 'Cualquier dispositivo, en voz alta',
        p3Text:
          'Los estudiantes responden desde un teléfono, una tableta o una computadora y entregan. Las preguntas pueden leerse en voz alta para los estudiantes que aprenden mejor escuchando.',
        p4Title: 'La IA sugiere, usted decide',
        p4Text:
          'Las preguntas de selección se califican solas. Para las respuestas escritas, la IA sugiere una puntuación y comentarios, y nada cuenta hasta que usted lo confirme o lo cambie.',
      },
      interventions: {
        faq1Q: '¿Cómo sabe quién necesita ayuda?',
        faq1A:
          'Con reglas fijas, no con IA. Añada estándares a sus preguntas y confirme las notas. Las asignaciones más recientes de un estándar deciden cada nivel: 80 % o más es dominado, de 70 a 79 % necesita práctica y menos de 70 % necesita volver a enseñarse.',
        faq2Q: '¿Ve la IA los nombres de mis estudiantes?',
        faq2A:
          'No. Para preparar un plan de apoyo ve el estándar, el tamaño del grupo, su rango de puntuación, las preguntas que más falló y las áreas en las que alguien tiene apoyos, nunca los nombres.',
        faq3Q: '¿Y si no hay suficiente información sobre un estudiante?',
        faq3A:
          'El estudiante aparece como sin evidencia suficiente hasta que usted confirme más notas de ese estándar. TeacherHubPro nunca adivina un nivel.',
        faq4Q: '¿TeacherHubPro diagnostica a los estudiantes?',
        faq4A:
          'No. Usted elige lo que ayuda a un estudiante y anota lo que observa. Nunca da un diagnóstico ni una etiqueta, y cada decisión es suya.',
        metaDescription:
          'Vea quién necesita ayuda en cada estándar, apruebe un plan de apoyo preparado por la IA y compare la puntuación antes y después para ver si funcionó.',
        metaTitle: 'Intervenciones y planes de apoyo para estudiantes',
        title: 'Apoyo e intervenciones',
        description:
          'Grupos por nivel, planes de apoyo que usted aprueba y una prueba que muestra si funcionaron.',
        intro:
          'Vea qué estudiantes necesitan ayuda, actúe con un plan que usted aprueba y compruebe si funcionó.',
        p1Title: 'Vea quién necesita qué',
        p1Text:
          'Las notas confirmadas agrupan la clase en cada estándar: apoyo focalizado, refuerzo o enriquecimiento, con la evidencia de cada nivel.',
        p2Title: 'Un plan listo para usar',
        p2Text:
          'La IA prepara una meta, una estrategia y actividades con su tiempo para el grupo. Usted lo edita y aprueba, y luego crea su hoja de trabajo, prueba o juego.',
        p3Title: 'Apoyos, no etiquetas',
        p3Text:
          'Active las herramientas que un estudiante necesita, como letras fáciles de leer, una pregunta a la vez y lectura en voz alta, o dé una versión adaptada de una asignación o un juego.',
        p4Title: 'Compruebe si funcionó',
        p4Text:
          'Elija una prueba de seguimiento para comparar la puntuación de cada estudiante antes y después del plan, y anote el resultado.',
      },
      'family-portal': {
        faq1Q: '¿Las familias necesitan una cuenta?',
        faq1A:
          'No. Cada familia recibe un enlace privado, y usted puede reemplazarlo o desactivarlo en cualquier momento.',
        faq2Q: '¿En qué idiomas está el portal?',
        faq2A:
          'Inglés, español, francés, portugués, alemán, italiano y chino. Los anuncios y los resúmenes semanales también pueden enviarse por correo a cada familia en su idioma.',
        faq3Q: '¿Las familias pueden ver las notas que sugirió la IA?',
        faq3A: 'No. Las familias solo ven las notas que usted confirmó.',
        faq4Q: '¿Puedo imprimir quién puede recoger a un niño?',
        faq4A:
          'Sí. Guarde los padres y contactos de emergencia de cada niño e imprima la lista de recogida. Las familias revisan la suya en el portal, con los números de teléfono parcialmente ocultos.',
        metaDescription:
          'Las familias ven notas confirmadas, asistencia, noticias de la escuela, formularios y mensajes con un enlace privado, sin necesidad de cuenta.',
        metaTitle: 'Portal para padres: notas, asistencia y noticias',
        title: 'Portal familiar',
        description:
          'Cada familia recibe un enlace privado, solo de lectura, con notas confirmadas y asistencia.',
        intro:
          'Haga a las familias parte del aprendizaje: notas confirmadas, noticias de la escuela, mensajes e ideas para probar en casa, en su propio idioma y sin cuentas.',
        p1Title: 'Notas y asistencia',
        p1Text:
          'Cada familia ve las notas confirmadas y la asistencia de su hijo. Las notas sugeridas por la IA nunca aparecen hasta que usted las confirma.',
        p2Title: 'Las noticias de la escuela, en un solo lugar',
        p2Text:
          'Anuncios, el calendario escolar de los próximos 90 días, el menú del comedor con notas sobre alergias, y formularios y permisos, todo en el portal.',
        p3Title: 'Firmas y consentimiento',
        p3Text:
          'Las familias firman formularios, permisos y boletas desde su teléfono escribiendo su nombre. Usted ve quién respondió, envía un recordatorio a los demás y descarga el registro.',
        p4Title: 'Mensajes con el maestro',
        p4Text:
          'Las familias escriben al maestro de su hijo desde el portal y el maestro responde en la app. Los correos solo avisan que hay un mensaje esperando, nunca lo que dice.',
      },
      courses: {
        faq1Q: '¿Puedo usar mis propios estándares?',
        faq1A:
          'Sí. Elija la lista de estándares del curso, incluida la de su propia escuela. La IA usa solo códigos reales de esa lista.',
        faq2Q: '¿Las preguntas de práctica cuentan como nota?',
        faq2A:
          'No. Son solo práctica, y los estudiantes ven las respuestas correctas después de terminar la lección.',
        faq3Q: '¿Cuántas imágenes puede crear la IA?',
        faq3A:
          'Hasta 30 ilustraciones por maestro cada mes. Los diagramas y sus propias imágenes no tienen límite mensual.',
        faq4Q: '¿Puedo volver a usar un curso el próximo año?',
        faq4A: 'Sí. Copie el curso para otra clase u otro año y cambie lo que quiera.',
        metaDescription:
          'Cree un curso completo con un solo título: la IA prepara unidades, lecciones, imágenes y preguntas de práctica según sus estándares, y usted revisa todo.',
        metaTitle: 'Creador de cursos con IA para maestros',
        title: 'Cursos',
        description:
          'Cursos completos con imágenes y preguntas de práctica, compartidos con un enlace privado.',
        intro:
          'Cree un curso completo con un solo título. La IA sugiere las unidades y lecciones, y usted decide qué ven los estudiantes.',
        p1Title: 'Un curso completo con un título',
        p1Text:
          'Escriba un título y elija la materia y el grado. La IA sugiere las unidades y lecciones con estándares de su lista, o usted escribe las suyas.',
        p2Title: 'Lecciones con imágenes y práctica',
        p2Text:
          'La IA escribe la lectura, una ilustración y preguntas de práctica. También puede dibujar un diagrama, subir su propia imagen y añadir sus presentaciones, asignaciones y juegos.',
        p3Title: 'Usted la revisa primero',
        p3Text:
          'Una lección escrita por la IA queda oculta hasta que usted diga que está lista. Añada fuentes confiables con un clic, o las suyas.',
        p4Title: 'Vea quién terminó',
        p4Text:
          'Los estudiantes abren el curso con un enlace privado y avanzan lección por lección. Usted ve quién terminó cada una y quién puede necesitar ayuda.',
      },
      'lesson-planning': {
        faq1Q: '¿Qué estándares puedo usar?',
        faq1A:
          'Common Core, Puerto Rico y Texas. También inglés, matemáticas y estudios sociales de Washington; inglés y matemáticas de Nueva Jersey; y estudios sociales e informática de Montana. En cualquier otro estado, use Common Core o añada la lista de su propia escuela. Los códigos vienen de las listas oficiales, y la IA nunca inventa uno.',
        faq2Q: '¿Puedo imprimir mis planes?',
        faq2A:
          'Sí. Elija un formato de plan sencillo o clásico y luego imprímalo o guárdelo como PDF. También puede guardar sus propias plantillas y duplicar una semana.',
        faq3Q: '¿Y si no me gusta el borrador de la IA?',
        faq3A:
          'Cambie cualquier parte, pida un borrador nuevo o escriba el plan usted mismo. Nada se guarda hasta que usted lo guarde.',
        faq4Q: '¿Puede planificar toda una semana por mí?',
        faq4A:
          'Sí. El agente de preparación convierte una frase sobre la próxima semana en planes, diapositivas, hojas de trabajo, una prueba del viernes y un correo para las familias, todo como borradores para que usted los revise.',
        metaDescription:
          'Planes semanales con estándares Common Core, de Puerto Rico, Texas, Washington, Nueva Jersey o Montana, preparados por la IA y editados por usted.',
        metaTitle: 'Planificador de clases con IA y estándares',
        title: 'Planificación de clases',
        description:
          'Planes semanales con estándares Common Core, de Puerto Rico, Texas, Washington, Nueva Jersey o Montana, preparados por la IA y editados por usted.',
        intro:
          'Planifique una semana en minutos, siga sus estándares y vea todo el año en un mapa: planificado, enseñado, evaluado y aprendido.',
        p1Title: 'Planes semanales y de inglés conversacional',
        p1Text:
          'Objetivos, destrezas, estándares y actividades día a día, en el formato que los maestros ya usan.',
        p2Title: 'La IA prepara, usted decide',
        p2Text:
          'Pida un borrador para su materia, grado y tema; no se guarda nada hasta que usted lo edite y lo guarde.',
        p3Title: 'Códigos de estándares reales',
        p3Text:
          'Los códigos salen de la lista oficial que usted elija o de la lista de su propia escuela. Se comprueban, nunca se inventan.',
        p4Title: 'Plantillas, carpetas e impresión',
        p4Text:
          'Guarde plantillas, organice planes en carpetas, duplique una semana, vea un calendario e imprima o guarde en PDF.',
      },
      gradebook: {
        faq1Q: '¿Puedo usar las categorías de calificación de mi escuela?',
        faq1A:
          'Sí. Defina sus propias categorías y pesos para cada clase, o empiece con las categorías estándar. Los promedios siguen esos pesos.',
        faq2Q: '¿Qué ven las familias?',
        faq2A:
          'Solo las notas que usted confirmó. Las notas que sugiere la IA siguen como borradores hasta que usted las aprueba, así que nunca llegan a las boletas ni a los enlaces de las familias.',
        faq3Q: '¿Qué incluye una boleta?',
        faq3A:
          'Las notas de cada estudiante en el semestre, con el logo de su escuela y sus comentarios, en un PDF que puede imprimir o compartir.',
        faq4Q: '¿Funciona con exámenes en línea?',
        faq4A:
          'Sí. Las preguntas cerradas se califican solas, la IA sugiere puntuaciones para las respuestas abiertas y las notas que usted confirma pasan al registro de notas.',
        metaDescription:
          'Un registro de notas con categorías ponderadas y tareas que convierte las notas confirmadas por el maestro en boletas en PDF para cada estudiante.',
        metaTitle: 'Registro de notas y boletas para maestros',
        title: 'Registro de notas y boletas',
        description: 'Categorías con peso, tareas, notas y boletas en PDF.',
        intro:
          'Notas que se calculan como su escuela las cuenta y que muestran cómo progresa cada estudiante en cada estándar que evalúa.',
        p1Title: 'Categorías con peso',
        p1Text: 'Defina categorías y pesos por clase, o empiece con las categorías estándar.',
        p2Title: 'Puntos y promedios reales',
        p2Text:
          'Cada tarea tiene su propio máximo, y los promedios usan el peso de cada categoría.',
        p3Title: 'Boletas',
        p3Text: 'Boletas en PDF por semestre, con el logo de su escuela y comentarios del maestro.',
        p4Title: 'Solo notas confirmadas',
        p4Text:
          'Las notas sugeridas por la IA son borradores; las boletas y las familias ven solo las notas que usted confirmó.',
      },
      attendance: {
        faq1Q: '¿Cuánto tarda tomar la asistencia?',
        faq1A:
          'Unos segundos. Todos empiezan como presentes, así que solo marca quién está ausente, llegó tarde o tiene excusa, con los minutos de tardanza y una nota si hace falta.',
        faq2Q: '¿Puedo corregir un error después de enviarla?',
        faq2A:
          'Sí. Un día enviado queda bloqueado para que no se cambie por accidente. Ábralo de nuevo, corríjalo y envíelo otra vez.',
        faq3Q: '¿Una tardanza cuenta como ausencia?',
        faq3A:
          'No. Una tardanza cuenta como presente en la tasa de asistencia, y el informe de cada estudiante muestra las tardanzas y las ausencias por separado.',
        faq4Q: '¿Las familias pueden ver la asistencia?',
        faq4A:
          'Sí. El enlace privado del portal familiar muestra la asistencia de su hijo junto con las notas que usted confirmó.',
        metaDescription:
          'Asistencia diaria con presente, ausente, tardanza y ausencia justificada, e informes.',
        metaTitle: 'Control de asistencia diaria para maestros',
        title: 'Asistencia',
        description:
          'Asistencia diaria con presente, ausente, tardanza y ausencia justificada, e informes.',
        intro: 'Tome asistencia en segundos y vea los patrones con el tiempo.',
        p1Title: 'Hoja diaria rápida',
        p1Text:
          'Todos empiezan como presentes; marque a los demás, con minutos de tardanza y notas.',
        p2Title: 'Enviar y reabrir',
        p2Text: 'Un día enviado queda bloqueado hasta que usted lo reabra.',
        p3Title: 'Informes',
        p3Text:
          'Los totales y el porcentaje de asistencia de cada estudiante en los días que elija.',
        p4Title: 'Alimenta el centro de mando',
        p4Text:
          'Las ausencias y tardanzas cuentan para la lista de estudiantes en riesgo de su panel.',
      },
      'ai-tools': {
        faq1Q: '¿Qué puede crear la IA?',
        faq1A:
          'Hojas de trabajo, pruebas, resúmenes de temas, actividades, planes de clase, diapositivas, contenido para juegos y lecciones de rutas de aprendizaje, en el idioma que usted elija.',
        faq2Q: '¿La IA califica a mis estudiantes?',
        faq2A:
          'No. Sugiere una puntuación y comentarios para las respuestas abiertas. Usted confirma o cambia cada una, y solo cuentan las notas confirmadas.',
        faq3Q: '¿Se envía información de los estudiantes a la IA?',
        faq3A:
          'Solo lo que la tarea necesita. Los nombres de los estudiantes no se envían cuando no hacen falta, y las instrucciones y los trabajos de los estudiantes no se guardan en registros.',
        faq4Q: '¿Puede convertir mi examen en papel en un examen en línea?',
        faq4A:
          'Sí. Suba el examen en PDF. La IA lo divide en preguntas que usted revisa antes de que las vean los estudiantes, y el PDF se borra una vez leído.',
        metaDescription:
          'Hojas de trabajo, pruebas, resúmenes, actividades, diapositivas, juegos y sugerencias de calificación.',
        metaTitle: 'Herramientas de IA para fichas, pruebas y diapositivas',
        title: 'Herramientas de IA',
        description:
          'Hojas de trabajo, pruebas, resúmenes, actividades, diapositivas, juegos y sugerencias de calificación.',
        intro:
          'Una IA que parte de su tema, su grado y sus estándares, y le deja todas las decisiones a usted.',
        p1Title: 'Asistente de IA',
        p1Text:
          'Hojas de trabajo, pruebas, resúmenes, actividades y planes de clase en el idioma que elija. Respalde cualquier hoja de trabajo con fuentes confiables en un clic.',
        p2Title: 'De PDF a prueba en línea',
        p2Text:
          'Suba una prueba en PDF; la IA la divide en preguntas que usted revisa antes de que las vean los estudiantes.',
        p3Title: 'Sugerencias de calificación',
        p3Text:
          'La IA sugiere notas y comentarios para las respuestas abiertas; usted confirma o cambia cada una.',
        p4Title: 'Escuchar',
        p4Text:
          'Haga que el texto se lea en voz alta para los estudiantes que aprenden mejor escuchando.',
      },
      presentations: {
        faq1Q: '¿Puedo editar las diapositivas que crea la IA?',
        faq1A:
          'Sí. Cambie cualquier texto, elija diseños de título, contenido, dos columnas o cita, y añada temas, emojis y transiciones.',
        faq2Q: '¿Puedo usarlas en Google Slides, Canva o PowerPoint?',
        faq2A:
          'Envíe una presentación a un curso de Google Classroom como Google Slides, ábrala en su propia cuenta de Canva como diseño editable o guárdela en OneDrive como PowerPoint.',
        faq3Q: '¿Puedo presentar desde TeacherHubPro?',
        faq3A:
          'Sí. Presente a pantalla completa en el navegador, presente en vivo mientras los estudiantes responden desde sus propios dispositivos, o imprima una diapositiva por página.',
        faq4Q: '¿En qué idiomas pueden estar las diapositivas?',
        faq4A:
          'La IA escribe las diapositivas en el idioma que usted elija: inglés, español, francés, portugués, alemán, italiano o chino.',
        metaDescription:
          'Diapositivas preparadas por la IA, editadas, presentadas, impresas o enviadas a Google Classroom.',
        metaTitle: 'Presentaciones y diapositivas con IA para clases',
        title: 'Presentaciones',
        description:
          'Diapositivas preparadas por la IA, editadas, presentadas, impresas o enviadas a Google Classroom.',
        intro: 'Prepare las diapositivas de la clase de mañana en pocos minutos.',
        p1Title: 'Preparadas por la IA o desde cero',
        p1Text: 'Indique un tema, materia y grado, o empiece con una presentación en blanco.',
        p2Title: 'Diseños y temas',
        p2Text: 'Diseños de título, contenido, dos columnas y cita, emojis, temas y transiciones.',
        p3Title: 'Presente en vivo; los estudiantes responden',
        p3Text:
          'Presente a pantalla completa mientras los estudiantes entran con un PIN y responden encuestas, nubes de palabras, comprobaciones rápidas y dibujos desde sus propios dispositivos. Después, la IA puede redactar un resumen de lo que la clase no entendió.',
        p4Title: 'Google Slides en Classroom',
        p4Text:
          'Envíe una presentación a un curso de Google Classroom como Google Slides que los estudiantes pueden ver.',
      },
      workflow: {
        faq1Q: '¿Cómo añado a mis estudiantes?',
        faq1A:
          'Importe una lista desde un archivo CSV o desde Google Classroom y luego defina el horario de cada clase.',
        faq2Q: '¿Qué es el Centro de mando?',
        faq2A:
          'Su panel diario: las clases de hoy, lo que falta por calificar, los estudiantes que pueden necesitar ayuda y las próximas clases.',
        faq3Q: '¿Qué es Estudiante 360?',
        faq3A:
          'Una página por estudiante con su promedio, asistencia, trabajos pendientes, una línea de tiempo y sus notas privadas.',
        faq4Q: '¿Qué hace el agente de preparación?',
        faq4A:
          'Usted escribe una frase sobre la próxima semana. El agente prepara planes, diapositivas, hojas de trabajo, una prueba del viernes y un correo para las familias, y nada se publica hasta que usted lo revisa. Cada hoja de trabajo puede respaldarse con fuentes confiables en un clic.',
        metaDescription:
          'Clases, listas, un panel diario, Estudiante 360 y el agente de preparación.',
        metaTitle: 'Un flujo pensado para maestros',
        title: 'Un flujo pensado para maestros',
        description: 'Clases, listas, un panel diario, Estudiante 360 y el agente de preparación.',
        intro: 'Menos clics, más enseñanza.',
        p1Title: 'Clases y listas',
        p1Text: 'Clases con horario, y listas desde un archivo CSV o desde Google Classroom.',
        p2Title: 'Centro de mando',
        p2Text:
          'Las clases de hoy, lo que falta por calificar, estudiantes que pueden necesitar ayuda y las próximas lecciones.',
        p3Title: 'Estudiante 360',
        p3Text:
          'El promedio, la asistencia, el trabajo pendiente, una línea de tiempo y sus notas privadas de un estudiante.',
        p4Title: 'Agente de preparación',
        p4Text:
          'Escriba una oración sobre la próxima semana y revise una semana completa de borradores antes de publicar.',
      },
    },
    ai: {
      metaTitle: 'Funciones de IA | TeacherHubPro',
      metaDescription:
        'Qué prepara la IA de TeacherHubPro, qué recibe y por qué el maestro siempre decide.',
      title: 'Una IA que prepara, maestros que deciden',
      intro:
        'Cada función de IA de TeacherHubPro prepara un borrador. Usted lo revisa, lo edita y lo aprueba antes de que llegue a estudiantes o familias.',
      listTitle: 'Lo que la IA puede preparar',
      planner: 'Planes semanales con códigos de los estándares que usted elija',
      assistant: 'Hojas de trabajo, pruebas, resúmenes y actividades',
      slides: 'Diapositivas de presentaciones',
      extractor: 'Preguntas de una prueba en línea a partir de un PDF',
      grader: 'Notas y comentarios sugeridos para respuestas abiertas',
      games: 'El contenido de cada tipo de juego',
      paths: 'Lecciones de rutas de aprendizaje con preguntas de comprobación',
      insight: 'Un breve análisis de las tendencias de un estudiante, solo a partir de números',
      prep: 'Una semana de planes, diapositivas, hojas de trabajo, una prueba y un correo a las familias',
      principlesTitle: 'Cómo usamos la IA',
      principle1: 'Lo que hace la IA es siempre un borrador hasta que un maestro lo aprueba.',
      principle2:
        'La IA recibe solo los datos que necesita una tarea; los nombres de los estudiantes no se envían cuando no hacen falta.',
      principle3:
        'Las instrucciones, el trabajo de los estudiantes y los datos personales no se guardan en los registros.',
      principle4: 'La IA escribe en el idioma que el maestro elige.',
      principle5:
        'Respaldada por fuentes: las hojas de trabajo del Asistente de IA y del Agente de preparación pueden mostrar enlaces a sitios web confiables y seguros para niños que respaldan sus datos, y señalar cualquier afirmación que esos sitios no confirmen.',
      governance: 'Lea nuestra página de gobernanza de la IA',
    },
    useCasesPage: {
      faqTitle: 'Preguntas frecuentes',
      faq1Q: '¿Qué plan debo elegir?',
      faq1A:
        'Un maestro, tutor o familia que educa en casa usa el plan Individual. Las escuelas eligen el plan Escuela desde 10 maestros, y los distritos el plan Distrito desde 100. Todos los planes incluyen todas las funciones.',
      faq2Q: '¿Los estudiantes o los padres necesitan cuentas?',
      faq2A:
        'No. Los estudiantes abren su trabajo desde enlaces privados, y las familias reciben un enlace al portal de solo lectura.',
      faq3Q: '¿Puedo probarlo antes de registrarme?',
      faq3A:
        'Sí. Abra una escuela de muestra con una clase inventada durante 24 horas, sin registrarse, o empiece una prueba gratis sin tarjeta.',
      faq4Q: '¿Qué idiomas admite?',
      faq4A:
        'Inglés, español, francés, portugués, alemán, italiano y chino, totalmente traducidos, y la IA escribe en el idioma que usted elija.',
      metaDescription:
        'Cómo usan TeacherHubPro los maestros de aula, las familias que educan en casa, los tutores y las escuelas para planificar, evaluar y compartir el progreso.',
      metaTitle: 'Para quién es TeacherHubPro: maestros, escuelas y familias',
      title: 'Para quién',
      intro: 'TeacherHubPro para su forma de enseñar.',
    },
    // Courses, as the homeschool page shows them.
    homeCourses: {
      cardTitle: 'Cursos con imágenes',
      cardText:
        'Un curso completo para su hijo o hija: la IA escribe las lecciones con imágenes y preguntas de práctica, y usted decide qué ve.',
      title: 'Un curso completo para su familia, listo para enseñar',
      intro:
        'Elija un tema y el grado. La IA crea el curso con estándares, imágenes y preguntas de práctica, y usted revisa cada lección.',
      faqQ: '¿Puedo crear un curso completo para mis hijos?',
      faqA: 'Sí. Escriba un título, elija la materia y el grado, y la IA sugiere las unidades y lecciones. Escribe cada lección con una ilustración y preguntas de práctica. Usted puede cambiar todo, usar sus propias imágenes, añadir fuentes y ver qué lecciones terminaron sus hijos.',
    },
    useCases: {
      'classroom-teachers': {
        faq1Q: '¿Mis estudiantes necesitan cuentas?',
        faq1A:
          'No. Los estudiantes abren su trabajo desde un enlace privado, y las familias reciben un enlace al portal de solo lectura. Los enlaces se guardan solo como hashes, vencen y se pueden revocar.',
        faq2Q: '¿Funciona con Google Classroom?',
        faq2A:
          'Sí. Importe listas desde Google Classroom y envíe presentaciones a un curso como Google Slides.',
        faq3Q: '¿Puedo crear juegos de repaso?',
        faq3A:
          'Sí. Juegos educativos en muchos modos y juegos en vivo para la clase a los que los estudiantes se unen con un PIN.',
        faq4Q: '¿Qué plan necesito?',
        faq4A:
          'Un maestro usa el plan Individual, mensual o anual. Todos los planes incluyen todas las funciones, y la prueba gratis no necesita tarjeta.',
        metaDescription:
          'Planes de clase, asistencia, registro de notas con boletas, calificación con borradores de IA que usted confirma y enlaces para las familias, todo en un lugar.',
        metaTitle: 'TeacherHubPro para maestros de aula',
        title: 'Maestros de aula',
        description: 'Planes, asistencia, notas y familias para maestros de aula.',
        intro: 'Termine la planificación y el papeleo, y dedique su energía a enseñar.',
        n1Title: 'Planifique más rápido',
        n1Text:
          'Planes semanales, diapositivas y hojas de trabajo preparados por la IA, listos para ajustar.',
        n2Title: 'Califique con menos esfuerzo',
        n2Text:
          'Pruebas en línea desde un enlace, puntuación automática de preguntas cerradas y sugerencias de la IA para las abiertas.',
        n3Title: 'Mantenga informadas a las familias',
        n3Text: 'Los enlaces familiares privados muestran notas confirmadas y asistencia.',
      },
      homeschool: {
        faq1Q: '¿Puedo llevar los registros de mi educación en casa?',
        faq1A:
          'Sí. La asistencia, las notas y las boletas en PDF quedan en un solo lugar, listas para imprimir o compartir.',
        faq2Q: '¿Mis hijos necesitan cuentas?',
        faq2A:
          'No. Abren cursos, lecciones, juegos y rutas de aprendizaje desde un enlace privado que usted puede revocar.',
        faq3Q: '¿Puedo enseñar más de un grado?',
        faq3A:
          'Sí. Cree una clase para cada hijo o materia y pida a la IA planes y materiales para cada grado.',
        faq4Q: '¿Qué es una ruta de aprendizaje?',
        faq4A:
          'Una serie de lecciones cortas con comprobaciones, preparadas por la IA y revisadas por usted antes de que su hijo empiece.',
        metaDescription:
          'El sistema operativo educativo inteligente para educar en casa: cursos con imágenes, planes de clase, asistencia, notas y progreso, todo conectado.',
        metaTitle: 'TeacherHubPro para la educación en casa',
        title: 'Educación en casa',
        description:
          'Planes, cursos con imágenes, registros y progreso para familias que educan en casa.',
        intro:
          'El sistema operativo educativo inteligente para educar en casa: cursos, planes, registros y progreso, todo conectado.',
        n1Title: 'Un plan para cada semana',
        n1Text: 'Planes semanales para cada materia y grado, con los estándares que usted elija.',
        n2Title: 'Registros que puede mostrar',
        n2Text: 'Asistencia, notas y boletas en un solo lugar.',
        n3Title: 'Aprender a su ritmo',
        n3Text:
          'Rutas de aprendizaje y juegos preparados por la IA que sus hijos abren desde un enlace privado.',
      },
      tutors: {
        faq1Q: '¿Puedo preparar materiales de cualquier materia?',
        faq1A:
          'Sí. Pida hojas de trabajo, pruebas o diapositivas por tema, materia y nivel, en el idioma en que aprende su estudiante.',
        faq2Q: '¿Cómo practican los estudiantes entre sesiones?',
        faq2A:
          'Envíe un enlace privado a un examen, un juego o una ruta de aprendizaje. Los estudiantes no necesitan cuenta, y usted ve sus resultados.',
        faq3Q: '¿Cómo ven los padres el progreso?',
        faq3A:
          'Comparta un enlace familiar de solo lectura que muestra solo los resultados que usted confirmó.',
        faq4Q: '¿Qué plan le conviene a un tutor?',
        faq4A:
          'El plan Individual cubre a un tutor con todas las funciones, mensual o anual, después de una prueba gratis sin tarjeta.',
        metaDescription:
          'Cree hojas de trabajo, pruebas y juegos con IA, comparta práctica con sus estudiantes por enlace, sin cuentas, y siga el progreso de cada uno.',
        metaTitle: 'Materiales y práctica para tutores',
        title: 'Tutores',
        description: 'Materiales, práctica y progreso para tutores.',
        intro: 'Prepare sus sesiones rápido y muestre el progreso con claridad.',
        n1Title: 'Materiales al momento',
        n1Text: 'Hojas de trabajo, pruebas y diapositivas para cualquier tema y nivel.',
        n2Title: 'Práctica entre sesiones',
        n2Text:
          'Asigne pruebas, juegos y rutas de aprendizaje con enlaces; los estudiantes no necesitan cuenta.',
        n3Title: 'Progreso para los padres',
        n3Text: 'Comparta un enlace familiar de solo lectura con resultados confirmados.',
      },
      schools: {
        faq1Q: '¿Cómo añadimos maestros y estudiantes?',
        faq1A:
          'Impórtelos desde archivos CSV, que se revisan fila por fila antes de crear nada, o deje que los maestros traigan sus listas desde Google Classroom.',
        faq2Q: '¿Quién puede ver los datos de los estudiantes?',
        faq2A:
          'Los datos de cada escuela se quedan dentro de esa escuela. Los maestros ven sus propias clases, y los administradores de la escuela gestionan usuarios y roles.',
        faq3Q: '¿Y si un maestro se va?',
        faq3A:
          'Los administradores pueden pasar las clases de ese maestro a otro maestro de la misma escuela, sin tener que configurar nada de nuevo.',
        faq4Q: '¿Qué hace la IA con los datos de los estudiantes?',
        faq4A:
          'Solo prepara borradores y recibe solo los campos que la tarea necesita. Las instrucciones y los trabajos de los estudiantes no se guardan en registros, y los maestros aprueban cada borrador.',
        metaDescription:
          'Un sistema operativo educativo inteligente para toda la escuela: administración, importación masiva, progreso de las clases y exportación de datos.',
        metaTitle: 'TeacherHubPro para escuelas y distritos',
        title: 'Escuelas',
        description:
          'Un solo sistema conectado para todos los maestros, con páginas de administración y el progreso de toda la escuela.',
        intro:
          'Un sistema operativo educativo inteligente para toda la escuela, con los datos de los estudiantes siempre dentro de ella.',
        n1Title: 'Páginas de administración',
        n1Text:
          'Los administradores ven a sus usuarios, cambian roles y pasan clases de un maestro a otro.',
        n2Title: 'Importación masiva',
        n2Text: 'Importe maestros y listas de estudiantes desde hojas de cálculo.',
        n3Title: 'Plan Escuela',
        n3Text: 'Precio por maestro, facturado anualmente, desde 10 maestros.',
      },
    },
    pricingPage: {
      faq4Q: '¿Todos los planes incluyen todas las funciones?',
      faq4A:
        'Sí. Los planes Individual, Escuela y Distrito incluyen las mismas funciones. Solo cambian cuántos maestros cubren y cómo se facturan.',
      faq5Q: '¿Los estudiantes o las familias pagan algo?',
      faq5A:
        'No. Los estudiantes y las familias usan enlaces privados, no cuentas, y nunca se les cobra.',
      faq6Q: '¿Nuestra escuela puede probarlo primero?',
      faq6A:
        'Sí. Cada maestro puede empezar una prueba gratis sin tarjeta o abrir la escuela de muestra durante 24 horas. Escríbanos para una demostración para su personal.',
      metaTitle: 'Precios para maestros y escuelas | TeacherHubPro',
      metaDescription:
        'Planes Individual, Escuela y Distrito, con una prueba gratis de 7 días y sin tarjeta.',
      title: 'Precios',
      intro:
        'Cada plan incluye todas las funciones. Empiece con una prueba gratis de {days} días; no necesita tarjeta.',
      minimum: 'Desde {count} maestros',
      start: 'Prueba gratis',
      contactSales: 'Contáctenos',
      faqTitle: 'Preguntas sobre precios',
      faq1Q: '¿Qué pasa cuando termina la prueba?',
      faq1A:
        'Conserva sus datos. Para seguir usando la app, elija un plan en la página de planes y facturación.',
      faq2Q: '¿Cómo funcionan los planes Escuela y Distrito?',
      faq2A:
        'Paga por maestro, facturado anualmente: Escuela desde 10 maestros, Distrito desde 100.',
      faq3Q: '¿Cómo pago?',
      faq3A: 'Los pagos los procesa Stripe. TeacherHubPro nunca ve ni guarda números de tarjeta.',
    },
    integrationsPage: {
      metaTitle: 'Integraciones con Google, Canva y Microsoft | TeacherHubPro',
      metaDescription:
        'Inicio de sesión con Google, Google Classroom, Forms, Drive y Slides, Canva, Microsoft OneDrive, Stripe y correo.',
      title: 'Integraciones',
      intro:
        'Los servicios con los que TeacherHubPro trabaja hoy, mediante sus interfaces oficiales.',
    },
    enterprisePage: {
      faqTitle: 'Preguntas frecuentes',
      faq1Q: '¿Cómo se factura a una escuela?',
      faq1A:
        'Se paga por maestro, con facturación anual: Escuela desde 10 maestros y Distrito desde 100. Los pagos pasan por Stripe, y TeacherHubPro nunca ve los números de tarjeta.',
      faq2Q: '¿Dónde se guardan nuestros datos?',
      faq2A:
        'En una sola base de datos en Virginia, EE. UU., administrada por nuestro proveedor de hosting, Render. Los enlaces de estudiantes y familias se guardan solo como hashes, y los tokens de Google están cifrados.',
      faq3Q: '¿Firman nuestro acuerdo de privacidad de datos?',
      faq3A:
        'Sí. Podemos firmar el National Data Privacy Agreement (NDPA) del Student Data Privacy Consortium, o revisar el acuerdo propio de su distrito.',
      faq4Q: '¿Podemos descargar o borrar los datos de nuestra escuela?',
      faq4A:
        'Sí. Los administradores pueden descargar todos los datos de la escuela como hojas de cálculo en un ZIP, o borrarlos todos tras una espera de 30 días que se puede cancelar.',
      metaTitle: 'Escuelas y distritos | TeacherHubPro',
      metaDescription:
        'El sistema operativo educativo inteligente para escuelas y distritos: administración, importación masiva, progreso de las clases y planes por maestro.',
      title: 'Para escuelas y distritos',
      intro:
        'Todos los maestros conectados, el progreso de cada clase y los datos de los estudiantes dentro de su escuela.',
      p1Title: 'Páginas de administración',
      p1Text:
        'Vea a todos los usuarios de su escuela, cambie roles, envíe enlaces de contraseña y pase clases de un maestro a otro.',
      p2Title: 'Importación masiva',
      p2Text:
        'Maestros y listas de estudiantes desde archivos CSV, revisados fila por fila antes de crear nada.',
      p3Title: 'Privacidad desde el diseño',
      p3Text:
        'Datos separados por escuela, enlaces de estudiantes y familias guardados como hash, tokens de Google cifrados y una IA que solo prepara borradores.',
      p4Title: 'Planes por maestro',
      p4Text: 'Escuela desde 10 maestros y Distrito desde 100, facturados anualmente.',
      cta: 'Hable con nosotros sobre su escuela',
    },
    contactPage: {
      pilotMessage:
        'Nos gustaría probar TeacherHubPro en nuestra escuela. Por favor, envíennos información sobre un piloto escolar.',
      metaTitle: 'Contacto: preguntas, demos y ayuda | TeacherHubPro',
      metaDescription:
        'Preguntas, una demostración para su escuela o ayuda: escriba al equipo de TeacherHubPro.',
      title: 'Contáctenos',
      intro:
        'Preguntas, una demostración para su escuela o ayuda con su cuenta: leemos cada mensaje.',
      name: 'Su nombre',
      email: 'Correo',
      organization: 'Escuela u organización (opcional)',
      role: 'Soy',
      phone: 'Teléfono (opcional)',
      interest: 'Me interesa',
      message: 'Mensaje',
      consent: 'Usamos estos datos solo para responderle. Nunca los vendemos.',
      send: 'Enviar',
      sent: 'Gracias. Le responderemos pronto.',
    },
    roles: {
      teacher: 'Maestro o maestra',
      homeschool: 'Familia que educa en casa',
      tutor: 'Tutor',
      school_admin: 'Administrador escolar',
      principal: 'Director o directora',
      district: 'Líder de distrito',
      parent: 'Padre o madre',
      other: 'Otro',
    },
    interests: {
      features: 'Las funciones',
      pricing: 'Los precios',
      demo: 'Una demostración',
      school: 'Un plan para mi escuela',
      enterprise: 'Un plan para el distrito',
      support: 'Ayuda con mi cuenta',
      other: 'Otra cosa',
    },
    helpPage: {
      metaTitle: 'Centro de ayuda y preguntas frecuentes | TeacherHubPro',
      metaDescription: 'Empiece con TeacherHubPro y encuentre respuestas a preguntas frecuentes.',
      title: 'Ayuda',
      intro: 'Empiece aquí o escríbanos desde la página de contacto.',
      startTitle: 'Primeros pasos',
      step1: 'Regístrese con su correo o su cuenta de Google.',
      step2: 'Cree una clase e importe su lista desde un archivo CSV o desde Google Classroom.',
      step3: 'Defina las categorías de notas y tome su primera asistencia.',
      step4: 'Pida a la IA un plan semanal, o al agente de preparación toda una semana.',
      videosTitle: 'Videotutoriales',
      videosIntro:
        'Videos cortos narrados y con subtítulos, uno para cada parte de TeacherHubPro. En la app, busque «Ver cómo funciona» arriba de cada página.',
      faqTitle: 'Preguntas frecuentes',
      faq1Q: '¿Cómo reciben los estudiantes su trabajo?',
      faq1A:
        'Desde una tarea, usted crea enlaces privados por estudiante; los estudiantes los abren sin cuenta.',
      faq2Q: '¿Cómo ven las familias el progreso?',
      faq2A:
        'Envíe a cada familia un enlace privado de solo lectura; muestra solo las notas que usted confirmó.',
      faq3Q: 'Olvidé mi contraseña.',
      faq3A:
        'Use “¿Olvidó su contraseña?” en la página de entrada; le enviamos un enlace de un solo uso.',
      faq4Q: '¿Cómo conecto Google Classroom?',
      faq4A:
        'Abra Herramientas conectadas, elija Conectar Google Classroom y luego su cuenta de maestro.',
    },
    chat: {
      open: 'Chatear con Ed',
      close: 'Cerrar el chat',
      title: 'Ed, el asistente de IA de TeacherHubPro',
      intro:
        '¡Hola! Soy Ed, un asistente de IA. Puedo responder preguntas sobre las funciones y los precios de TeacherHubPro.',
      rolePrompt: '¿Qué le describe mejor?',
      interestPrompt: '¿Sobre qué le gustaría saber?',
      placeholder: 'Escriba su pregunta',
      send: 'Enviar',
      you: 'Usted',
      ed: 'Ed',
      thinking: 'Ed está escribiendo…',
      failed: 'Lo siento, no pude responder. Inténtelo de nuevo o use la página de contacto.',
      limit: 'Este chat llegó a su límite. Use la página de contacto para hablar con el equipo.',
      leadPrompt: '¿Quiere que el equipo le contacte? Deje sus datos.',
      leadOpen: 'Dejar mis datos',
      leadSent: '¡Gracias! El equipo le contactará.',
      aiNote:
        'Las respuestas vienen de una IA y pueden tener errores; los precios de la página de precios son la referencia.',
    },
    leads: {
      title: 'Contactos',
      intro:
        'Personas que dejaron sus datos en el chat del sitio o en el formulario de contacto, y maestros que crearon una cuenta.',
      score_high: 'Alta',
      score_medium: 'Media',
      score_low: 'Baja',
      source_chat: 'Chat',
      source_contact: 'Formulario de contacto',
      source_signup: 'Registro',
      channel_google: 'Búsqueda en Google',
      channel_bing: 'Búsqueda en Bing',
      channel_other_search: 'Otro buscador',
      channel_ai_chat: 'Un chat de IA (ChatGPT, Gemini…)',
      channel_linkedin: 'LinkedIn',
      channel_youtube: 'YouTube',
      channel_facebook: 'Facebook',
      channel_instagram: 'Instagram',
      channel_x: 'X (Twitter)',
      channel_email: 'Un correo electrónico',
      channel_other_site: 'Otro sitio web',
      channel_campaign: 'Un enlace con etiqueta',
      channel_direct: 'Escribió la dirección o un marcador',
      foundVia: 'Nos encontró por: {channel}',
      foundUnknown: 'Cómo nos encontró: no se sabe',
      arrivalCampaign: 'campaña «{name}»',
      arrivalPage: 'primera página {page}',
      status_new: 'Nuevo',
      status_contacted: 'Contactado',
      status_closed: 'Cerrado',
      search: 'Buscar por nombre, correo u organización',
      score: 'Prioridad',
      source: 'Origen',
      status: 'Estado',
      all: 'Todos',
      filter: 'Filtrar',
      empty: 'Todavía no hay contactos.',
      received: 'Recibido',
      saveStatus: 'Guardar estado',
      statusFor: 'Estado de {name}',
    },
  },
  legal: {
    updated: 'Última actualización: {date}',
    contact: '¿Preguntas sobre esta página? Escríbanos desde la página de contacto.',
    privacy: {
      metaDescription:
        'Qué datos guarda TeacherHubPro, para qué los guarda y cómo se protege y se elimina la información de maestros, estudiantes y familias.',
      metaTitle: 'Política de privacidad: cómo protegemos sus datos',
      title: 'Política de privacidad',
      description: 'Qué datos guarda TeacherHubPro, para qué y cómo se protegen.',
      s1Title: 'A quién aplica',
      s1Text:
        'Esta política aplica a los maestros, el personal escolar y las familias que educan en casa que usan TeacherHubPro, y a la información de estudiantes y familias que ellos ingresan. Los estudiantes y las familias no crean cuentas; usan enlaces privados que les da un maestro.',
      s2Title: 'Qué guardamos',
      s2Text:
        'Los datos de la cuenta (nombre, correo, escuela, idioma), lo que crean los maestros (clases, planes, tareas, notas, asistencia, comentarios) y lo que los estudiantes entregan con sus enlaces. Los registros de estudiantes tienen solo lo que una función necesita: nombres, un número de estudiante opcional, un correo de la familia opcional, adaptaciones opcionales y, de forma opcional, el idioma que lee la familia. Una escuela también puede subir sus propias guías curriculares: material de la escuela, no datos de estudiantes. Su texto se guarda hasta que la escuela las quita (el archivo subido se borra una vez leído su texto) y se envía al proveedor de IA solo con las solicitudes que lo usan.',
      s3Title: 'Para qué lo usamos',
      s3Text:
        'Solo para dar el servicio a la escuela o al maestro que lo ingresó. No vendemos datos personales ni usamos datos de estudiantes para publicidad.',
      s4Title: 'Con quién lo compartimos',
      s4Text:
        'Con los proveedores que hacen funcionar la app: nuestro proveedor de alojamiento y base de datos, Stripe para los pagos, un proveedor de correo, Anthropic (Claude) para los borradores de IA, OpenAI para el audio de lectura en voz alta, Google cuando un maestro conecta Google Classroom, Canva cuando un maestro conecta Canva (solo la presentación u hoja de trabajo que abre allí, nunca datos de estudiantes), y Microsoft cuando un maestro conecta Microsoft (solo los archivos que guarda en OneDrive, nunca datos de estudiantes). Cada uno recibe solo lo que su tarea necesita.',
      s5Title: 'Dónde se guardan los datos',
      s5Text:
        'Todos los datos, incluidos los archivos subidos, se guardan en una base de datos en Virginia, EE. UU., gestionada por nuestro proveedor de alojamiento, Render.',
      s6Title: 'Cómo se protege',
      s6Text:
        'Las contraseñas se guardan como hash de un solo sentido. Los enlaces de sesión, de estudiantes, de familias y de contraseña son aleatorios y se guardan solo como hash. Los tokens de Google Classroom, de Canva y de Microsoft se cifran. Cada registro pertenece a una escuela y solo lo pueden ver los usuarios de esa escuela. El enlace de calendario de un maestro también es aleatorio y se guarda solo como hash: muestra únicamente los títulos de los planes y de las tareas con sus fechas, nunca información de los estudiantes, y el maestro puede reemplazarlo o desactivarlo en Configuración. Las conexiones usan TLS 1.3 con un intercambio de claves poscuántico (ML-KEM), y los tokens guardados usan cifrado AES-256, ambos pensados para resistir las futuras computadoras cuánticas.',
      s7Title: 'Conservación y eliminación',
      s7Text:
        'Los datos se conservan mientras la cuenta esté activa. Los PDF subidos se borran en cuanto se leen. Los chats del sitio web se borran a los 30 días. Para pedir una copia o el borrado de sus datos, escriba a privacy@teacherhubpro.com. Los administradores de la escuela y el titular de la cuenta también pueden hacerlo ellos mismos en Configuración: “Descargar todos los datos de la escuela” entrega un ZIP de hojas de cálculo, y “Eliminar todos los datos de la escuela” lo borra todo tras una espera de 30 días que se puede cancelar. Cuando termina el contrato de una escuela, si lo pide le devolvemos sus datos en archivos, luego los borramos del servicio y se lo confirmamos por escrito.',
      s8Title: 'Si algo sale mal',
      s8Text:
        'Si una brecha de seguridad afecta los datos de su escuela, se lo comunicamos en un plazo de 72 horas desde que la descubrimos: qué pasó, qué datos estuvieron involucrados y qué estamos haciendo al respecto.',
      s9Title: 'Para escuelas y distritos',
      s9Text:
        'Las escuelas y los distritos pueden firmar con nosotros el National Data Privacy Agreement (NDPA) del Student Data Privacy Consortium, el acuerdo estándar que ya usan muchos distritos de EE. UU. Si su distrito tiene su propio acuerdo, envíenoslo y lo revisaremos. Escriba a privacy@teacherhubpro.com para empezar.',
      s10Title: 'Datos de usuario de Google',
      s10Text:
        'El uso y la transferencia que TeacherHubPro hace de la información recibida de las API de Google cumplen la Google API Services User Data Policy (Política de datos de usuario de los servicios de API de Google), incluidos los requisitos de uso limitado (Limited Use). Usamos los datos de Google (su nombre y correo para iniciar sesión con Google, sus cursos y listas de Google Classroom, y los archivos de Google Drive y Google Forms que la app crea para usted) solo para ofrecer las funciones que usted pide, y nunca los vendemos ni los usamos para publicidad. No usamos los datos de usuario de Google para desarrollar, mejorar ni entrenar modelos generales de IA o de aprendizaje automático.',
      s11Title: 'Contacto',
      s11Text:
        'Preguntas de privacidad, acuerdos y solicitudes de datos: privacy@teacherhubpro.com.',
    },
    terms: {
      metaDescription:
        'Los términos para usar TeacherHubPro: el servicio, su cuenta, los borradores de IA, planes y pagos, su contenido y cómo cambian estos términos.',
      metaTitle: 'Términos de uso para maestros y escuelas',
      title: 'Términos de uso',
      description: 'Los términos para usar TeacherHubPro.',
      s1Title: 'El servicio',
      s1Text:
        'TeacherHubPro es una aplicación web para la enseñanza: planificación, clases, asistencia, notas, tareas, herramientas de IA y portales familiares.',
      s2Title: 'Su cuenta',
      s2Text:
        'Las cuentas son para adultos: maestros, personal escolar, tutores y padres. Los estudiantes no tienen cuentas; usan los enlaces privados que les comparte su maestro. Proteja su contraseña, use la app para enseñar y aprender, y siga las reglas de uso aceptable. Usted es responsable del contenido que crea y de la información de estudiantes que ingresa, y de tener derecho a ingresarla.',
      s3Title: 'Borradores de IA',
      s3Text:
        'Las funciones de IA preparan borradores que pueden tener errores. Usted los revisa y aprueba antes de usarlos; las notas y los informes cuentan solo cuando usted los confirma.',
      s4Title: 'Planes y pagos',
      s4Text:
        'Las cuentas nuevas tienen una prueba gratis de 7 días. Los planes pagos se renuevan hasta que se cancelan; los precios están en la página de precios. Los pagos los procesa Stripe.',
      s5Title: 'Su contenido',
      s5Text:
        'Usted conserva los derechos de lo que crea. Nos permite guardarlo y procesarlo solo para darle el servicio.',
      s6Title: 'Cambios',
      s6Text:
        'Podemos actualizar estos términos; en esta página mostraremos la fecha de la versión más reciente.',
    },
    cookies: {
      metaDescription:
        'Qué cookies usa TeacherHubPro y por qué: las que la app necesita, una que recuerda cómo llegó al sitio y lo que guarda el chat.',
      metaTitle: 'Cookies: qué usa TeacherHubPro y por qué',
      title: 'Cookies',
      description: 'Las cookies que usa TeacherHubPro.',
      s1Title: 'Sin cookies publicitarias',
      s1Text:
        'TeacherHubPro usa algunas cookies para funcionar y una que recuerda cómo encontró el sitio web por primera vez. No usamos cookies publicitarias y nada le sigue a otros sitios web.',
      s2Title: 'Las cookies',
      s2Text:
        'thp_session mantiene su sesión abierta (30 días). thp_oauth_state protege el inicio de sesión con Google y la conexión con Classroom mientras ocurren. thp_tz recuerda su zona horaria para que “hoy” sea su hoy. thp_tour_seen recuerda que cerró el recorrido de bienvenida. thp_arrival recuerda cómo encontró el sitio web por primera vez, como una búsqueda en Google o una publicación en LinkedIn, sin nada sobre usted (90 días); si nos escribe o crea una cuenta, se guarda con su mensaje o cuenta. No se usa cuando su navegador envía Global Privacy Control.',
      s3Title: 'El chat del sitio',
      s3Text:
        'El chat del sitio guarda su clave de conversación solo en la pestaña de su navegador, y termina al cerrar la pestaña.',
    },
    accessibility: {
      metaDescription:
        'Cómo TeacherHubPro cumple las normas de accesibilidad y qué falta por hacer.',
      metaTitle: 'Declaración de accesibilidad de TeacherHubPro',
      title: 'Accesibilidad',
      description: 'Cómo TeacherHubPro cumple las normas de accesibilidad y qué falta por hacer.',
      s1Title: 'Nuestra norma',
      s1Text:
        'TeacherHubPro está hecho para cumplir WCAG 2.2 nivel AA, la versión más reciente de la norma que se pide a las escuelas de EE. UU. Nuestro informe de accesibilidad (VPAT), que repasa cada requisito, es público: el enlace está abajo.',
      s2Title: 'Cómo lo comprobamos',
      s2Text:
        'Cada página a la que llega un maestro, un estudiante o una familia se prueba automáticamente contra WCAG 2.2 A y AA en cada cambio, en inglés y en español, en una pantalla del tamaño de un teléfono. Las pruebas también comprueban que el texto puede espaciarse sin que se corte, que un botón con el foco nunca queda oculto detrás de otro y que las tareas principales funcionan solo con el teclado.',
      s3Title: 'Lo que ayuda',
      s3Text:
        'Formularios con etiquetas, encabezados y regiones; buen contraste del texto en pantalla e impresiones en negro sobre blanco; un botón Pausar animaciones en la página de inicio, y menos movimiento cuando su dispositivo lo pide; el material de la IA en otro idioma, marcado para que los lectores de pantalla lo lean con la voz correcta; toda la interfaz en siete idiomas; y un botón Escuchar que lee en voz alta las lecciones, las presentaciones y las preguntas de las tareas.',
      s4Title: 'Lo que falta',
      s4Text:
        'El PDF descargable de las boletas no está etiquetado para lectores de pantalla; la página para imprimir las boletas sí lo está cuando la guarda como PDF desde el navegador. Aún no hemos hecho pruebas con personas que usan lectores de pantalla. Las páginas de otros, como el pago de Stripe y el inicio de sesión de Google, siguen su propia accesibilidad.',
      s5Title: 'Avísenos',
      s5Text:
        'Si algo es difícil de usar, escríbanos desde la página de contacto e indíquenos la página y lo que pasó.',
      reportLink: 'Lea nuestro informe de accesibilidad completo (VPAT)',
      reportShort: 'Informe de accesibilidad (VPAT)',
      reportMetaTitle: 'Informe de conformidad de accesibilidad (VPAT) de TeacherHubPro',
      reportMetaDescription:
        'El informe de accesibilidad de TeacherHubPro, basado en la plantilla VPAT 2.5: cada requisito de WCAG 2.2 A y AA y cómo lo cumple la aplicación.',
      reportIntro:
        'Este informe está en inglés, el idioma en que lo piden las escuelas. Puede imprimirlo o compartirlo.',
    },
    acceptableUse: {
      metaDescription:
        'Para qué se puede usar TeacherHubPro y para qué no: úselo para enseñar, lo que no está permitido y qué pasa si se rompen las reglas.',
      metaTitle: 'Política de uso aceptable',
      title: 'Uso aceptable',
      description: 'Para qué se puede usar TeacherHubPro y para qué no.',
      s1Title: 'Úselo para enseñar',
      s1Text: 'Use TeacherHubPro para planificar, enseñar, evaluar y comunicarse con las familias.',
      s2Title: 'No haga esto',
      s2Text:
        'No ingrese información de estudiantes que no esté autorizado a compartir, no intente ver datos de otra escuela, no publique enlaces privados de estudiantes o familias, no sobrecargue ni ataque el servicio, no use las herramientas de IA para crear contenido dañino, ilegal o ajeno a la enseñanza, y no la use como estudiante para hacer sus propias tareas escolares.',
      s3Title: 'Si se rompen las reglas',
      s3Text:
        'Podemos suspender un acceso que ponga en riesgo a estudiantes, escuelas o el servicio.',
    },
    ferpa: {
      metaDescription:
        'Cómo maneja TeacherHubPro los registros educativos de los estudiantes según FERPA: quién puede verlos y por qué nunca se usan para otra cosa.',
      metaTitle: 'FERPA y los registros educativos de los estudiantes',
      title: 'FERPA',
      description: 'Cómo maneja TeacherHubPro los registros educativos.',
      s1Title: 'Registros educativos',
      s1Text:
        'Las notas, la asistencia, las tareas y los comentarios que ingresan los maestros son registros educativos. Los procesamos solo para dar el servicio a la escuela o al maestro, bajo su dirección.',
      s2Title: 'Acceso',
      s2Text:
        'Solo los usuarios de la escuela a la que pertenecen pueden ver los registros. Las familias ven las notas confirmadas y la asistencia de su propio hijo con un enlace privado.',
      s3Title: 'Ningún otro uso',
      s3Text: 'No vendemos registros educativos ni los usamos para publicidad.',
    },
    coppa: {
      metaDescription:
        'Cómo protege TeacherHubPro la información de los niños según COPPA: sin cuentas de estudiantes, solo los datos necesarios y los derechos de los padres.',
      metaTitle: 'Privacidad infantil (COPPA)',
      title: 'Privacidad infantil (COPPA)',
      description: 'Cómo protege TeacherHubPro la información de los niños.',
      s1Title: 'Sin cuentas de estudiantes',
      s1Text:
        'Los estudiantes no se registran ni nos dan información personal directamente. Maestros, escuelas y familias ingresan la información que una función necesita, y los estudiantes usan enlaces privados.',
      s2Title: 'Solo lo necesario',
      s2Text:
        'Recopilamos solo lo que una función necesita, enviamos a la IA solo lo que una tarea necesita y nunca usamos información de niños para publicidad.',
      s3Title: 'Familias',
      s3Text:
        'Las familias pueden pedir al maestro o a la escuela de su hijo que revise o elimine su información, o escribirnos desde la página de contacto.',
    },
    aiGovernance: {
      metaDescription:
        'Las reglas de la IA de TeacherHubPro: solo borradores, los mínimos datos, ningún dato inventado, transparencia sobre la IA y los proveedores que usa.',
      metaTitle: 'Gobernanza de la IA y uso responsable',
      title: 'Gobernanza de la IA',
      description: 'Las reglas que siguen las funciones de IA de TeacherHubPro.',
      s1Title: 'Solo borradores',
      s1Text:
        'Las notas de la IA, los análisis de estudiantes, los planes, las preparaciones semanales y los correos a las familias son borradores hasta que un maestro los aprueba. Las boletas, el total del registro de notas y los portales familiares muestran solo notas confirmadas por el maestro.',
      s2Title: 'Los mínimos datos',
      s2Text:
        'Cada tarea de IA recibe solo los datos que necesita. Los análisis de estudiantes reciben números y títulos de tareas, no nombres. Las instrucciones, el trabajo de los estudiantes y los datos personales no se guardan en los registros.',
      s3Title: 'Sin datos inventados',
      s3Text:
        'Se le indica a la IA que no invente notas, asistencia, códigos de estándares, precios ni funciones, y sus respuestas se comprueban: por ejemplo, los códigos de estándares deben existir y el chat del sitio solo puede dar precios reales.',
      s4Title: 'Honesta sobre ser IA',
      s4Text: 'El chat del sitio es un asistente de IA y lo dice cuando se le pregunta.',
      s5Title: 'Proveedores',
      s5Text:
        'Los borradores de IA se hacen con Claude, de Anthropic; el audio de lectura en voz alta, con OpenAI. Según sus condiciones para empresas, ninguna de las dos lo usa para entrenar sus modelos y ambas lo borran en un plazo de 30 días, salvo que deban conservarlo más tiempo para investigar un mal uso o por ley.',
    },
    trust: {
      metaDescription:
        'Cómo protege TeacherHubPro a escuelas, maestros, estudiantes y familias: datos de menores, cada escuela por separado, contraseñas, límites a la IA y acuerdos.',
      metaTitle: 'Centro de confianza: seguridad y privacidad',
      title: 'Centro de confianza',
      description: 'Cómo protege TeacherHubPro a escuelas, maestros, estudiantes y familias.',
      s1Title: 'Hecho para datos de menores',
      s1Text:
        'Estudiantes y familias usan enlaces privados en lugar de cuentas. Los enlaces son aleatorios, se guardan solo como hash, se pueden revocar y vencen.',
      s2Title: 'Separación por escuela',
      s2Text:
        'Cada registro pertenece a una escuela, y cada acción comprueba la escuela y el rol del usuario.',
      s3Title: 'Secretos y contraseñas',
      s3Text:
        'Las contraseñas se guardan como hash; los tokens de Google se cifran; los secretos nunca se escriben en los registros; el código se revisa en cada cambio para detectar secretos filtrados. Las conexiones usan TLS 1.3 con un intercambio de claves poscuántico (ML-KEM), y los tokens guardados usan cifrado AES-256, ambos pensados para resistir las futuras computadoras cuánticas.',
      s4Title: 'IA con límites',
      s4Text:
        'La IA solo prepara borradores, recibe solo lo que una tarea necesita y se comprueba contra datos inventados. Vea la página de gobernanza de la IA.',
      s5Title: 'Acuerdos',
      s5Text:
        '¿Necesita un acuerdo de privacidad de datos estudiantiles o tiene una pregunta de seguridad para su escuela? Vea la política de privacidad o escriba a privacy@teacherhubpro.com.',
      whitePaperLink:
        'Documento técnico: cómo TeacherHubPro protege los datos de los estudiantes y usa la IA de forma segura (PDF, en inglés)',
    },
  },
};
