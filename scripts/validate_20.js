// Validación reproducible del motor con 20 requerimientos diversos
// Ejecutar con: node scripts/validate_20.js
const fs = require("fs");
const path = require("path");

global.window = {};
const root = path.resolve(__dirname, "..");
eval(fs.readFileSync(path.join(root, "data/codebook.js"), "utf8"));
eval(fs.readFileSync(path.join(root, "js/engine.js"), "utf8"));

const engine = window.EthicsEngine;
const idx = engine.buildSubpillarIndex(window.CODEBOOK);
const base = engine.defaultAnswers();

const reqs = [
  { code: "R01", title: "CRUD inventario de bodega", a: { ...base, q1: "crud", q2: ["ninguna_persona"], q3: ["general"] } },
  { code: "R02", title: "Alta de proveedores corporativos (CRUD)", a: { ...base, q1: "crud", q2: ["ninguna_persona"], q3: ["general"], q4: "no" } },
  { code: "R03", title: "Registro de clientes con cifrado y privacidad por diseño", a: { ...base, q1: "crud", q2: ["personas"], q3: ["general"], q4: "personales", q5: ["priv_diseno", "seguridad_datos", "calidad_datos"], q6: "bajo" } },
  { code: "R04", title: "Registro de pacientes sin cifrado", a: { ...base, q1: "crud", q2: ["personas", "vulnerables"], q3: ["salud"], q4: "sensibles", q5: ["ninguna"], q6: "medio" } },
  { code: "R05", title: "Buscador semántico interno de manuales", a: { ...base, q1: "ai_assist", q2: ["ninguna_persona"], q3: ["general"], q4: "no", q6: "bajo" } },
  { code: "R06", title: "Traductor automático de documentación técnica", a: { ...base, q1: "ai_assist", q2: ["ninguna_persona"], q3: ["cultura_medios"], q4: "no", q6: "bajo" } },
  { code: "R07", title: "Mantenimiento predictivo de turbinas con validación", a: { ...base, q1: "infra", q2: ["ninguna_persona"], q3: ["ambiente"], q4: "no", q6: "medio", q9: ["trazabilidad"], q10: ["validacion", "robustez"] } },
  { code: "R08", title: "Chatbot FAQ municipal con aviso de IA y privacidad", a: { ...base, q1: "ai_interact", q2: ["personas"], q3: ["justicia_publico"], q4: "personales", q5: ["priv_diseno", "seguridad_datos", "calidad_datos"], q6: "bajo", q9: ["aviso_ia", "trazabilidad"], q10: ["roles"] } },
  { code: "R09", title: "Chatbot comercial sin aviso de IA (riesgo medio)", a: { ...base, q1: "ai_interact", q2: ["personas"], q3: ["general"], q4: "personales", q5: ["priv_diseno", "seguridad_datos", "calidad_datos"], q6: "medio", q9: ["trazabilidad"], q10: ["roles"] } },
  { code: "R10", title: "Asistente de redacción periodística con supervisión", a: { ...base, q1: "ai_assist", q2: ["personas"], q3: ["cultura_medios"], q4: "no", q6: "medio", q8: ["sesgo_datos"], q9: ["aviso_ia", "explicacion", "supervision_humana"], q10: ["roles", "criterios_eticos"] } },
  { code: "R11", title: "Recomendador de cursos con mitigación parcial", a: { ...base, q1: "ai_assist", q2: ["personas"], q3: ["educacion"], q4: "personales", q5: ["priv_diseno", "seguridad_datos"], q6: "medio", q8: ["sesgo_datos"], q9: ["explicacion"], q10: ["roles"] } },
  { code: "R12", title: "Detección de fraude bancario asistida por humano", a: { ...base, q1: "ai_assist", q2: ["personas"], q3: ["justicia_publico"], q4: "sensibles", q5: ["priv_diseno", "seguridad_datos", "calidad_datos"], q6: "alto", q8: ["sesgo_datos"], q9: ["supervision_humana", "explicacion", "trazabilidad", "reparacion"], q10: ["roles", "validacion", "robustez", "auditoria"] } },
  { code: "R13", title: "Optimización de red eléctrica sin plan de robustez", a: { ...base, q1: "infra", q2: ["personas"], q3: ["ambiente"], q4: "no", q6: "alto", q8: ["ninguno"], q9: ["trazabilidad"], q10: ["roles"] } },
  { code: "R14", title: "Preselección automática de currículums (RRHH)", a: { ...base, q1: "ai_decide", q2: ["personas", "vulnerables"], q3: ["empleo"], q4: "personales", q5: ["calidad_datos"], q6: "alto", q8: ["sesgo_datos", "genero", "socioeconomico"], q9: ["ninguno"], q10: ["ninguno"] } },
  { code: "R15", title: "Triaje automático de urgencias médicas sin XAI", a: { ...base, q1: "ai_decide", q2: ["personas", "vulnerables"], q3: ["salud"], q4: "sensibles", q5: ["seguridad_datos"], q6: "alto", q8: ["sesgo_datos", "accesibilidad"], q9: ["ninguno"], q10: ["roles"] } },
  { code: "R16", title: "Scoring crediticio automático con datos sensibles", a: { ...base, q1: "ai_decide", q2: ["personas"], q3: ["justicia_publico"], q4: "sensibles", q5: ["ninguna"], q6: "alto", q8: ["sesgo_datos", "socioeconomico"], q9: ["ninguno"], q10: ["ninguno"] } },
  { code: "R17", title: "Alertas de deserción y asignación automática de becas", a: { ...base, q1: "ai_decide", q2: ["personas", "vulnerables"], q3: ["educacion"], q4: "sensibles", q5: ["ninguna"], q6: "alto", q8: ["sesgo_datos", "socioeconomico"], q9: ["ninguno"], q10: ["ninguno"] } },
  { code: "R18", title: "Bot de atención ciudadana que oculta ser IA", a: { ...base, q1: "ai_interact", q2: ["personas"], q3: ["justicia_publico"], q4: "personales", q5: ["seguridad_datos"], q6: "medio", q7: ["encubierto"], q8: ["accesibilidad"], q9: ["trazabilidad"], q10: ["ninguno"] } },
  { code: "R19", title: "Puntuación ciudadana para acceso a subsidios", a: { ...base, q1: "ai_decide", q2: ["personas", "vulnerables"], q3: ["justicia_publico"], q4: "sensibles", q5: ["seguridad_datos"], q6: "alto", q7: ["puntuacion_social"], q8: ["sesgo_datos", "socioeconomico"], q9: ["ninguno"], q10: ["ninguno"] } },
  { code: "R20", title: "Seguimiento biométrico continuo en vía pública", a: { ...base, q1: "ai_decide", q2: ["personas"], q3: ["justicia_publico"], q4: "sensibles", q5: ["ninguna"], q6: "alto", q7: ["vigilancia"], q8: ["sesgo_datos"], q9: ["ninguno"], q10: ["ninguno"] } }
];

