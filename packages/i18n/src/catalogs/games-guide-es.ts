import type { GamesGuideMessages } from './marketing-types.ts';

// La guía de juegos (/help/games) y su resumen de una página, en español.
export const gamesGuideEs: GamesGuideMessages = {
  gamesGuide: {
    metaTitle: 'Guía de juegos: cómo funcionan los juegos de TeacherHubPro',
    metaDescription:
      'Paso a paso: cree un juego, deje que los estudiantes jueguen por su cuenta, dirija un juego en vivo con equipos, practique los errores, asigne tareas y decida qué cuenta como nota.',
    title: 'Cómo funcionan los juegos',
    intro:
      'Todo sobre los juegos de TeacherHubPro en un solo lugar, paso a paso. Empiece por la idea general y luego vaya a la parte que necesite.',
    contents: 'En esta página',
    summaryLink: 'Resumen de una página para imprimir',
    watchTour: 'Ver el recorrido de los juegos',
    helpLink: 'Guía de juegos: cómo funcionan, paso a paso',
    appLink: 'Cómo funcionan los juegos',

    bigPictureTitle: 'La idea general',
    bigPicture1:
      'Un juego es un conjunto de preguntas o tarjetas que usted escribe una vez, o que la IA escribe para que usted las revise. Asígnele una de sus clases para que sus estudiantes puedan jugarlo.',
    bigPicture2: 'El mismo juego se puede usar de tres maneras:',
    way_own:
      'Por su cuenta: cada estudiante abre su enlace personal (sin cuenta ni contraseña) y juega cuando quiera, tantas veces como quiera.',
    way_live:
      'En vivo en clase: usted muestra un PIN en la pizarra, los estudiantes entran desde su teléfono y todos responden la misma pregunta a la vez, solos o en equipos.',
    way_homework:
      'Como tarea: usted elige una fecha de entrega, los estudiantes juegan desde su enlace y usted ve quién terminó, quién va tarde y qué preguntas fallaron más.',
    bigPicture3:
      'Un juego es práctica hasta que usted decida lo contrario: nada llega a Calificaciones a menos que active la calificación y confirme las puntuaciones. Las rondas de práctica nunca cuentan.',

    modesTitle: 'Los 11 modos de juego',
    modesIntro:
      'El modo decide qué hacen los estudiantes. Lo que usted escribe decide qué modos sirven: preguntas, afirmaciones, oraciones, términos y definiciones, pasos o grupos.',
    modeCol: 'Modo',
    doesCol: 'Qué hacen los estudiantes',
    writeCol: 'Qué escribe usted',
    practiseCol: 'Practicar lo que fallé',
    liveCol: 'En vivo en clase',
    yes: 'Sí',
    no: 'No',
    mode_quiz:
      'Responden cada pregunta: eligen una opción, escriben la respuesta, deslizan hasta un número o votan en una encuesta.',
    mode_time_attack: 'Las mismas preguntas contra un reloj de 60 segundos.',
    mode_true_false: 'Deciden si cada afirmación es verdadera o falsa.',
    mode_fill_blanks: 'Escriben la palabra que falta en cada oración.',
    mode_flashcards: 'Voltean cada tarjeta y dicen si la sabían.',
    mode_matching: 'Emparejan cada término con su definición.',
    mode_memory: 'Voltean tarjetas de dos en dos para encontrar cada término y su definición.',
    mode_word_search: 'Buscan los términos escondidos en una sopa de letras.',
    mode_crossword: 'Completan un crucigrama a partir de las definiciones.',
    mode_sequence: 'Ponen los pasos en el orden correcto.',
    mode_drag_drop: 'Colocan cada elemento en su grupo.',
    modesAll:
      'Elija “Todos los modos (elige el estudiante)” y los estudiantes escogen cualquier modo que sirva para lo que usted escribió. Así, un juego de términos y definiciones también se puede jugar como cuestionario.',

    makeTitle: 'Crear un juego',
    make1: 'Abra Juegos. En “Crear un juego”, escriba un título y elija el modo y la clase.',
    make2:
      'Escriba las tarjetas: una pregunta, afirmación, oración, término, paso o grupo por tarjeta. O elija “Editar como texto” y pegue uno por línea.',
    make3:
      'O deje que la IA lo escriba: en “Escribir un juego con IA”, indique un tema y cuántas tarjetas. Usted lee y edita cada tarjeta antes de guardar.',
    make4:
      'Añada una imagen a cualquier tarjeta si ayuda, con una breve descripción para quien no pueda verla. Nunca use fotos en las que aparezcan estudiantes.',
    make5: 'Etiquete las tarjetas con los estándares que practican, si su escuela usa estándares.',
    make6: 'Guarde. Pulse Vista previa para jugarlo usted: las vistas previas nunca se guardan.',
    makeTypes:
      'Las tarjetas de pregunta tienen cuatro tipos: Selección múltiple, Escribir la respuesta (usted indica las respuestas que acepta), Deslizador (un número, con el margen que permita) y Encuesta (sin respuesta correcta; nunca se puntúa).',
    makeExplanations:
      'Los estudiantes aprenden más cuando ven el porqué. Escriba una breve explicación en cada tarjeta, o pulse “Pedir a la IA que escriba explicaciones”: la IA redacta una para cada tarjeta que no la tiene, y usted las edita antes de guardar.',

    ownTitle: 'Los estudiantes juegan por su cuenta',
    own1: 'Dé a los estudiantes sus enlaces: en la clase, abra Enlaces de los estudiantes y créelos. Cada enlace abre la página propia del estudiante; no hay cuenta ni contraseña.',
    own2: 'El juego aparece en Juegos, en la página de cada estudiante de la clase del juego.',
    own3: 'Los estudiantes responden a su ritmo. Al final ven su puntuación y “Repasa tus respuestas”: cada pregunta que fallaron, con la respuesta correcta y su explicación.',
    own4: '“Jugar otra vez” empieza una ronda nueva. La tabla de posiciones nunca muestra nombres completos.',
    ownPractise:
      'En Cuestionario, Contrarreloj, Verdadero o falso, Completa los espacios, Emparejar y Tarjetas, los estudiantes también tienen “Practicar lo que fallé”: una ronda solo con las tarjetas que fallaron, hasta acertarlas todas. Contrarreloj se practica sin reloj. La práctica nunca se guarda: no cambia una puntuación, una nota ni una tarea.',
    ownAnswers:
      'Cuando un juego cuenta como nota y se queda con el mejor intento o con el promedio, los estudiantes ven qué preguntas fallaron pero no las respuestas correctas, para que repetir no suba la nota injustamente. Con “El primer intento”, o con la calificación apagada, sí ven las respuestas y explicaciones.',

    liveTitle: 'Dirigir un juego en vivo',
    liveIntro:
      'Los juegos en vivo funcionan con juegos de Cuestionario, de Verdadero o falso y de Clasificar en grupos, y con juegos de “Todos los modos” hechos de preguntas o afirmaciones.',
    live1:
      'Abra Juegos en vivo y elija el juego. Elija En vivo (todos responden a la vez, en su pizarra) o A su ritmo (cada estudiante juega por su cuenta durante la clase).',
    live2:
      'En un juego en vivo puede elegir un número de equipos. Los estudiantes se reparten en equipos al entrar, y la pizarra muestra la puntuación de cada equipo. Los equipos solo juegan en los juegos en vivo.',
    live3:
      'Empiece. La pizarra muestra el PIN y la dirección que hay que abrir. Los estudiantes la abren en cualquier teléfono o computadora, escriben el PIN y tocan su nombre.',
    live4:
      'Cuando todos hayan entrado, empiece las preguntas. Después de cada una, la pizarra muestra la respuesta correcta y cómo respondió la clase; usted avanza cuando esté listo.',
    live5:
      'Al final ve los resultados finales, la tabla de posiciones y las puntuaciones de los equipos. “Ver lo que escribieron los estudiantes” muestra las respuestas escritas, y “Asignar como tarea” manda el juego a casa.',
    live6: 'Luego, el teléfono de cada estudiante ofrece “Practicar lo que fallé”.',
    liveNote:
      'Los juegos en vivo son para aprender: nunca se convierten en notas. La página de cada juego muestra sus “Resultados en vivo”: las preguntas más difíciles y el acierto de cada estudiante.',

    homeworkTitle: 'Tareas',
    homework1:
      'En la página del juego, en Tarea, elija la fecha de entrega (y una hora, o vence al final del día) y pulse “Asignar como tarea”. El juego necesita una clase.',
    homework2:
      'Los estudiantes la ven arriba en la página de su enlace con “Entrega: …”, y luego “Hecha ✓” cuando juegan. Pueden jugarla tantas veces como quieran, sin reloj en cada pregunta.',
    homework3:
      'Después de la fecha de entrega se puede seguir jugando y queda marcada como tarde. “Cerrar tarea” la quita de las páginas de estudiantes y familias, “Reabrir tarea” la devuelve y “Eliminar tarea” borra solo la tarea, nunca el juego ni sus partidas.',
    homework4:
      '“Ver progreso” muestra a cada estudiante como Hecha, Hecha tarde o Sin empezar, con intentos, mejor puntuación y primera partida, y las preguntas que más estudiantes fallaron en su primer intento (solo cifras, sin nombres).',
    homework5:
      'Las familias la ven en su portal con la fecha de entrega y si está hecha, nunca con una puntuación.',
    homeworkGrading:
      'La tarea no crea una nota por sí sola: si cuenta lo decide el ajuste de Calificación del juego, explicado a continuación.',

    gradingTitle: 'Notas',
    gradingIntro:
      'La calificación está apagada en todo juego nuevo. Actívela solo cuando quiera que un juego cuente.',
    grading1:
      'En la página del juego, en Calificación, marque “Cuenta como nota”, indique los puntos y la categoría de notas, y elija qué intento cuenta: El mejor intento, El primer intento o El promedio de los intentos. Guarde.',
    grading2:
      'A medida que los estudiantes juegan, la tabla Resultados muestra una nota borrador para cada uno.',
    grading3:
      'Revise las notas, cambie las que quiera y pulse “Confirmar notas”. Solo las notas confirmadas llegan a Calificaciones, las boletas de calificaciones y el portal familiar.',
    rulesTitle: 'Cuatro reglas para recordar:',
    rule1: 'Las rondas de práctica y las vistas previas nunca cuentan.',
    rule2: 'Los juegos en vivo nunca se convierten en notas.',
    rule3:
      'Con El mejor intento o El promedio de los intentos, los estudiantes no ven las respuestas correctas después de una ronda. Con El primer intento, sí.',
    rule4:
      'Cambiar la clase de un juego apaga su calificación: la nota pertenecía a la clase anterior.',

    seeTitle: 'Qué ven los estudiantes y las familias',
    seeStudents: 'Los estudiantes, en la página de su enlace:',
    student1:
      'Primero las tareas, con fechas de entrega y “Hecha ✓”; luego las asignaciones, las rutas de aprendizaje y los juegos de la clase.',
    student2:
      'En un juego: una pregunta a la vez, su puntuación, su repaso, “Jugar otra vez” y “Practicar lo que fallé”.',
    student3:
      'En un juego en vivo: el PIN, su nombre de la lista de la clase, la pregunta en su teléfono y su equipo.',
    seeFamilies:
      'Las familias, en el portal familiar: los juegos de tarea con fechas de entrega y si cada uno está hecho, y un resumen de las partidas de su hijo o hija. Las notas de los juegos aparecen solo cuando usted las confirma.',

    faqTitle: 'Preguntas frecuentes',
    q1: '¿La práctica cambia una nota?',
    a1: 'No. Las rondas de práctica y las vistas previas nunca se guardan, así que nunca cambian una puntuación, una nota ni una tarea.',
    q2: '¿Pueden los estudiantes jugar la tarea después de la fecha de entrega?',
    a2: 'Sí. Queda marcada como tarde hasta que usted la cierre. Ciérrela para quitarla de las páginas de los estudiantes.',
    q3: '¿Por qué no puedo asignar una tarea ni activar la calificación?',
    a3: 'El juego necesita una clase. Elija una arriba en la página del juego y guarde.',
    q4: '¿Por qué mis estudiantes no ven las respuestas correctas después de una ronda?',
    a4: 'El juego cuenta como nota y se queda con el mejor intento o con el promedio. Mostrar las respuestas permitiría subir la nota repitiendo. Elija El primer intento, o apague la calificación, para mostrarlas.',
    q5: '¿Qué juegos puedo jugar en vivo?',
    a5: 'Los de Cuestionario, Verdadero o falso y Clasificar en grupos, y los de “Todos los modos” hechos de preguntas o afirmaciones. Todo juego se puede jugar desde los enlaces de los estudiantes y como tarea.',
    q6: '¿Los estudiantes necesitan una cuenta?',
    a6: 'No. Usan su enlace personal, o el PIN y su nombre en un juego en vivo.',
    q7: '¿Qué hace “Todos los modos”?',
    a7: 'Los estudiantes eligen cualquier modo que sirva para lo que usted escribió. Un juego de términos y definiciones también se puede jugar como cuestionario.',
    q8: '¿Quién ve los nombres de los estudiantes?',
    a8: 'Usted. Las tablas de posiciones nunca muestran nombres completos, las preguntas más falladas muestran cifras sin nombres y cada familia ve solo a su hijo o hija.',

    summaryTitle: 'Los juegos de un vistazo',
    summaryIntro: 'Un resumen de una página de la guía de juegos, para imprimir o tener a mano.',
    summaryWays: 'Tres maneras de jugar',
    summaryModes: 'Los 11 modos',
    summaryGrades: 'Notas',
    summaryGradesOff:
      'La calificación está apagada hasta que usted la active, y cuenta solo cuando usted la confirma.',
    summaryFull: 'Leer la guía completa',
  },
};
