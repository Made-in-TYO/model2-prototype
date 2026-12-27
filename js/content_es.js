/*
  Испанские тексты игры модели 2 (для Чили и Перу). Устройство точно такое же, как в content.js: те же ключи в том же порядке, без пометок src и note.
  Этот файл собран из perevod/slovar_es.js командой node perevod/sobrat.js es, править нужно словарь. Меняется русский текст - меняется и этот,
  тест tests/check_lang.js сверяет устройство, вставки и то, что файл собран из словаря.
  Испанский нейтральный латиноамериканский, обращение на usted, без слов, которые выдают пол участника.
  В примере к намерению вместо «весной» написано «в следующем семестре»: в Чили и Перу весна осенью по нашему календарю.
  Анкета переведена с английских пунктов игры (content_en.js), а они взяты из утвержденной таблицы Items и из статей. Готовых опубликованных
  испанских версий этих шкал не нашли, поэтому перевод свой, его проверяют обратным переводом.
*/
window.M2_LANGS = window.M2_LANGS || {};
window.M2_LANGS.es = {
  "start": {
    "kicker": { "text": "ELECCIÓN DE PROGRAMA" },
    "title": { "text": "Elija dónde estudiar" },
    "story": { "text": "Usted dirige una pequeña empresa y ya decidió continuar su formación. El programa “Decisiones gerenciales basadas en datos” se ofrece en tres universidades. Visite cada una, vea cómo es el programa allí y elija dónde estudiar." },
    "terms": { "text": "La participación es voluntaria y anónima, y no influye en sus notas. Le tomará de 15 a 20 minutos." },
    "termsMore": { "text": "No le pedimos su nombre ni sus datos de contacto. Puede salir en cualquier momento: basta con cerrar la página." },
    "ageLabel": { "text": "¿Cuántos años tiene?" },
    "consentLabel": { "text": "Tengo 18 años o más, he leído las condiciones de participación y acepto participar" },
    "needConsent": { "text": "Marque la casilla de consentimiento para empezar." },
    "button": { "text": "Empezar" },
    "under18Title": { "text": "¡Gracias por su interés!" },
    "under18Text": { "text": "En este estudio solo pueden participar personas de 18 años o más. Sus respuestas no se guardaron." }
  },
  "avatar": {
    "title": { "text": "Elija un personaje" },
    "lead": { "text": "Así aparecerá usted en el mapa del campus." },
    "next": { "text": "Siguiente" }
  },
  "concepts": {
    "title": { "text": "Antes de empezar: seis conceptos" },
    "lead": { "text": "Dedique unos dos minutos a leerlos. Volverá a verlos en las preguntas del final." },
    "exampleLabel": { "text": "Ejemplo" },
    "sourceLabel": { "text": "Fuente" },
    "next": { "text": "Siguiente" },
    "back": { "text": "Atrás" },
    "go": { "text": "Ir al mapa" },
    "items": [
      {
        "code": "PVR",
        "name": "Protocolos de verificación",
        "def": "Reglas y pasos para verificar las respuestas de la IA generativa en un programa académico: qué verificar, con qué compararlo y cómo hacerlo. Se recomienda verificar la información de la IA con fuentes externas confiables.",
        "example": "En una farmacia, las reglas exigen que dos empleados revisen cada receta que haya leído la IA.",
        "source": "Kasneci et al., 2023"
      },
      {
        "code": "TR",
        "name": "Transparencia en el uso de la IA",
        "def": "Qué tan completa, clara y precisa le parece la información que la propia organización comparte sobre su uso de la IA en la enseñanza y el aprendizaje.",
        "example": "El sitio web de una escuela de conductores dice claramente en qué clases se usa un simulador con IA y qué hace ese simulador.",
        "source": "Schnackenberg & Tomlinson, 2016"
      },
      {
        "code": "TA",
        "name": "Transparencia de los criterios de evaluación y selección de los trabajos",
        "def": "Qué tan completa, clara y precisa le parece la información sobre quién evalúa los trabajos de los estudiantes, con qué criterios y cómo se seleccionan los mejores. Para que esta información sea completa, clara y precisa, los criterios y las expectativas se describen de forma explícita y con anticipación.",
        "example": "En el sitio web de un concurso de cocina se ve de inmediato quién juzga los platos y por qué motivos se descuentan puntos.",
        "source": "Schnackenberg & Tomlinson, 2016; Jönsson & Prins, 2019"
      },
      {
        "code": "PR",
        "name": "Rigor académico percibido",
        "def": "En qué medida un programa exige que los estudiantes trabajen activamente con contenidos relevantes, apliquen un pensamiento de alto nivel (analizar, comparar, argumentar) y cumplan expectativas altas, pero alcanzables.",
        "example": "En un curso no basta con resumir un tema: usted tiene que encontrar los puntos débiles del argumento de otra persona y defender su propia solución.",
        "source": "Draeger et al., 2013"
      },
      {
        "code": "PIC",
        "name": "Capacidad institucional",
        "def": "Su opinión sobre si una organización tiene las habilidades, las capacidades y las cualidades para hacer bien su trabajo en un área determinada. Aquí, esa área es la enseñanza y el aprendizaje con IA.",
        "example": "Usted le confía a un servicio técnico una reparación difícil de su celular porque sabe que ahí pueden hacer bien ese trabajo.",
        "source": "Mayer, Davis & Schoorman, 1995"
      },
      {
        "code": "INT",
        "name": "Intención de elegir el programa",
        "def": "Un plan consciente de hacer un esfuerzo para inscribirse en el programa.",
        "example": "Usted no solo piensa que un curso es bueno: ya decidió que el próximo semestre se va a inscribir.",
        "source": "Spears & Singh, 2004"
      }
    ]
  },
  "map": {
    "title": { "text": "Campus" },
    "lead": { "text": "Toque un edificio o haga clic en él para entrar. Visite los tres, en cualquier orden." },
    "visited": { "text": "Visitada" },
    "allDone": { "text": "Ya visitó las tres universidades." },
    "toChoice": { "text": "Elegir universidad" }
  },
  "uni": {
    "kicker": { "text": "UNIVERSITY {U}" },
    "lead": { "text": "Toque cada panel o haga clic en él y lea la tarjeta. Después habrá tres preguntas cortas." },
    "ok": { "text": "Entendido" },
    "opened": { "text": "Tarjetas abiertas: {n} de 4" },
    "needOpen": { "text": "Abra las cuatro tarjetas." },
    "toCheck": { "text": "Ir a las preguntas" }
  },
  "cards": {
    "program": {
      "title": { "text": "Programa" },
      "name": { "text": "Decisiones gerenciales basadas en datos" },
      "facts": {
        "text": [
          "6 meses",
          "en línea",
          "6 horas académicas por semana",
          "martes y jueves por la noche"
        ]
      },
      "priceFact": { "text": "60 000 rublos" },
      "aboutTitle": { "text": "Sobre el programa" },
      "about": { "text": "Enseña a analizar los datos de una empresa y a tomar decisiones gerenciales a partir de ellos." },
      "defenseTitle": { "text": "Trabajo final y defensa" },
      "defense": { "text": "Trabajo final: un proyecto con los datos de su empresa. Defensa en línea: presentación de hasta 10 minutos y respuestas a preguntas." }
    },
    "tr": {
      "title": { "text": "Uso de la IA en el programa" },
      "high": [
        {
          "h": { "text": "Dónde se usa la IA" },
          "list": {
            "text": [
              "Un agente de IA responde las preguntas de los estudiantes sobre los materiales de clase",
              "Un módulo aparte enseña a usar la IA en los negocios"
            ]
          },
          "p": { "text": "En las tareas, la IA se puede usar para buscar ideas y preparar borradores." }
        },
        {
          "h": { "text": "Reglas para trabajar con la IA" },
          "p": { "text": "Se debe indicar el uso de la IA." }
        }
      ],
      "low": [
        {
          "h": { "text": "Dónde se usa la IA" },
          "p": { "text": "La IA se usa en algunas partes del programa." }
        },
        {
          "h": { "text": "Reglas para trabajar con la IA" },
          "p": { "text": "Las reglas dependen de la tarea y se comunican durante el programa." }
        }
      ]
    },
    "pvr": {
      "title": { "text": "Reglas para verificar respuestas de IA" },
      "high": {
        "lead": { "text": "Si usa la IA en una tarea, debe verificar la respuesta de la IA en tres pasos antes de entregar el trabajo:" },
        "steps": [
          { "text": "Compare las afirmaciones clave con los datos de la tarea." },
          { "text": "Verifique si la respuesta tiene lógica y no se contradice." },
          { "text": "Indique qué hay que corregir o justificar mejor." }
        ],
        "after": { "text": "Estos pasos se explican en la primera clase." },
        "violation": { "text": "Si se sospecha que no se cumplieron las reglas para trabajar con la IA, el trabajo se analizará en una reunión. Si se confirma el incumplimiento, habrá que rehacer el trabajo." }
      },
      "low": {
        "lead": { "text": "No hay reglas formales para verificar las respuestas de la IA. Cada estudiante decide por su cuenta cómo verificar esas respuestas." }
      }
    },
    "ta": {
      "title": { "text": "Evaluación de los trabajos" },
      "high": [
        {
          "h": { "text": "Quién evalúa los trabajos" },
          "p": { "text": "Un docente del programa evalúa el trabajo final según criterios publicados." }
        },
        {
          "h": { "text": "Criterios de evaluación del trabajo final" },
          "list": {
            "text": [
              "El problema está resuelto por completo: hasta 10 puntos",
              "Las conclusiones están respaldadas por datos: hasta 10 puntos",
              "La solución se presenta con claridad: hasta 10 puntos"
            ]
          },
          "p": { "text": "Los criterios se publican antes de que empiece el programa." }
        },
        {
          "h": { "text": "Puntos y comentarios" },
          "p": { "text": "Usted recibe puntos y comentarios por cada criterio una semana después de la entrega." }
        },
        {
          "h": { "text": "Los mejores trabajos" },
          "p": { "text": "Los tres trabajos con el puntaje total más alto se analizan en la última clase." }
        }
      ],
      "low": [
        {
          "h": { "text": "Quién evalúa los trabajos" },
          "p": { "text": "Un docente del programa evalúa el trabajo final." }
        },
        {
          "h": { "text": "Criterios de evaluación del trabajo final" },
          "p": { "text": "No hay criterios para evaluar los trabajos. Los docentes los evalúan según su propia experiencia." }
        },
        {
          "h": { "text": "Puntos y comentarios" },
          "p": { "text": "La nota del trabajo final se comunica cuando los docentes terminan de evaluarlo." }
        },
        {
          "h": { "text": "Los mejores trabajos" },
          "p": { "text": "Es posible que los mejores trabajos se analicen en una de las clases." }
        }
      ]
    },
    "noInfo": { "text": "University C no informa sobre esto." }
  },
  "check": {
    "title": { "text": "Tres preguntas sobre University {U}" },
    "lead": { "text": "Responda de memoria. No es posible volver a las tarjetas." },
    "submit": { "text": "Responder" },
    "needAll": { "text": "Responda las tres preguntas." },
    "right": { "text": "Correcto" },
    "wrongPrefix": { "text": "La tarjeta decía:" },
    "toMap": { "text": "Ir al mapa" },
    "toChoiceLast": { "text": "Siguiente" },
    "questions": [
      {
        "id": "TR",
        "q": "¿Qué dice University {U} sobre las reglas para trabajar con la IA?",
        "options": {
          "high": "La IA se puede usar para buscar ideas y preparar borradores, y se debe indicar su uso",
          "low": "Las reglas dependen de la tarea y se comunican durante el programa",
          "wrong": "En el programa está prohibido usar la IA",
          "none": "University C no informa sobre esto"
        }
      },
      {
        "id": "PVR",
        "q": "¿Cómo propone University {U} verificar las respuestas de la IA?",
        "options": {
          "high": "En tres pasos que se explican en la primera clase",
          "low": "Cada estudiante decide por su cuenta cómo verificarlas",
          "wrong": "Un docente verifica las respuestas de la IA en lugar del estudiante",
          "none": "University C no informa sobre esto"
        }
      },
      {
        "id": "TA",
        "q": "¿Qué dice University {U} sobre los criterios para evaluar el trabajo final?",
        "options": {
          "high": "Hay tres criterios de hasta 10 puntos cada uno, publicados antes de que empiece el programa",
          "low": "No hay criterios, y los docentes evalúan los trabajos según su propia experiencia",
          "wrong": "Los criterios se comunican durante el programa",
          "none": "University C no informa sobre esto"
        }
      }
    ]
  },
  "choice": {
    "kicker": { "text": "YA VISITÓ LAS TRES UNIVERSIDADES" },
    "title": { "text": "¿Dónde va a estudiar?" },
    "button": { "text": "Elegir" },
    "note": { "text": "Las siguientes preguntas son sobre el programa que elija." },
    "needChoice": { "text": "Elija una universidad." }
  },
  "survey": {
    "instruction": { "text": "Usted eligió el programa de University {U}. Responda las preguntas sobre este programa. Indique en qué medida está de acuerdo con cada afirmación." },
    "scale": {
      "text": [
        "Totalmente en desacuerdo",
        "En desacuerdo",
        "Algo en desacuerdo",
        "Ni de acuerdo ni en desacuerdo",
        "Algo de acuerdo",
        "De acuerdo",
        "Totalmente de acuerdo"
      ]
    },
    "page": { "text": "Parte {n} de 6" },
    "remind": { "text": "Volver a ver las tarjetas" },
    "remindClose": { "text": "Ocultar las tarjetas" },
    "next": { "text": "Siguiente" },
    "back": { "text": "Atrás" },
    "needAll": { "text": "Marque una respuesta para cada afirmación de esta pantalla." }
  },
  "intent": {
    "instruction": { "text": "Imagine que estos programas existen de verdad y que ahora está eligiendo un programa para usted. Evalúe su intención de inscribirse en el programa de University {U} tal como se describió en el juego." },
    "remind": { "text": "Volver a ver las tarjetas" },
    "remindClose": { "text": "Ocultar las tarjetas" },
    "next": { "text": "Terminar" },
    "back": { "text": "Atrás" },
    "needAll": { "text": "Marque su respuesta en las cinco escalas." }
  },
  "final": {
    "kicker": { "text": "JUEGO COMPLETADO" },
    "title": { "text": "¡Gracias por jugar!" },
    "aboutTitle": { "text": "Qué investigamos" },
    "about": { "text": "Investigamos si la información clara sobre el trabajo con la IA y sobre los criterios de evaluación, junto con el apoyo para verificar las respuestas de la IA, se relaciona con tres cosas: qué tan riguroso parece un programa, qué tan competente parece una universidad y qué programa eligen las personas." },
    "saved": { "text": "Sus respuestas se guardaron. Ya puede cerrar esta página." },
    "savePending": { "text": "Estamos guardando sus respuestas. No cierre esta página, por favor." },
    "saveError": { "text": "No se pudieron guardar sus respuestas. Revise su conexión a internet y presione el botón otra vez." },
    "retry": { "text": "Enviar otra vez" },
    "again": { "text": "Jugar otra vez" },
    "already": { "text": "Usted ya completó el juego en este dispositivo. ¡Gracias!" }
  },
  "sound": {
    "on": { "text": "Desactivar la música y los sonidos" },
    "off": { "text": "Activar la música y los sonidos" }
  },
  "items": [
    {
      "code": "PVR",
      "type": "agree",
      "items": [
        { "code": "PVR1", "text": "En los cursos de este programa se espera que los resultados que entrega la IA generativa se verifiquen con fuentes confiables." },
        { "code": "PVR2", "text": "Los docentes de este programa orientarán a los estudiantes sobre cómo verificar las respuestas que da la IA." },
        { "code": "PVR3", "text": "Los docentes de este programa darán orientación sobre cómo evaluar o interpretar el contenido generado por la IA." },
        { "code": "PVR4", "text": "Los docentes de este programa explicarán con claridad cómo esperan que los estudiantes corrijan o mejoren su trabajo después de usar la IA generativa." },
        { "code": "PVR5", "text": "Tengo claras las pautas de University A sobre la IA generativa y la integridad académica." },
        { "code": "PVR6", "text": "Tengo claro cómo actuarán los docentes de este programa si sospechan que se usó la IA generativa de forma inadecuada en clase." }
      ]
    },
    {
      "code": "TR",
      "type": "agree",
      "items": [
        { "code": "TR1", "text": "Tengo toda la información de University A que necesito sobre el uso de la IA en la enseñanza y el aprendizaje." },
        { "code": "TR2", "text": "University A ofrece suficiente información sobre el uso de la IA en la enseñanza y el aprendizaje." },
        { "code": "TR3", "text": "La información que ofrece University A sobre el uso de la IA en la enseñanza y el aprendizaje es comprensible." },
        { "code": "TR4", "text": "La información de University A sobre el uso de la IA en la enseñanza y el aprendizaje es clara." },
        { "code": "TR5", "text": "La información de University A sobre el uso de la IA en la enseñanza y el aprendizaje parece verdadera." },
        { "code": "TR6", "text": "La información de University A sobre el uso de la IA en la enseñanza y el aprendizaje parece correcta." }
      ]
    },
    {
      "code": "TA",
      "type": "agree",
      "items": [
        { "code": "TA1", "text": "Tengo toda la información de University A que necesito sobre los criterios del programa para evaluar los trabajos y seleccionar los mejores." },
        { "code": "TA2", "text": "University A ofrece suficiente información sobre los criterios del programa para evaluar los trabajos y seleccionar los mejores." },
        { "code": "TA3", "text": "La información que ofrece University A sobre los criterios del programa para evaluar los trabajos y seleccionar los mejores es comprensible." },
        { "code": "TA4", "text": "La información de University A sobre los criterios del programa para evaluar los trabajos y seleccionar los mejores es clara." },
        { "code": "TA5", "text": "La información de University A sobre los criterios del programa para evaluar los trabajos y seleccionar los mejores parece verdadera." },
        { "code": "TA6", "text": "La información de University A sobre los criterios del programa para evaluar los trabajos y seleccionar los mejores parece correcta." }
      ]
    },
    {
      "code": "PR",
      "type": "agree",
      "items": [
        { "code": "PR1", "text": "Los docentes de este programa pedirán a los estudiantes que señalen cualquier error de razonamiento en las ideas básicas, los principios o los puntos de vista que se presenten en los cursos." },
        { "code": "PR2", "text": "Los docentes de este programa pedirán a los estudiantes que argumenten a favor o en contra de un punto de vista determinado." },
        { "code": "PR3", "text": "Los exámenes o las tareas de este programa exigirán que los estudiantes comparen o contrasten temas o ideas de un curso." },
        { "code": "PR4", "text": "Los exámenes o las tareas de este programa exigirán que los estudiantes señalen las fortalezas y las debilidades de un argumento o punto de vista determinado." },
        { "code": "PR5", "text": "Los exámenes o las tareas de este programa exigirán que los estudiantes argumenten a favor o en contra de un punto de vista determinado y defiendan sus argumentos." }
      ]
    },
    {
      "code": "PIC",
      "type": "agree",
      "items": [
        { "code": "PIC1", "text": "University A tiene mucha capacidad para hacer su trabajo en la enseñanza y el aprendizaje con IA." },
        { "code": "PIC2", "text": "University A es conocida por lograr lo que se propone en la enseñanza y el aprendizaje con IA." },
        { "code": "PIC3", "text": "University A sabe mucho sobre el trabajo que hay que hacer en la enseñanza y el aprendizaje con IA." },
        { "code": "PIC4", "text": "Confío mucho en las habilidades de University A en la enseñanza y el aprendizaje con IA." },
        { "code": "PIC5", "text": "University A tiene capacidades especializadas en la enseñanza y el aprendizaje con IA que pueden mejorar los resultados de aprendizaje de los estudiantes." },
        { "code": "PIC6", "text": "University A está bien preparada para la enseñanza y el aprendizaje con IA." }
      ]
    },
    {
      "code": "INT",
      "type": "bipolar",
      "items": [
        { "code": "INT1", "left": "Nunca me inscribiré", "right": "Sin duda me inscribiré" },
        { "code": "INT2", "left": "Definitivamente no tengo intención de inscribirme", "right": "Definitivamente tengo intención de inscribirme" },
        { "code": "INT3", "left": "Interés muy bajo en inscribirme en este programa", "right": "Interés muy alto en inscribirme en este programa" },
        { "code": "INT4", "left": "Definitivamente no me inscribiré", "right": "Definitivamente me inscribiré" },
        { "code": "INT5", "left": "Probablemente no me inscribiré", "right": "Probablemente me inscribiré" }
      ]
    }
  ],
  "extra": {
    "ageOptions": {
      "options": [
        { "value": "under18", "label": "Menos de 18" },
        { "value": "18-20", "label": "18-20" },
        { "value": "21-23", "label": "21-23" },
        { "value": "24-26", "label": "24-26" },
        { "value": "27-30", "label": "27-30" },
        { "value": "31-40", "label": "31-40" },
        { "value": "41+", "label": "41 o más" }
      ]
    },
    "progress": {
      "text": [
        "Conceptos",
        "Universidades {n}/3",
        "Elección",
        "Preguntas",
        "Fin"
      ]
    },
    "appTitle": { "text": "Elección de programa" },
    "mapCounter": { "text": "Universidades {n}/3" },
    "needAge": { "text": "Elija su edad." },
    "loading": { "text": "Cargando..." },
    "uniName": { "text": "University {U}" },
    "loadError": { "text": "El juego no se cargó por completo. Revise su conexión a internet y actualice la página." },
    "loadRetry": { "text": "Actualizar la página" },
    "noscript": { "text": "Para jugar, active JavaScript en su navegador." },
    "avatarLabel": { "text": "Personaje {n} de 6" },
    "langChange": { "text": "Idioma" }
  }
};