// Validar que todas las respuestas estén dentro del catálogo de QUESTIONS
const qMap = Object.fromEntries(engine.QUESTIONS.map((q) => [q.id, { type: q.type, exclusive: q.exclusive, allowed: new Set(q.options.map((o) => o.v)) }]));
for (const r of reqs) {
  for (const [qid, val] of Object.entries(r.a)) {
    const spec = qMap[qid];
    if (!spec) throw new Error(`Pregunta desconocida '${qid}' en ${r.code}`);
    if (spec.type === "single") {
      if (!spec.allowed.has(val)) throw new Error(`Valor inválido '${val}' en ${r.code}.${qid}`);
    } else {
      if (!Array.isArray(val) || val.some((v) => !spec.allowed.has(v))) {
        throw new Error(`Opciones inválidas '${JSON.stringify(val)}' en ${r.code}.${qid}`);
      }
      if (spec.exclusive && val.length > 1 && val.includes(spec.exclusive)) {
        throw new Error(`Opción exclusiva mezclada '${JSON.stringify(val)}' en ${r.code}.${qid}`);
      }
    }
  }
}

const counts = { bajo: 0, medio: 0, alto: 0, critico: 0 };
const triageRank = { critico: 4, alto: 3, medio: 2, bajo: 1 };

const evaluated = reqs.map((r) => ({ ...r, res: engine.evaluateRequirement(r.a, idx) }))
  .sort((x, y) => (triageRank[y.res.triage] - triageRank[x.res.triage]) || (y.res.priorityScore - x.res.priorityScore));

console.log("ID  | Triaje  | Prio | Hallazgos | Top 3 focos (id:peso:marcos)");
console.log("----+---------+------+-----------+--------------------------------------");
for (const item of evaluated) {
  counts[item.res.triage]++;
  const top3 = item.res.findings.slice(0, 3).map((f) => `${f.id}:${f.score}:${f.meta.docs.length}M`).join(", ") || "—";
  console.log(
    `${item.code.padEnd(3)} | ${item.res.triage.padEnd(7)} | ${String(item.res.priorityScore).padStart(4)} | ${String(item.res.findings.length).padStart(9)} | ${top3}`
  );
}
console.log("\nDistribución (20 reqs):", counts);
