import type { DemoMessages } from './marketing-types.ts';

// The product tour on /demo, in Spanish.
export const demoEs: DemoMessages = {
  demo: {
    metaTitle: 'Demostración de TeacherHubPro: vea cada función, paso a paso',
    metaDescription:
      'Un recorrido guiado por TeacherHubPro con pantallas reales: planes de clase, asistencia, calificación con IA, juegos, juegos en vivo, portales familiares y más.',
    title: 'Conozca TeacherHubPro, paso a paso',
    intro:
      'Un recorrido guiado por toda la aplicación en {steps} pasos, con pantallas reales. Todos los estudiantes que verá son inventados.',
    contents: 'Capítulos',
    chapterNumber: 'Capítulo {n}',
    enlarge: 'Abrir la captura de pantalla en tamaño completo: {title}',
    youtube: 'Más videos en nuestro canal de YouTube',
    player: {
      label: 'Video: {title}',
      fallback: 'Este navegador no puede reproducir el video.',
      playVideo: 'Reproducir el video',
      play: 'Reproducir',
      pause: 'Pausar',
      mute: 'Silenciar',
      unmute: 'Activar el sonido',
      captionsOn: 'Activar subtítulos',
      captionsOff: 'Desactivar subtítulos',
      speed: 'Velocidad: {rate}×',
      pictureInPicture: 'Imagen en imagen',
      fullscreen: 'Pantalla completa',
      exitFullscreen: 'Salir de pantalla completa',
      position: 'Posición del video',
      keys: 'Teclas: Espacio reproduce o pausa, las flechas saltan 5 segundos, M silencia, C subtítulos, F pantalla completa.',
      chipLanguages: '{count} idiomas',
      chipCaptions: 'Subtítulos',
      chipRealScreens: 'Pantallas reales de la app',
    },
    madeUp:
      'Todos los nombres, clases y notas de estas capturas son inventados. Los borradores de IA los escribió la IA de la aplicación y se muestran tal como los escribió.',
    video: {
      introTitle: 'TeacherHubPro en dos minutos',
      outroTitle: 'Pruébelo gratis por {days} días',
      fullTitle: 'El recorrido completo en un solo video',
      fullText: 'Los {count} capítulos en {minutes} minutos. Elija un capítulo para ir directamente a él.',
      madeUp: 'Todos los estudiantes que aparecen son ficticios.',
    },
    // What the films say and show: the overview’s story, then each chapter’s opening question.
    story: {
      clock: '23:47',
      paper1: 'Planes de clase',
      paper2: 'Exámenes por corregir',
      paper3: 'Mensajes de las familias',
      paper4: 'Informes de notas',
      paper5: 'Lunes',
      nightSay:
        'Es domingo por la noche. Planes de clase por escribir. Exámenes por corregir. Familias que esperan una respuesta. Y el lunes ya casi está aquí.',
      nightShow: 'Domingo por la noche',
      dawnSay:
        'Ahora imagine que abre su computadora y su semana ya está tomando forma. Esto es TeacherHubPro.',
      dawnShow: '¿Y si su semana ya estuviera tomando forma?',
      prepSay: 'Escriba una oración y el Agente de preparación redacta toda su semana.',
      sentence: 'Fracciones en la recta numérica, con una prueba el viernes',
      piece1: 'Plan',
      piece2: 'Diapositivas',
      piece3: 'Hojas de trabajo',
      piece4: 'Prueba',
      piece5: 'Nota a casa',
      prepShow: 'Una oración. Toda la semana.',
      reviewSay: 'Usted la lee, la cambia, y nada sale hasta que lo apruebe.',
      reviewShow: 'Nada sale sin usted',
      standardsSay:
        'Vea todo su año en un mapa: cada estándar planificado, enseñado, evaluado y aprendido.',
      standardsShow: 'Todo su año en un mapa',
      createSay:
        'Hojas de trabajo, pruebas y rúbricas, redactadas para su grado y su tema en segundos.',
      createShow: 'Listo en segundos',
      lessonSay:
        'Convierta una lección en diapositivas y cada estudiante responde desde su propio dispositivo.',
      lessonShow: 'Cada estudiante responde',
      playSay:
        'Después, convierta el repaso en un juego. Las respuestas llegan desde los teléfonos y toda la clase juega junta.',
      playShow: 'Toda la clase juega',
      revealSay:
        'Después de cada pregunta, la pantalla grande muestra la respuesta correcta y el porqué.',
      revealShow: 'La respuesta correcta y el porqué',
      gradingSay:
        'Cuando llegan los trabajos, la IA sugiere una puntuación y comentarios. Usted toma cada decisión.',
      gradingShow: 'La IA sugiere. Usted decide.',
      skillsSay: 'Vea quién está listo para avanzar y quién le necesita mañana.',
      skillsShow: 'Vea quién le necesita',
      familiesSay: 'Las familias siguen el progreso con un enlace privado, sin crear una cuenta.',
      familiesShow: 'Las familias, siempre cerca',
      languagesSay: 'Y todo habla siete idiomas.',
      languagesShow: 'Siete idiomas',
      leadersSay: 'Para la dirección, toda la escuela en una vista clara.',
      leadersShow: 'Toda su escuela a la vista',
      finaleSay:
        'Recupere sus domingos por la noche. Pruebe TeacherHubPro gratis durante {days} días, sin tarjeta, en teacherhubpro.com.',
    },
    hooks: {
      start: '¿Qué puede hacer en su primer minuto?',
      classes: '¿Cuántos minutos le toma la asistencia?',
      planning: '¿Y si planificar le quitara menos fin de semana?',
      assistant: '¿Necesita una hoja de trabajo para mañana?',
      presentations: '¿Y si todas las manos se levantaran?',
      prep: '¿Y si una oración preparara toda su semana?',
      assignments: '¿Una pila de trabajos por corregir esta noche?',
      gradebook: '¿Hay que entregar las notas el viernes?',
      students: '¿Quién le necesita más mañana?',
      games: '¿Y si practicar se sintiera como jugar?',
      live: '¿Cuándo fue la última vez que su clase celebró las fracciones?',
      learning: '¿Y si cada estudiante tuviera su propio camino?',
      families: '¿Saben las familias cómo fue la semana?',
      substitutes: '¿Mañana no puede ir y no hay nada listo?',
      connections: '¿Ya usa Google, Microsoft o Canva?',
      schools: '¿Qué está pasando de verdad en su escuela?',
      growth: '¿Quién ayuda a crecer al docente?',
      courses: '¿Y si un curso completo empezara con un título?',
    },
    chapters: {
      start: {
        title: 'Primeros pasos',
        intro: 'Regístrese en un minuto y empiece con una clase de muestra ya lista.',
      },
      classes: {
        title: 'Clases, listas de estudiantes y asistencia',
        intro:
          'Traiga a sus estudiantes desde una hoja de cálculo y tome la asistencia en segundos.',
      },
      planning: {
        title: 'Planificación de clases',
        intro:
          'Planes semanales alineados con Common Core y los estándares de Puerto Rico, listos para imprimir.',
      },
      assistant: {
        title: 'Asistente de IA',
        intro:
          'Hojas de trabajo, pruebas y rúbricas redactadas para su grado y tema. Usted edita y decide.',
      },
      presentations: {
        title: 'Presentaciones',
        intro:
          'Diapositivas redactadas por la IA, listas para presentar o abrir en Google Slides, Canva u OneDrive.',
      },
      prep: {
        title: 'Agente de preparación',
        intro:
          'Una sola oración se convierte en una semana completa, y usted lo revisa todo antes de que salga.',
      },
      assignments: {
        title: 'Asignaciones y calificación con IA',
        intro:
          'Convierta un PDF en una asignación en línea, compártala con un enlace y confirme las notas que sugiere la IA.',
      },
      gradebook: {
        title: 'Registro de notas y boletas',
        intro:
          'Categorías ponderadas, semestres y boletas, a partir de las notas que usted confirmó.',
      },
      students: {
        title: 'Conozca a cada estudiante',
        intro:
          'Vea las destrezas de cada estudiante, agrupe la clase según lo que necesita y planifique apoyos que usted aprueba.',
      },
      games: {
        title: 'Juegos educativos',
        intro:
          'Once modos de juego, con una explicación para cada respuesta y seguimiento de estándares.',
      },
      live: {
        title: 'Juegos en vivo en el salón',
        intro:
          'Jueguen juntos en la pantalla grande mientras los estudiantes responden desde sus teléfonos.',
      },
      learning: {
        title: 'Aprendizaje adaptativo y análisis de estudiantes',
        intro:
          'Rutas de aprendizaje personales y señales tempranas de quién podría necesitar ayuda.',
      },
      families: {
        title: 'Portal familiar',
        intro:
          'Las familias ven las notas, la asistencia y las noticias de la escuela con un enlace privado, sin necesidad de cuenta.',
      },
      substitutes: {
        title: 'Paquetes para sustituto',
        intro: 'Todo lo que un sustituto necesita, impreso con un clic.',
      },
      connections: {
        title: 'Herramientas conectadas',
        intro: 'Funciona con Google, Microsoft, Canva y el sistema de cursos de su escuela.',
      },
      schools: {
        title: 'Para escuelas y distritos',
        intro:
          'Uso, controles, un registro de las decisiones de la IA y sus datos, todo en un solo lugar.',
      },
      growth: {
        title: 'Crezca como docente',
        intro:
          'Un coach privado y una biblioteca compartida entre docentes le ayudan a seguir mejorando.',
      },
      courses: {
        title: 'Cursos',
        intro:
          'Cree un curso completo con estándares, imágenes y preguntas de práctica, y compártalo con un enlace privado.',
      },
    },
    steps: {
      signup: {
        title: 'Cree su cuenta',
        text: 'Regístrese con su correo electrónico o su cuenta de Google. Su prueba gratuita empieza de inmediato, sin tarjeta.',
        alt: 'La página de registro de TeacherHubPro con los campos de nombre, correo electrónico y contraseña.',
      },
      commandCenter: {
        title: 'Su Centro de mando',
        text: 'Cada mañana ve las clases de hoy, el trabajo que espera calificación y los estudiantes que pueden necesitar ayuda, todo en una sola pantalla.',
        alt: 'El Centro de mando con las clases de hoy, el trabajo por calificar y un estudiante que puede necesitar ayuda.',
      },
      sampleClass: {
        title: 'Pruébelo con una clase de muestra',
        text: 'Con un clic se añade una clase de muestra con estudiantes, notas y asistencia inventados, para que lo pruebe todo antes de añadir los suyos. Quítela cuando quiera.',
        alt: 'La página de la clase de muestra con seis estudiantes inventados.',
      },
      trySample: {
        title: 'Pruébelo sin registrarse',
        text: 'Cualquier visitante puede abrir una escuela de muestra con un clic, sin crear una cuenta. Una barra muestra el tiempo y los intentos de IA que quedan; el correo, los pagos y las conexiones quedan desactivados, y se borra después de 24 horas.',
        alt: 'El panel de una escuela de muestra, con la barra que muestra el tiempo y los intentos de IA que quedan.',
      },
      rosterImport: {
        title: 'Importe su lista de estudiantes',
        text: 'Suba una hoja de cálculo con nombres y apellidos. El número de estudiante, el correo de los padres, los acomodos y el idioma de la familia son columnas opcionales.',
        alt: 'La lista de una clase después de importar los estudiantes desde una hoja de cálculo.',
      },
      accommodations: {
        title: 'Los acomodos, en un solo lugar',
        text: 'Anote una sola vez los acomodos de cada estudiante. Aparecen donde importan, como en el paquete para sustituto, y solo los ven usted y su escuela.',
        alt: 'El formulario de un estudiante con el campo de acomodos completado.',
      },
      attendance: {
        title: 'Tome la asistencia en segundos',
        text: 'Marque presente, ausente, tarde o excusado para cada estudiante, añada los minutos de tardanza y guarde el día.',
        alt: 'La hoja de asistencia con un estado para cada estudiante.',
      },
      attendanceReport: {
        title: 'La asistencia de un vistazo',
        text: 'El informe de asistencia muestra el porcentaje de cada estudiante y cada ausencia y tardanza en las fechas que elija.',
        alt: 'El informe de asistencia con el porcentaje de asistencia de cada estudiante.',
      },
      planner: {
        title: 'Planifique su semana con estándares',
        text: 'Escriba su plan semanal día por día y elija estándares de las listas oficiales de Common Core y de Puerto Rico. Lo que dice cada código completa sus expectativas. La aplicación nunca inventa un código de estándar.',
        alt: 'El planificador semanal con el selector de estándares de Puerto Rico abierto.',
      },
      schoolStandards: {
        title: 'La IA sigue sus estándares',
        text: 'Elija la lista de estándares de su escuela: Common Core, Texas o Puerto Rico. La IA prepara planes, materiales y juegos solo con códigos oficiales de esa lista.',
        alt: 'El formulario de planes con IA y la lista de estándares de Puerto Rico elegida.',
      },
      findState: {
        title: 'Encuentre los estándares de su estado',
        text: 'Elija su estado y vea qué hacer. Texas, Washington, Nueva Jersey, Montana y Puerto Rico tienen estándares incluidos. En cualquier otro estado, use US Common Core o suba sus propios códigos.',
        alt: 'Configuración, con Texas elegido y su lista de estándares incluida.',
      },
      ownStandards: {
        title: 'Use los estándares propios de su escuela',
        text: 'Pegue la lista de su escuela desde Excel, como un programa de religión o los estándares de su distrito. Cada fila se revisa antes de guardar nada, y la lista es privada de su escuela.',
        alt: 'La lista de estándares propia de una escuela, con cada fila revisada y lista para guardar.',
      },
      planPrint: {
        title: 'Imprima en el formato de su escuela',
        text: 'Imprima los planes en el formato clásico con el encabezado de su escuela, o en un formato sencillo de una página.',
        alt: 'Un plan semanal listo para imprimir en el formato clásico.',
      },
      curriculum: {
        title: 'Añada sus guías curriculares',
        text: 'Suba o pegue las guías de secuencia de su escuela. La IA las sigue al redactar planes, para que los borradores coincidan con lo que enseña su escuela.',
        alt: 'La página de guías curriculares con una guía de secuencia lista para usar.',
      },
      templates: {
        title: 'Empiece con una plantilla',
        text: 'Comience un plan a partir de una unidad ya lista o de una propia, y luego cambie lo que quiera.',
        alt: 'La página de plantillas con unidades ya listas.',
      },
      assistantForm: {
        title: 'Pídaselo al asistente de IA',
        text: 'Elija una hoja de trabajo, una prueba o un plan de clase, y luego la materia, el grado, el tema y el idioma. Marque Apoyo ESL para obtener material al nivel de los estudiantes que aprenden inglés, según WIDA y los estándares de Puerto Rico.',
        alt: 'El formulario del asistente de IA con tipo, tema, grado y Apoyo ESL.',
      },
      assistantResult: {
        title: 'Revise el borrador',
        text: 'El borrador está listo en segundos. Cópielo, imprímalo, escúchelo en voz alta, ábralo en Canva o guárdelo en OneDrive.',
        alt: 'Una hoja de trabajo redactada por el asistente de IA.',
      },
      assistantSources: {
        title: 'Respaldada por fuentes confiables',
        text: 'Cada borrador está listo para usar tal como está. Si lo desea, añada enlaces a sitios web confiables y seguros para niños, como NASA, Smithsonian y National Geographic, que lo respaldan; lo que no confirman aparece en una lista para que lo revise.',
        alt: 'Una hoja de trabajo con sus fuentes de sitios web confiables y las afirmaciones por verificar.',
      },
      rubric: {
        title: 'Cree rúbricas',
        text: 'Empiece una rúbrica desde cero o pida a la IA un borrador, y luego edite cada criterio y nivel. Úsela para calificar respuestas escritas.',
        alt: 'Una rúbrica con criterios y niveles, lista para editar.',
      },
      presentation: {
        title: 'Redacte una presentación',
        text: 'Indique un tema y el número de diapositivas, elija un tema visual y edite cada diapositiva antes de presentar.',
        alt: 'Una presentación redactada por la IA, abierta en el editor de diapositivas.',
      },
      presentationActivity: {
        title: 'Diapositivas de actividad',
        text: 'La IA añade un calentamiento y una comprobación rápida. Convierta cualquier diapositiva en encuesta, nube de palabras, respuesta abierta, dibujo, comprobación rápida o autoevaluación, y edite la pregunta y las opciones.',
        alt: 'Una diapositiva con una comprobación rápida: una pregunta y opciones con letras, en el editor de diapositivas.',
      },
      presentationLive: {
        title: 'Presente en vivo',
        text: 'Los estudiantes entran con un PIN desde sus propios dispositivos y responden mientras usted presenta: encuestas, nubes de palabras, dibujos y comprobaciones rápidas. Usted decide cuándo cerrar las respuestas y mostrar los resultados. Los nombres no aparecen en la pantalla grande a menos que usted los active.',
        alt: 'La pantalla de la clase en vivo del maestro con las respuestas de la clase a una comprobación rápida.',
      },
      lessonSummary: {
        title: '¿Qué no entendió mi clase?',
        text: 'Después de una clase en vivo, la IA lee las respuestas y redacta lo que el grupo parece no haber entendido, con la evidencia y una idea para volver a enseñarlo. Solo ve a los estudiantes como números; usted ve sus nombres. Es un borrador privado, nunca una calificación.',
        alt: 'El borrador de la IA sobre lo que un grupo no entendió en una clase en vivo, con los nombres de los estudiantes junto a cada punto.',
      },
      presentationExport: {
        title: 'Preséntela donde quiera',
        text: 'Presente desde el navegador, descargue en PowerPoint, envíela a Google Classroom y Slides, ábrala en Canva o guárdela en OneDrive.',
        alt: 'Las opciones de una presentación para enviarla a Google Classroom, Canva y OneDrive.',
      },
      prepStart: {
        title: 'Una oración, una semana completa',
        text: 'Escriba lo que enseña esta semana. El Agente de preparación redacta el plan, las diapositivas y las hojas de trabajo de cada día, una prueba del viernes y una nota para las familias.',
        alt: 'El formulario del Agente de preparación con una oración que describe la semana.',
      },
      prepReview: {
        title: 'Usted lo revisa antes de que salga',
        text: 'Lea cada pieza, consérvela o descártela y edite el correo para las familias. Nada se publica ni se envía hasta que usted lo indique.',
        alt: 'La revisión del Agente de preparación con el plan de la semana, las hojas de trabajo, la prueba y el correo para las familias.',
      },
      assignmentList: {
        title: 'Todas sus asignaciones en un lugar',
        text: 'Asignaciones, en el menú, muestra las asignaciones de cada clase con su fecha de entrega, si los estudiantes ya pueden verlas y quién las ha entregado. Cree una nueva arriba y pase directo a añadir sus preguntas.',
        alt: 'La página de Asignaciones de una clase: un formulario para una nueva asignación sobre la lista de asignaciones con sus fechas y entregas.',
      },
      pdfImport: {
        title: 'Convierta un PDF en una asignación en línea',
        text: 'Suba una hoja de trabajo o un examen en PDF. La IA pasa sus preguntas a un editor donde usted revisa cada una antes de guardar.',
        alt: 'Preguntas importadas de un PDF, listas para revisar y guardar.',
      },
      studentLinks: {
        title: 'Comparta con enlaces de los estudiantes',
        text: 'Cada estudiante recibe un enlace privado: sin cuentas ni contraseñas que administrar. Puede reemplazar o desactivar un enlace en cualquier momento.',
        alt: 'La página de enlaces de los estudiantes con un enlace para cada uno.',
      },
      studentAnswer: {
        title: 'Los estudiantes responden en cualquier dispositivo',
        text: 'Los estudiantes abren su enlace en un teléfono, una tableta o una computadora, responden y entregan. Las preguntas se pueden leer en voz alta.',
        alt: 'Un estudiante respondiendo una asignación en un teléfono.',
      },
      aiGrading: {
        title: 'La IA sugiere, usted decide',
        text: 'Las preguntas de selección se califican solas. En las respuestas escritas, la IA sugiere una nota y comentarios, y nada cuenta hasta que usted lo confirme o lo cambie.',
        alt: 'La respuesta de un estudiante con una nota sugerida por la IA en espera de la confirmación del maestro.',
      },
      gradebook: {
        title: 'Un registro de notas que cuadra',
        text: 'Categorías ponderadas, la nota final de cada estudiante y solo las notas que usted confirmó.',
        alt: 'El registro de notas con categorías y la nota final de cada estudiante.',
      },
      reportCards: {
        title: 'Boletas en minutos',
        text: 'Añada un comentario para cada estudiante y descargue las boletas en PDF, una por una o de toda la clase.',
        alt: 'Boletas con notas por categoría y un comentario del maestro.',
      },
      gameBuilder: {
        title: 'Cree un juego en minutos',
        text: 'Escriba sus propias preguntas o pida a la IA un borrador, y luego elija entre once modos, como Cuestionario, Contrarreloj, Emparejar, Memoria y Crucigrama.',
        alt: 'El creador de juegos con tarjetas de preguntas.',
      },
      sortGroups: {
        title: 'Clasificar en grupos',
        text: 'Los estudiantes colocan cada elemento en su grupo: por su cuenta, como tarea o en vivo, donde todos tocan en su teléfono el grupo de cada elemento. Después pueden practicar solo los grupos que fallaron.',
        alt: 'El creador de juegos en Clasificar en grupos: el grupo “Más de 1/2” con tres fracciones.',
      },
      questionTypes: {
        title: 'Preguntas para escribir, deslizador y encuesta',
        text: 'Además de selección múltiple, los estudiantes pueden escribir la respuesta (no importan los acentos ni las mayúsculas), elegir un número en un deslizador con puntos por acercarse, o votar en una encuesta que no da puntos. Después de un juego en vivo usted ve lo que escribieron, sin nombres.',
        alt: 'Una tarjeta de pregunta cambiada a deslizador, con su rango, número correcto y margen.',
      },
      gameReview: {
        title: 'Los estudiantes aprenden el porqué',
        text: 'Después de una ronda, los estudiantes ven las preguntas que fallaron con la respuesta correcta y una breve explicación del porqué.',
        alt: 'El repaso de un estudiante después de un juego, con las respuestas correctas y las explicaciones.',
      },
      practiseMistakes: {
        title: 'Practicar solo lo que se falló',
        text: 'Después de una ronda, el estudiante toca “Practicar lo que fallé” para repetir solo esas preguntas, hasta acertarlas todas. La práctica nunca cambia una nota ni una puntuación. También funciona después de los juegos en vivo.',
        alt: 'La ronda de práctica de un estudiante con solo las preguntas que falló.',
      },
      homework: {
        title: 'Juegos como tarea',
        text: 'Asigne cualquier juego de la clase como tarea con fecha de entrega. Los estudiantes lo juegan con calma desde su enlace, cuantas veces quieran; las familias lo ven en su portal. Usted ve quién terminó, quién va tarde o no ha empezado, la mejor puntuación de cada estudiante y las preguntas que más fallaron. La calificación está apagada salvo que la active.',
        alt: 'Una página de progreso de una tarea: estudiantes que terminaron o no han empezado, mejores puntuaciones y las preguntas más falladas.',
      },
      aiExplanations: {
        title: 'Explicaciones escritas para usted',
        text: 'Con un clic, la IA escribe un breve “porqué” para cada tarjeta que no lo tiene. Usted las lee y edita antes de guardar.',
        alt: 'Explicaciones escritas por la IA, listas para que el maestro las revise.',
      },
      coverage: {
        title: 'Vea qué estándares ha cubierto',
        text: 'El informe de cobertura muestra cómo le fue a la clase en cada estándar que etiquetó, con un clic para volver a enseñar lo que necesita más trabajo.',
        alt: 'El informe de cobertura de estándares de una clase.',
      },
      presentationStandards: {
        title: 'Las diapositivas también cuentan en el plan',
        text: 'Elija las clases y los estándares que enseña una presentación, y aparecen como planificados en el mapa curricular de cada clase. Nada se marca como enseñado hasta que usted lo diga.',
        alt: 'Las clases y los estándares de una presentación, elegidos de la lista oficial.',
      },
      curriculumMap: {
        title: 'Vea todo el año en un mapa',
        text: 'Todos los estándares del grado de la clase: planificados, enseñados, evaluados y aprendidos. Usted marca lo que enseñó con un toque, y la dirección elige el mes de cada estándar y ve cuántas clases van en cada paso.',
        alt: 'El mapa curricular de una clase, con cada estándar planificado, enseñado, evaluado o aprendido.',
      },
      liveLobby: {
        title: 'Inicie un juego en vivo',
        text: 'Ponga el juego en la pantalla grande. Los estudiantes escanean el código QR o escriben un PIN de 6 dígitos y tocan su nombre en su lista. Desde su propia página, entran con un toque.',
        alt: 'La sala de espera del juego en vivo con un código QR, el PIN y los estudiantes que entraron.',
      },
      livePlayer: {
        title: 'Los estudiantes juegan en sus teléfonos',
        text: 'Cada estudiante responde en su propio dispositivo, contra el reloj, con puntos por rapidez y por rachas.',
        alt: 'Un estudiante respondiendo una pregunta de un juego en vivo en un teléfono.',
      },
      liveSupports: {
        title: 'Los apoyos también juegan',
        text: 'Los apoyos de cada estudiante lo acompañan en el juego: letras fáciles de leer, preguntas leídas en voz alta, calculadora y todos los puntos de rapidez si necesita más tiempo. Solo se ven en su propia pantalla.',
        alt: 'Una pregunta de un juego en vivo en el teléfono de un estudiante, con un botón para escuchar y letras fáciles de leer.',
      },
      liveReveal: {
        title: 'Revelar, explicar y seguir',
        text: 'Después de cada pregunta, la pantalla grande muestra la respuesta correcta, cómo respondió la clase y por qué, y luego la tabla de posiciones.',
        alt: 'La pantalla grande con la respuesta correcta, las respuestas de la clase y la explicación.',
      },
      liveTeams: {
        title: 'Jueguen en equipos',
        text: 'Divide la clase en 2 a 6 equipos de colores. Cada equipo suma el promedio de sus jugadores, así que un equipo pequeño también puede ganar.',
        alt: 'La pantalla grande con los equipos de colores ordenados por su promedio de puntos.',
      },
      learningPath: {
        title: 'Rutas de aprendizaje personales',
        text: 'Redacte una breve serie de lecciones para un estudiante sobre el tema que necesita. Usted la edita y luego la asigna a su enlace.',
        alt: 'Una ruta de aprendizaje redactada para un estudiante, abierta en el editor.',
      },
      studentLesson: {
        title: 'Lecciones al ritmo de cada estudiante',
        text: 'El estudiante lee cada lección, responde una comprobación rápida y ve su puntuación. Usted ve su progreso.',
        alt: 'Un estudiante trabajando en una lección en un teléfono.',
      },
      insights: {
        title: 'Sepa quién puede necesitar ayuda',
        text: 'La página de cada estudiante reúne notas, asistencia y observaciones. Un resumen de la IA sugiere próximos pasos para que usted los considere.',
        alt: 'La página de un estudiante con notas, asistencia y un resumen de la IA.',
      },
      announcements: {
        title: 'Publique noticias para las familias',
        text: 'Publique un anuncio para toda la escuela o para una clase. Las familias lo leen en su portal, y también puede enviar un solo correo a cada familia, en su idioma.',
        alt: 'La página de anuncios con una excursión publicada para toda la escuela.',
      },
      schoolCalendar: {
        title: 'Un calendario escolar que las familias pueden seguir',
        text: 'Añada los días sin clases y las actividades de la escuela. Las familias ven los próximos 90 días en su portal y pueden añadir el calendario a su teléfono.',
        alt: 'El calendario escolar con un día sin clases y una actividad para las familias.',
      },
      lunchMenu: {
        title: 'El menú de almuerzo de la semana',
        text: 'Escriba el almuerzo de cada día con sus notas sobre alergias, copie la semana pasada para ahorrar tiempo o suba el menú del mes en PDF. Las familias ven esta semana y la próxima en su portal.',
        alt: 'La página del menú de almuerzo con una semana de almuerzos y notas sobre alergias.',
      },
      familyForms: {
        title: 'Formularios que las familias devuelven',
        text: 'Publique el manual, los formularios y los permisos. Las familias los descargan y devuelven copias firmadas desde su teléfono; usted aprueba cada una o pide cambios, y cada apertura queda registrada.',
        alt: 'La lista de devoluciones con el estado de cada estudiante para un permiso.',
      },
      familyConsent: {
        title: 'Consentimiento familiar con firma escrita',
        text: 'Pida a las familias un sí o un no: una excursión, fotos, o el uso de la información de los estudiantes y de herramientas de IA. Las familias firman en su portal escribiendo su nombre; usted ve quién respondió, envía un recordatorio a quienes faltan y descarga el registro. Su escuela también puede exigir el consentimiento antes de que se abran los enlaces de los estudiantes, o antes de que la IA trabaje con sus tareas.',
        alt: 'Las respuestas a una solicitud de uso de fotos, con la respuesta y la firma de cada familia.',
      },
      progressReports: {
        title: 'Informes de progreso que las familias firman',
        text: 'Envíe a cada familia una copia del boletín de su hijo con un clic: las notas que usted confirmó, la asistencia y su comentario, tal como estaban ese día. Las familias lo leen en su portal y firman que lo leyeron; usted ve quién firmó, envía un recordatorio a los demás con un enlace nuevo y descarga el registro.',
        alt: 'Un envío de informes de progreso, con la familia de cada estudiante marcada como firmada o en espera.',
      },
      pickupList: {
        title: 'Contactos y lista de recogida',
        text: 'Guarde los padres y los contactos de emergencia de cada estudiante, e imprima quién puede recogerlo. Las familias revisan los suyos en el portal, con los números parcialmente ocultos.',
        alt: 'Una lista de recogida para imprimir con quién puede recoger a cada estudiante y a quién llamar en una emergencia.',
      },
      familyMessages: {
        title: 'Mensajes con las familias',
        text: 'Las familias escriben al maestro de su hijo o hija desde su portal, y el maestro responde en la aplicación. El correo solo avisa que hay un mensaje, nunca lo que dice.',
        alt: 'Una conversación entre una familia y el maestro, con el cuadro de respuesta.',
      },
      parentPortal: {
        title: 'Mantenga informadas a las familias',
        text: 'Las familias abren un enlace privado para ver las notas confirmadas y la asistencia. Las notas semanales del Agente de preparación pueden llegar a cada familia en su propio idioma.',
        alt: 'El portal familiar en un teléfono con notas y asistencia.',
      },
      subPacket: {
        title: 'Esté listo para un sustituto',
        text: 'El paquete para sustituto reúne su horario, su lista de estudiantes, sus planes, sus rutinas y sus contactos, listo para imprimir.',
        alt: 'Un paquete para sustituto con horario, lista de estudiantes y rutinas.',
      },
      integrations: {
        title: 'Conecte sus herramientas',
        text: 'Conecte Google Classroom, Google Drive, Microsoft OneDrive y Teams, Canva y su calendario. Usted elige qué se comparte, una herramienta a la vez.',
        alt: 'La página de Herramientas conectadas con Google, Microsoft y Canva.',
      },
      schoolSystems: {
        title: 'El sistema de cursos de su escuela',
        text: 'Las escuelas pueden abrir TeacherHubPro dentro de Canvas, Schoology, Moodle y D2L Brightspace y devolver las notas confirmadas mediante el estándar LTI 1.3. Disponible a solicitud.',
        alt: 'La sección de sistemas escolares en Herramientas conectadas.',
      },
      schoolOverview: {
        title: 'El resumen de la escuela',
        text: 'Los directivos ven cómo usa la aplicación cada maestro y pueden activar o desactivar las funciones de IA y los avisos sobre estudiantes para toda la escuela.',
        alt: 'El resumen de la escuela con el uso por maestro y los interruptores para toda la escuela.',
      },
      applyForm: {
        title: 'La solicitud en línea',
        text: 'Las familias solicitan desde un enlace en su sitio web. El formulario abre con el logo y el nombre de su escuela, les da las gracias en su propio idioma y funciona en cualquier celular.',
        alt: 'La solicitud en línea en un celular, con el logo y el nombre de la escuela arriba.',
      },
      admissions: {
        title: 'Solicitudes en línea',
        text: 'Comparta un enlace y las familias solicitan en línea en su idioma: padres, dirección y cada hijo. Usted revisa cada solicitud, guarda notas que la familia nunca ve, y la acepta o no.',
        alt: 'Una solicitud con el estudiante, los padres y el estado y las notas de la escuela.',
      },
      schoolUsers: {
        title: 'Administre los usuarios de su escuela',
        text: 'Asigne a maestros y administradores el rol adecuado, y pase una clase a otro maestro cuando alguien se va.',
        alt: 'La página de usuarios de la escuela con sus roles.',
      },
      approvals: {
        title: 'Un registro de cada decisión de la IA',
        text: 'El trabajo de la IA llega a estudiantes y familias solo después de que un maestro lo aprueba. El registro de Aprobaciones muestra quién aprobó qué y cuándo, sin nombres ni notas de estudiantes.',
        alt: 'El registro de Aprobaciones con lo que aprobaron los maestros.',
      },
      dataExport: {
        title: 'Sus datos siguen siendo suyos',
        text: 'Descargue todos los datos de su escuela en cualquier momento, o elimine usted mismo la escuela y sus datos.',
        alt: 'La página de configuración con la descarga y la eliminación de los datos de la escuela.',
      },
      languages: {
        title: 'Siete idiomas',
        text: 'Use la aplicación en inglés, español, francés, portugués, alemán, italiano o chino. La IA escribe en el idioma que usted elija.',
        alt: 'La página de configuración con el selector de idioma.',
      },
      questionStandards: {
        title: 'Estándares en cada pregunta',
        text: 'Marque cada pregunta con los estándares que evalúa. La IA los sugiere y usted aprueba.',
        alt: 'Un editor de preguntas con estándares marcados en cada pregunta.',
      },
      skillGroups: {
        title: 'Vea quién necesita qué',
        text: 'Las notas confirmadas dan a cada estudiante un nivel en cada estándar. Inteligencia del aula agrupa la clase en reenseñar, practicar y dominado, con la evidencia.',
        alt: 'La página de destrezas de una clase con estudiantes agrupados por nivel en cada estándar.',
      },
      supportPlan: {
        title: 'Planes de apoyo para cada grupo',
        text: 'Para cualquier grupo, la IA redacta un plan de apoyo con actividades y minutos, sin nombres de estudiantes. Usted lo edita y aprueba, y luego crea su hoja de trabajo o juego.',
        alt: 'Un borrador de plan de apoyo de la IA con una meta y actividades con tiempo.',
      },
      followUp: {
        title: 'Compruebe que funcionó',
        text: 'Una prueba de seguimiento muestra la puntuación de cada estudiante antes y después del plan. Usted anota el resultado y el Centro de mando cuenta el tiempo ahorrado.',
        alt: 'El seguimiento de un plan de apoyo con puntuaciones antes y después.',
      },
      learningProfile: {
        title: 'Un perfil para cada estudiante',
        text: 'El perfil de aprendizaje de cada estudiante muestra fortalezas, progreso, historial de apoyos y apoyos, solo a partir de notas confirmadas.',
        alt: 'El perfil de aprendizaje de un estudiante con fortalezas y progreso.',
      },
      learningSupports: {
        title: 'Apoyos, no etiquetas',
        text: 'Marque lo que necesita un estudiante, nunca una etiqueta. Sus páginas se abren con herramientas como letras fáciles de leer, una pregunta a la vez y lectura en voz alta.',
        alt: 'Los apoyos de un estudiante, marcados por área de necesidad.',
      },
      observations: {
        title: 'Vea lo que se repite',
        text: 'Anote lo que ve con unos toques, nunca un diagnóstico. TeacherHubPro muestra el patrón con el tiempo, sugiere apoyos para probar y mantiene cada entrada privada para usted.',
        alt: 'El registro de observaciones de un maestro con un gráfico semanal y apoyos para probar.',
      },
      adaptedAssignment: {
        title: 'Tareas adaptadas',
        text: 'Pida una versión de una tarea para estudiantes elegidos. La ven con el mismo título, sin etiqueta. Más fácil de acceder, nunca más fácil de aprobar.',
        alt: 'Una tarea con una versión adaptada para estudiantes elegidos.',
      },
      adaptedGame: {
        title: 'Juegos adaptados',
        text: 'Los estudiantes elegidos juegan su propia versión de un juego como tarea, sin etiqueta, y sus respuestas correctas cuentan igual.',
        alt: 'Un juego con una versión adaptada para estudiantes elegidos.',
      },
      studyHelper: {
        title: 'Un ayudante de estudio',
        text: 'Cuando usted lo activa, los estudiantes preguntan a un ayudante de estudio sobre los temas de su clase en su propio enlace. Se mantiene en el tema y usted puede leer cada conversación.',
        alt: 'Un estudiante pregunta al ayudante de estudio sobre fracciones en un teléfono.',
      },
      projects: {
        title: 'Proyectos del mundo real',
        text: 'La IA redacta un proyecto del mundo real con una rúbrica. Usted lo edita y lo asigna, y cuando los estudiantes lo entregan, la IA sugiere una nota que usted confirma.',
        alt: 'Un borrador de proyecto del mundo real con días, tareas y una rúbrica.',
      },
      familyCards: {
        title: 'Tarjetas de aprendizaje para familias',
        text: 'La IA redacta una tarjeta que explica una destreza en el idioma de la familia. Las familias la ven solo después de que usted la revisa y la comparte.',
        alt: 'El teléfono de una familia con una tarjeta sobre una destreza que aprende su hijo.',
      },
      familySupports: {
        title: 'Las familias ven lo que ayuda',
        text: 'Elija qué apoyos ve la familia. Su portal dice qué hace cada uno en la escuela, con una idea sencilla para casa. Puede dejar de compartir cuando quiera.',
        alt: 'El teléfono de una familia con lo que ayuda a su hijo, en la escuela y en casa.',
      },
      schoolLearning: {
        title: 'El aprendizaje en toda la escuela',
        text: 'La dirección ve los niveles de destreza de todas las clases a partir de resultados confirmados, sin nombres de estudiantes, y cómo cambiaron.',
        alt: 'El panel de aprendizaje de la escuela con niveles de destreza por clase.',
      },
      impactReport: {
        title: 'Informes de impacto verificados',
        text: 'Los informes, hechos solo con registros confirmados, comparan el antes y el durante, y se publican como un enlace sellado que puede compartir o desactivar.',
        alt: 'Un informe de impacto verificado que compara el antes y el durante.',
      },
      privacyCenter: {
        title: 'El centro de privacidad',
        text: 'Vea cuánto tiempo se guardan los datos y quién abrió cada expediente. Un director ve el aprendizaje de la escuela, pero no abre expedientes fuera de sus propias clases.',
        alt: 'El centro de privacidad con los datos guardados y el registro de accesos.',
      },
      pilot: {
        title: 'Un piloto estructurado',
        text: 'Cree un piloto con metas como la asistencia o las horas ahorradas. Un panel en vivo las sigue y Terminar congela el informe.',
        alt: 'Un piloto escolar con metas y el progreso hasta ahora.',
      },
      growthCoach: {
        title: 'Su coach de crecimiento privado',
        text: 'Fije metas y reflexione sobre sus clases, y el coach sugiere ideas para probar. Es privado: solo usted lo ve.',
        alt: 'El coach de crecimiento de un docente con una meta e ideas para probar.',
      },
      sharedLibrary: {
        title: 'Comparta con otros docentes',
        text: 'Comparta rúbricas y planes con su escuela o con todos los docentes. Lo compartido se revisa primero y puede copiar lo que otros comparten.',
        alt: 'La biblioteca compartida con rúbricas y planes de docentes.',
      },
      courseOutline: {
        title: 'Un curso completo a partir de un título',
        text:
          'Escriba un título y elija la materia y el grado. La IA sugiere las unidades y lecciones con estándares de su lista, y usted cambia lo que quiera.',
        alt: 'Un curso con sus unidades y lecciones, cada una con sus estándares.',
      },
      courseLesson: {
        title: 'Lecciones que ya traen imágenes',
        text:
          'La IA escribe la lectura, una ilustración y preguntas de práctica. Haga otra imagen con IA, dibuje un diagrama o suba la suya. Los estudiantes no ven nada hasta que usted diga que está lista.',
        alt:
          'Una lección de un curso abierta en el editor, con una ilustración hecha con IA y los botones para cambiarla.',
      },
      courseStudent: {
        title: 'Los estudiantes aprenden desde un enlace privado',
        text:
          'Leen, miran las imágenes y responden preguntas de práctica en cualquier dispositivo, sin cuenta. Usted ve quién terminó cada lección.',
        alt: 'Una lección de un curso con una ilustración en el teléfono de un estudiante.',
      },
    },
  },
};
