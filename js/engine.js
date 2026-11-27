/**
 * Motor determinista de triaje y detección de riesgos éticos en requisitos con IA.
 * Cubre 100% de los 52 subpilares del libro de códigos fijo (40 a nivel de requisito + 12 organizacionales).
 */
(function (global) {
  "use strict";

  const ORGANIZATIONAL_IDS = new Set([
    "1.5", "1.6", "2.4", "2.8", "3.5", "4.5",
    "5.1", "5.2", "6.3", "6.5", "6.6", "7.1"
  ]);

  const MIXED_IDS = new Set([
    "1.2", "1.4", "2.1", "2.2", "2.7", "4.2", "4.3", "5.7"
  ]);

  // Cuestionario adaptativo en lenguaje cotidiano (sin jerga ética)
  const QUESTIONS = [
    {
      id: "q1",
      block: 1,
      blockTitle: "1. Naturaleza y alcance del requisito",
      type: "single",
      label: "¿Qué tipo de función describe este requisito?",
      help: "Elige la opción que mejor refleje lo que hace el software en este requisito.",
      options: [
        { v: "crud", t: "Operación básica (guardar, mostrar, editar, buscar o login sin IA)" },
        { v: "ai_assist", t: "Asiste o sugiere (IA recomienda, resume o alerta, pero una persona decide)" },
        { v: "ai_decide", t: "Evalúa o decide (IA clasifica, puntúa, prioriza, aprueba o actúa sola)" },
        { v: "ai_interact", t: "Interactúa o genera (chatbot, voz, texto, imagen o análisis de personas)" },
        { v: "infra", t: "Infraestructura o mantenimiento técnico (monitoreo, logs, predicción de fallas)" }
      ]
    },
    {
      id: "q2",
      block: 1,
      blockTitle: "1. Naturaleza y alcance del requisito",
      type: "multi",
      exclusive: "ninguna_persona",
      label: "¿Sobre quién impacta o actúa este requisito?",
      help: "Puedes marcar más de una opción.",
      options: [
        { v: "personas", t: "Personas usuarias, clientes, ciudadanos o trabajadores" },
        { v: "vulnerables", t: "Grupos vulnerables (menores, pacientes, adultos mayores, discapacidad, minorías)" },
        { v: "ninguna_persona", t: "Solo máquinas, inventario, catálogo o procesos internos sin efecto en personas" }
      ]
    },
    {
      id: "q3",
      block: 1,
      blockTitle: "1. Naturaleza y alcance del requisito",
      type: "multi",
      exclusive: "general",
      label: "¿En qué ámbito ocurre principalmente?",
      help: "Marca los dominios que apliquen; si no es ninguno específico, deja Uso general.",
      options: [
        { v: "general", t: "Uso general / comercial / administrativo" },
        { v: "salud", t: "Salud o bienestar médico" },
        { v: "educacion", t: "Educación, formación o evaluación académica" },
        { v: "empleo", t: "Trabajo, contratación o evaluación laboral" },
        { v: "justicia_publico", t: "Sector público, justicia, créditos, seguridad o beneficios sociales" },
        { v: "ambiente", t: "Medioambiente, energía, clima o alto consumo de cómputo" },
        { v: "cultura_medios", t: "Cultura, propiedad intelectual, noticias o medios de comunicación" }
      ]
    },
    {
      id: "q4",
      block: 2,
      blockTitle: "2. Datos y privacidad",
      type: "single",
      showIf: (a) => a.q1 !== "crud" || hasAny(a.q2, ["personas", "vulnerables"]),
      label: "¿Maneja datos personales, sensibles o de comportamiento?",
      help: "Incluye nombres, RUT/DNI, ubicación, historial, biometría, salud o preferencias.",
      options: [
        { v: "no", t: "No maneja datos de personas" },
        { v: "personales", t: "Sí, datos personales básicos o de uso (nombre, correo, historial)" },
        { v: "sensibles", t: "Sí, datos sensibles o biométricos (salud, rostro/voz, menores, perfilamiento)" }
      ]
    },
    {
      id: "q5",
      block: 2,
      blockTitle: "2. Datos y privacidad",
      type: "multi",
      exclusive: "ninguna",
      showIf: (a) => (a.q1 !== "crud" || hasAny(a.q2, ["personas", "vulnerables"])) && a.q4 !== "no",
      label: "¿Qué resguardos de datos YA están escritos en el requisito?",
      help: "Marca solo lo que el requisito exige explícitamente hoy.",
      options: [
        { v: "priv_diseno", t: "Minimización, anonimización o privacidad desde el diseño" },
        { v: "calidad_datos", t: "Control de calidad, limpieza y origen confiable de los datos" },
        { v: "seguridad_datos", t: "Cifrado, control de acceso y protección contra reidentificación" },
        { v: "ninguna", t: "Ninguno especificado aún" }
      ]
    },
    {
      id: "q6",
      block: 3,
      blockTitle: "3. Impacto en personas y derechos",
      type: "single",
      showIf: (a) => hasAny(a.q2, ["personas", "vulnerables"]) || ["ai_assist", "ai_decide", "ai_interact"].includes(a.q1),
      label: "Si el sistema falla o se equivoca aquí, ¿qué tan grave sería el impacto?",
      help: "Piensa en el peor escenario razonable para una persona afectada.",
      options: [
        { v: "bajo", t: "Bajo: molestia menor, fácil de corregir manualmente" },
        { v: "medio", t: "Medio: pérdida de tiempo, error económico moderado o mala experiencia" },
        { v: "alto", t: "Alto: discriminación, pérdida de empleo/servicio, daño físico/médico o vulneración de derechos" }
      ]
    },
    {
      id: "q7",
      block: 3,
      blockTitle: "3. Impacto en personas y derechos",
      type: "multi",
      exclusive: "ninguno",
      showIf: (a) => hasAny(a.q2, ["personas", "vulnerables"]) || ["ai_assist", "ai_decide", "ai_interact"].includes(a.q1),
      label: "¿Podría darse alguna de estas situaciones críticas?",
      help: "Marca solo si aplica al funcionamiento descrito.",
      options: [
        { v: "vigilancia", t: "Vigilancia, seguimiento continuo o identificación biométrica de personas" },
        { v: "encubierto", t: "La persona podría no notar que interactúa con o es evaluada por una IA" },
        { v: "manipulacion", t: "Podría inducir conductas, crear dependencia o limitar la libre elección" },
        { v: "puntuacion_social", t: "Puntúa o clasifica personas para dar o restringir acceso a derechos o servicios" },
        { v: "ninguno", t: "Ninguna de estas" }
      ]
    },
    {
      id: "q8",
      block: 3,
      blockTitle: "3. Impacto en personas y derechos",
      type: "multi",
      exclusive: "ninguno",
      showIf: (a) => hasAny(a.q2, ["personas", "vulnerables"]) || ["ai_assist", "ai_decide", "ai_interact"].includes(a.q1),
      label: "¿Podría generar trato desigual o brechas entre grupos?",
      help: "Considera los datos de entrada y quiénes usarán o recibirán los resultados.",
      options: [
        { v: "sesgo_datos", t: "Usa datos históricos/demográficos con riesgo de sesgo hacia ciertos grupos" },
        { v: "genero", t: "Puede afectar la igualdad de género o reproducir sesgos de género" },
        { v: "accesibilidad", t: "Podría excluir a personas con discapacidad, adultos mayores o baja alfabetización digital" },
        { v: "socioeconomico", t: "Podría ampliar brechas económicas o desplazar puestos de trabajo" },
        { v: "ninguno", t: "No aplica" }
      ]
    },
    {
      id: "q9",
      block: 4,
      blockTitle: "4. Control humano y transparencia",
      type: "multi",
      exclusive: "ninguno",
      showIf: (a) => a.q1 !== "crud" || a.q6 !== "bajo",
      label: "¿Qué controles humanos y de transparencia YA incluye el requisito?",
      help: "Marca solo lo que ya está asegurado en la especificación.",
      options: [
        { v: "supervision_humana", t: "Una persona supervisa, puede intervenir, revertir o detener el sistema" },
        { v: "explicacion", t: "El sistema explica de forma comprensible por qué entrega un resultado" },
        { v: "aviso_ia", t: "Se informa claramente al usuario que hay una IA y sus limitaciones/riesgos" },
        { v: "reparacion", t: "Existe un mecanismo claro para apelar, reclamar o reparar errores" },
        { v: "trazabilidad", t: "Guarda registro auditable (logs) de datos, entradas y decisiones" },
        { v: "ninguno", t: "Ninguno especificado aún" }
      ]
    },
    {
      id: "q10",
      block: 5,
      blockTitle: "5. Seguridad técnica, roles y cumplimiento",
      type: "multi",
      exclusive: "ninguno",
      showIf: (a) => a.q1 !== "crud" || a.q6 === "alto" || hasAny(a.q3, ["salud", "justicia_publico", "empleo"]),
      label: "¿Qué medidas técnicas y de responsabilidad YA contempla el requisito?",
      help: "Marca solo lo que ya está cubierto.",
      options: [
        { v: "robustez", t: "Resistencia a fallos/ataques y plan de respaldo o apagado seguro" },
        { v: "validacion", t: "Pruebas internas de precisión, fiabilidad y equidad por subgrupos" },
        { v: "auditoria", t: "Auditoría o validación independiente externa" },
        { v: "roles", t: "Define quién es responsable en cada etapa y si corresponde usar IA aquí" },
        { v: "participacion", t: "Contempla consultar o involucrar a personas o comunidades afectadas" },
        { v: "normativa", t: "Cumplimiento legal y de derechos de autor/propiedad intelectual" },
        { v: "criterios_eticos", t: "Criterios éticos adicionales más allá de la ley y evaluación de impacto en derechos" },
        { v: "ninguno", t: "Ninguno especificado aún" }
      ]
    }
  ];

  // Preguntas organizacionales (12 subpilares a nivel de proyecto)
  const ORG_QUESTIONS = [
    { id: "1.5", label: "¿El proyecto cuenta con evaluación de impacto ético, indicadores de seguimiento continuo y listas de verificación durante todo el ciclo de vida?" },
    { id: "1.6", label: "¿Existe una estructura de gobernanza organizacional/institucional clara para supervisar los sistemas de IA?" },
    { id: "2.4", label: "¿La organización tiene un compromiso ético explícito que priorice derechos humanos y valores por sobre la ganancia?" },
    { id: "2.8", label: "¿Se mide la confianza pública y se evita proyectar una falsa objetividad del sistema ante la sociedad?" },
    { id: "3.5", label: "¿Los equipos de diseño, desarrollo y gestión de riesgos son diversos en lo demográfico y multidisciplinarios?" },
    { id: "4.5", label: "¿La investigación y desarrollo sigue lineamientos de I+D responsable?" },
    { id: "5.1", label: "¿El proyecto parte de un marco explícito de valores y principios éticos para resolver tensiones?" },
    { id: "5.2", label: "¿Se practica diseño ético centrado en las personas y cultura ética permanente en el equipo?" },
    { id: "6.3", label: "¿Se aplica gestión continua de riesgos a largo plazo y principio de precaución en todo el ciclo de vida?" },
    { id: "6.5", label: "¿El producto se alinea con estándares técnicos internacionales y regulación aplicable de producto?" },
    { id: "6.6", label: "¿Se documentan y equilibran explícitamente las compensaciones entre valores (ej. privacidad vs. precisión o equidad)?" },
    { id: "7.1", label: "¿El proyecto define qué enfoque técnico de transparencia aplica según el tipo de modelo y contexto?" }
  ];

  function hasAny(arr, vals) {
    if (!Array.isArray(arr)) return false;
    return vals.some((v) => arr.includes(v));
  }

  function has(arr, val) {
    return Array.isArray(arr) && arr.includes(val);
  }

  function defaultAnswers() {
    return {
      q1: "crud",
      q2: ["ninguna_persona"],
      q3: ["general"],
      q4: "no",
      q5: ["ninguna"],
      q6: "bajo",
      q7: ["ninguno"],
      q8: ["ninguno"],
      q9: ["ninguno"],
      q10: ["ninguno"]
    };
  }

  // Reglas deterministas para los 40 subpilares evaluables desde requisitos.
  // Cada regla retorna { id, score, reason, action } si se activa.
  const RULES = [
    // PILAR 1
    {
      id: "1.1",
      eval: (a) => {
        if ((a.q1 === "ai_decide" || a.q6 === "alto") && !has(a.q9, "supervision_humana")) {
          return {
            score: a.q1 === "ai_decide" ? 10 : 8,
            reason: "Toma decisiones o tiene alto impacto sin supervisión humana ni capacidad de intervención.",
            action: "Definir supervisión humana (human-in-the-loop / on-the-loop) y opción de revertir o detener."
          };
        }
      }
    },
    {
      id: "1.2",
      eval: (a) => {
        if (a.q1 === "ai_decide" && a.q6 === "alto" && !has(a.q10, "roles")) {
          return {
            score: 8,
            reason: "Decisión automatizada de alto impacto sin atribución clara de responsabilidad operativa.",
            action: "Asignar responsable operativo del resultado y mecanismo de rendición de cuentas."
          };
        }
      }
    },
    {
      id: "1.3",
      eval: (a) => {
        const reg = hasAny(a.q3, ["salud", "justicia_publico", "empleo"]);
        if (a.q6 === "alto" && (reg || a.q1 === "infra") && (!has(a.q10, "validacion") || !has(a.q10, "robustez"))) {
          return {
            score: 8,
            reason: "El alto riesgo sectorial o de infraestructura exige controles proporcionales al riesgo.",
            action: "Calibrar controles de validación y monitoreo proporcionales al impacto potencial."
          };
        }
      }
    },
    {
      id: "1.4",
      eval: (a) => {
        const reg = hasAny(a.q3, ["salud", "justicia_publico", "empleo"]);
        if ((a.q6 === "alto" || reg) && a.q1 === "ai_decide" && !has(a.q10, "auditoria")) {
          return {
            score: 7,
            reason: "Decisiones automatizadas en ámbito sensible sin validación o auditoría independiente.",
            action: "Incluir auditabilidad y validación independiente previa al despliegue."
          };
        }
      }
    },
    {
      id: "1.7",
      eval: (a) => {
        const reg = hasAny(a.q3, ["salud", "justicia_publico", "empleo"]);
        if (reg && a.q1 !== "crud" && !has(a.q10, "normativa")) {
          return {
            score: 7,
            reason: "Ámbito regulado con IA sin verificación de normativa y requisitos de IA fiable.",
            action: "Verificar cumplimiento regulatorio aplicable y documentar equilibrio entre requisitos."
          };
        }
      }
    },

    // PILAR 2
    {
      id: "2.1",
      eval: (a) => {
        if (["ai_decide", "ai_assist"].includes(a.q1) && a.q6 !== "bajo" && !has(a.q10, "roles")) {
          return {
            score: 6,
            reason: "No define reparto de roles entre quienes diseñan, operan y deciden usar la IA.",
            action: "Especificar qué rol aprueba el uso de IA y quién responde por su operación."
          };
        }
      }
    },
    {
      id: "2.2",
      eval: (a) => {
        if (hasAny(a.q2, ["personas", "vulnerables"]) && a.q6 === "alto" && !has(a.q9, "reparacion")) {
          return {
            score: 8,
            reason: "Posible daño grave a personas sin mecanismo de apelación o reparación.",
            action: "Incorporar canal de reclamo, revisión humana y proceso de reparación de daños."
          };
        }
      }
    },
    {
      id: "2.3",
      eval: (a) => {
        if (a.q1 === "ai_decide" && a.q6 === "alto" && !has(a.q10, "criterios_eticos")) {
          return {
            score: 6,
            reason: "En decisiones críticas, cumplir la ley o un estándar mínimo no agota la responsabilidad ética.",
            action: "Evaluar si es éticamente pertinente delegar esta función a IA más allá del mínimo legal."
          };
        }
      }
    },
    {
      id: "2.5",
      eval: (a) => {
        if (["ai_assist", "ai_interact"].includes(a.q1) && a.q6 !== "bajo" && !has(a.q9, "aviso_ia")) {
          return {
            score: 6,
            reason: "No informa riesgos residuales ni limitaciones del sistema a usuarios afectados.",
            action: "Documentar y comunicar claramente limitaciones y riesgos residuales."
          };
        }
      }
    },
    {
      id: "2.6",
      eval: (a) => {
        const reg = hasAny(a.q3, ["salud", "justicia_publico", "empleo"]);
        if (a.q1 === "ai_decide" && (reg || a.q6 === "alto") && !has(a.q9, "explicacion")) {
          return {
            score: 9,
            reason: "Decisiones que afectan derechos o servicios requieren explicabilidad para poder impugnarlas.",
            action: "Exigir explicación comprensible de los factores que determinaron el resultado."
          };
        }
      }
    },
    {
      id: "2.7",
      eval: (a) => {
        if (has(a.q2, "vulnerables") && hasAny(a.q3, ["justicia_publico", "educacion", "salud"]) && !has(a.q10, "participacion")) {
          return {
            score: 6,
            reason: "Impacta grupos vulnerables en servicios críticos sin consulta ni retroalimentación externa.",
            action: "Incluir instancias de consulta o retroalimentación con las comunidades afectadas."
          };
        }
      }
    },

    // PILAR 3
    {
      id: "3.1",
      eval: (a) => {
        if (has(a.q8, "sesgo_datos") && !has(a.q5, "calidad_datos")) {
          return {
            score: 7,
            reason: "Usa datos históricos o demográficos con riesgo de reproducir y amplificar sesgos.",
            action: "Auditar sesgos en datos de entrenamiento y documentar limitaciones de representatividad."
          };
        }
      }
    },
    {
      id: "3.2",
      eval: (a) => {
        if ((has(a.q8, "sesgo_datos") || (a.q6 === "alto" && has(a.q2, "vulnerables"))) && !has(a.q10, "validacion")) {
          return {
            score: 8,
            reason: "Riesgo de discriminación o daño diferencial a subgrupos sin pruebas de mitigación.",
            action: "Realizar auditoría de sesgos por subgrupos y definir métricas de corrección."
          };
        }
      }
    },
    {
      id: "3.3",
      eval: (a) => {
        if (a.q1 === "ai_decide" && has(a.q8, "sesgo_datos") && !has(a.q10, "validacion")) {
          return {
            score: 6,
            reason: "En decisiones automatizadas con riesgo de sesgo se debe definir la métrica de equidad.",
            action: "Definir formalmente el criterio de equidad (individual vs. grupal) antes de validar."
          };
        }
      }
    },
    {
      id: "3.4",
      eval: (a) => {
        if (has(a.q8, "genero") && !has(a.q10, "validacion")) {
          return {
            score: 8,
            reason: "Presenta riesgo específico de reproducir o ampliar sesgos de género.",
            action: "Evaluar desempeño desagregado por género y prevenir sesgos en datos y resultados."
          };
        }
      }
    },
    {
      id: "3.6",
      eval: (a) => {
        if ((has(a.q2, "vulnerables") || has(a.q8, "accesibilidad")) && !has(a.q10, "participacion")) {
          return {
            score: has(a.q2, "vulnerables") ? 8 : 7,
            reason: "Involucra grupos vulnerables o barreras de accesibilidad y diseño universal.",
            action: "Garantizar accesibilidad universal, pruebas con grupos diversos y protección reforzada."
          };
        }
      }
    },
    {
      id: "3.7",
      eval: (a) => {
        if ((has(a.q8, "socioeconomico") || (has(a.q3, "empleo") && a.q1 === "ai_decide")) && !has(a.q10, "criterios_eticos")) {
          return {
            score: 6,
            reason: "Posible impacto en desigualdad socioeconómica o desplazamiento por automatización.",
            action: "Evaluar efectos distributivos y medidas de colaboración humano-máquina."
          };
        }
      }
    },

    // PILAR 4
    {
      id: "4.1",
      eval: (a) => {
        if (has(a.q7, "manipulacion") && !has(a.q10, "criterios_eticos")) {
          return {
            score: 7,
            reason: "Riesgo de deterioro del bienestar psicosocial o dependencia por diseño persuasivo.",
            action: "Evaluar equilibrio entre oportunidades y bienestar psicosocial."
          };
        }
      }
    },
    {
      id: "4.2",
      eval: (a) => {
        if (has(a.q8, "accesibilidad") && has(a.q8, "socioeconomico") && !has(a.q10, "participacion")) {
          return {
            score: 6,
            reason: "Riesgo de ampliar brechas digitales o exclusión sin participación de actores afectados.",
            action: "Incorporar mecanismos de inclusión y participación para reducir brechas."
          };
        }
      }
    },
    {
      id: "4.3",
      eval: (a) => {
        if (has(a.q3, "educacion") && a.q1 !== "crud" && !has(a.q10, "participacion")) {
          return {
            score: 6,
            reason: "Aplicación con IA en contexto educativo: requiere resguardos de inclusión y alfabetización.",
            action: "Asegurar inclusión educativa, sensibilización y transparencia pedagógica."
          };
        }
      }
    },
    {
      id: "4.4",
      eval: (a) => {
        if (has(a.q3, "salud") && a.q1 !== "crud" && (!has(a.q10, "auditoria") || !has(a.q9, "supervision_humana"))) {
          return {
            score: 9,
            reason: "Ámbito de salud con IA: sujeto a ética médica específica y alto riesgo clínico.",
            action: "Aplicar validación clínica rigurosa y supervisión profesional obligatoria."
          };
        }
      }
    },
    {
      id: "4.6",
      eval: (a) => {
        if (has(a.q3, "ambiente") && !has(a.q10, "criterios_eticos")) {
          return {
            score: 7,
            reason: "Impacto ambiental o energético asociado al cómputo o dominio climático.",
            action: "Medir y optimizar huella energética/ambiental de la solución."
          };
        }
      }
    },
    {
      id: "4.7",
      eval: (a) => {
        if (has(a.q3, "empleo") && a.q1 !== "crud" && (!has(a.q9, "supervision_humana") || !has(a.q10, "normativa"))) {
          return {
            score: 8,
            reason: "Ámbito laboral con IA: afecta contratación, evaluación o reconversión de trabajadores.",
            action: "Asegurar no discriminación laboral, supervisión humana y protección de derechos."
          };
        }
      }
    },
    {
      id: "4.8",
      eval: (a) => {
        if (has(a.q3, "cultura_medios") && !has(a.q10, "normativa")) {
          return {
            score: 7,
            reason: "Posible afectación a propiedad intelectual, patrimonio o diversidad cultural.",
            action: "Respetar derechos de autor/propiedad intelectual y diversidad cultural."
          };
        }
      }
    },

    // PILAR 5
    {
      id: "5.3",
      eval: (a) => {
        if (hasAny(a.q7, ["puntuacion_social", "vigilancia"])) {
          return {
            score: 9,
            reason: "Riesgo directo de cosificación o vulneración de la dignidad humana.",
            action: "Revisar si el requisito respeta la dignidad humana como límite no negociable."
          };
        }
      }
    },
    {
      id: "5.4",
      eval: (a) => {
        if (has(a.q7, "manipulacion") || (a.q1 === "ai_decide" && a.q6 === "alto" && !has(a.q9, "supervision_humana"))) {
          return {
            score: 9,
            reason: "Riesgo de erosión de la autonomía o delegación excesiva sin control humano.",
            action: "Garantizar consentimiento libre, reversibilidad y control efectivo de la persona."
          };
        }
      }
    },
    {
      id: "5.5",
      eval: (a) => {
        if (((has(a.q3, "justicia_publico") && a.q1 !== "crud") || has(a.q7, "vigilancia")) && (!has(a.q10, "normativa") || !has(a.q10, "criterios_eticos"))) {
          return {
            score: 8,
            reason: "Impacto en derechos civiles, Estado de Derecho o libertades ciudadanas.",
            action: "Validar legalidad estricta, proporcionalidad democrática y garantías procesales."
          };
        }
      }
    },
    {
      id: "5.6",
      eval: (a) => {
        if (hasAny(a.q7, ["vigilancia", "encubierto", "puntuacion_social"])) {
          return {
            score: 10,
            critical: true,
            reason: "ALERTA CRÍTICA: Posible uso incompatible con derechos fundamentales (vigilancia, sistema encubierto o puntuación ciudadana).",
            action: "Detener o rediseñar el requisito: verificar prohibiciones regulatorias antes de continuar."
          };
        }
      }
    },
    {
      id: "5.7",
      eval: (a) => {
        if (a.q6 === "alto" && (has(a.q3, "justicia_publico") || has(a.q2, "vulnerables")) && !has(a.q10, "criterios_eticos")) {
          return {
            score: 7,
            reason: "Requiere evaluación formal de impacto en derechos humanos y mecanismos de remedio.",
            action: "Realizar Evaluación de Impacto en Derechos Fundamentales y habilitar remedio."
          };
        }
      }
    },
    {
      id: "5.8",
      eval: (a) => {
        if (a.q4 === "sensibles" && !has(a.q5, "priv_diseno")) {
          return {
            score: 8,
            reason: "Datos sensibles sin privacidad desde el diseño como salvaguarda de autonomía y dignidad.",
            action: "Incorporar minimización y privacidad desde el diseño."
          };
        }
      }
    },
    {
      id: "5.9",
      eval: (a) => {
        if (a.q4 === "sensibles" && (has(a.q3, "justicia_publico") || has(a.q7, "vigilancia")) && !has(a.q10, "criterios_eticos")) {
          return {
            score: 7,
            reason: "Tensión directa entre privacidad individual y requerimientos de seguridad o legalidad.",
            action: "Documentar ponderación de proporcionalidad entre seguridad y privacidad."
          };
        }
      }
    },

    // PILAR 6
    {
      id: "6.1",
      eval: (a) => {
        if ((a.q6 === "alto" || a.q1 === "infra") && !has(a.q10, "robustez")) {
          return {
            score: a.q6 === "alto" ? 9 : 6,
            reason: "Sistema crítico o de infraestructura sin robustez técnica, resistencia a ataques ni apagado seguro.",
            action: "Definir plan de contingencia, seguridad ante adversarios y modo de fallo seguro."
          };
        }
      }
    },
    {
      id: "6.2",
      eval: (a) => {
        if (["ai_decide", "infra"].includes(a.q1) && a.q6 !== "bajo" && !has(a.q10, "validacion")) {
          return {
            score: 7,
            reason: "Modelo predictivo o de decisión sin métricas verificables de precisión y fiabilidad.",
            action: "Establecer umbrales de precisión, reproducibilidad y pruebas antes de producción."
          };
        }
      }
    },
    {
      id: "6.4",
      eval: (a) => {
        if ((a.q6 === "alto" && a.q1 !== "crud") || has(a.q7, "encubierto")) {
          return {
            score: 9,
            reason: "Riesgo de daño grave o diseño engañoso (principio de no maleficencia).",
            action: "Prevenir daños accidentales o deliberados y evitar antropomorfismo engañoso."
          };
        }
      }
    },

    // PILAR 7
    {
      id: "7.2",
      eval: (a) => {
        if (["ai_decide", "ai_assist"].includes(a.q1) && a.q6 !== "bajo" && !has(a.q9, "explicacion")) {
          return {
            score: a.q1 === "ai_decide" ? 8 : 6,
            reason: "El modelo asiste o decide sin explicabilidad de resultados (XAI).",
            action: "Implementar explicaciones comprensibles para el usuario/operador sobre las salidas."
          };
        }
      }
    },
    {
      id: "7.3",
      eval: (a) => {
        if ((a.q1 === "ai_decide" || a.q6 === "alto") && !has(a.q9, "trazabilidad")) {
          return {
            score: 7,
            reason: "Ausencia de trazabilidad y registro auditable de datos y decisiones.",
            action: "Exigir registro auditable (logs) de versiones de modelo, entradas y salidas."
          };
        }
      }
    },
    {
      id: "7.4",
      eval: (a) => {
        if ((a.q1 === "ai_interact" || has(a.q7, "encubierto")) && !has(a.q9, "aviso_ia")) {
          return {
            score: 8,
            reason: "Interacción con personas sin identificar claramente que se comunican con una IA.",
            action: "Mostrar aviso explícito de interacción con IA y reglas de comunicación."
          };
        }
      }
    },
    {
      id: "7.5",
      eval: (a) => {
        if (has(a.q3, "cultura_medios") && a.q1 === "ai_interact" && !has(a.q9, "aviso_ia")) {
          return {
            score: 7,
            reason: "Generación o difusión de contenido en medios sin etiquetado ni control de desinformación.",
            action: "Incluir etiquetado de contenido generado por IA y resguardos contra desinformación."
          };
        }
      }
    },
    {
      id: "7.6",
      eval: (a) => {
        if ((a.q4 === "personales" || a.q4 === "sensibles") && (!has(a.q5, "priv_diseno") || !has(a.q5, "seguridad_datos"))) {
          return {
            score: a.q4 === "sensibles" ? 9 : 7,
            reason: "Tratamiento de datos personales sin protección contra reidentificación, cifrado o privacidad por diseño.",
            action: "Aplicar cifrado, minimización, control de acceso y prevención de reidentificación."
          };
        }
      }
    },
    {
      id: "7.7",
      eval: (a) => {
        if (["ai_decide", "ai_assist", "infra"].includes(a.q1) && a.q4 !== "no" && !has(a.q5, "calidad_datos")) {
          return {
            score: 6,
            reason: "Falta gobernanza y control de calidad/integridad sobre los datos que alimentan la IA.",
            action: "Establecer criterios de calidad, integridad y linaje de los datos."
          };
        }
      }
    }
  ];

  // Construye índice rápido de los 52 subpilares desde window.CODEBOOK
  function buildSubpillarIndex(codebook) {
    const map = {};
    codebook.p.forEach((p, pi) => {
      p.s.forEach((s, si) => {
        const idMatch = s.n.match(/^(\d+\.\d+)/);
        const id = idMatch ? idMatch[1] : `${pi + 1}.${si + 1}`;
        const fragments = [];
        s.codes.forEach((c) => {
          c.f.forEach((fi) => {
            if (codebook.f[fi]) fragments.push(codebook.f[fi]);
          });
        });
        const docs = [...new Set(fragments.map((f) => f.doc))];
        map[id] = {
          id,
          name: s.n,
          pillarIndex: pi,
          pillarName: p.n,
          pillarHue: p.h,
          justification: s.j,
          codes: s.codes.map((c) => c.c),
          fragmentCount: s.n_,
          fragments,
          docs,
          scope: ORGANIZATIONAL_IDS.has(id) ? "organizacional" : (MIXED_IDS.has(id) ? "mixto" : "requisito")
        };
      });
    });
    return map;
  }

  function effectiveAnswers(a) {
    const out = defaultAnswers();
    for (const q of QUESTIONS) {
      if (!q.showIf || q.showIf(out)) {
        if (a[q.id] !== undefined) out[q.id] = a[q.id];
      }
    }
    return out;
  }

  function evaluateRequirement(rawAnswers, subpillarIndex) {
    const answers = effectiveAnswers(rawAnswers || {});
    const findings = [];
    for (const rule of RULES) {
      const res = rule.eval(answers);
      if (res) {
        const meta = subpillarIndex[rule.id];
        findings.push({
          id: rule.id,
          score: res.score,
          critical: !!res.critical,
          reason: res.reason,
          action: res.action,
          meta
        });
      }
    }

    findings.sort((a, b) =>
      (b.critical ? 1 : 0) - (a.critical ? 1 : 0) ||
      b.score - a.score ||
      (b.meta ? b.meta.docs.length : 0) - (a.meta ? a.meta.docs.length : 0) ||
      (b.meta ? b.meta.fragmentCount : 0) - (a.meta ? a.meta.fragmentCount : 0) ||
      a.id.localeCompare(b.id)
    );

    let triage = "bajo";
    let triageLabel = "Riesgo Bajo · Flujo Normal";
    const hasCritical = findings.some((f) => f.critical);
    const groupOf = (f) => (f.id === "3.1" || f.id === "3.2" ? "sesgo" : f.id);
    const highCount = new Set(findings.filter((f) => f.critical || f.score >= 8).map(groupOf)).size;
    const medHighCount = findings.filter((f) => f.score >= 7).length;

    if (hasCritical) {
      triage = "critico";
      triageLabel = "Crítico · Posible Uso Incompatible";
    } else if (
      highCount >= 2 ||
      (findings.some((f) => f.score >= 9) && findings.length >= 3) ||
      medHighCount >= 5 ||
      findings.length >= 9
    ) {
      triage = "alto";
      triageLabel = "Alto · Revisión Ética Obligatoria";
    } else if (findings.length > 0) {
      triage = "medio";
      triageLabel = "Medio · Mitigación Recomendada";
    }

    const maxScore = findings.length ? Math.max(...findings.map((f) => f.score)) : 0;
    const avgScore = findings.length ? findings.reduce((acc, f) => acc + f.score, 0) / findings.length : 0;
    const priorityScore = findings.length
      ? Math.round((hasCritical ? 20 : 0) + maxScore * 10 + highCount * 4 + avgScore * 2 + Math.min(findings.length, 10))
      : 0;

    return {
      triage,
      triageLabel,
      priorityScore,
      findings
    };
  }

  global.EthicsEngine = {
    QUESTIONS,
    ORG_QUESTIONS,
    RULES,
    ORGANIZATIONAL_IDS,
    MIXED_IDS,
    defaultAnswers,
    buildSubpillarIndex,
    evaluateRequirement
  };
})(window);

