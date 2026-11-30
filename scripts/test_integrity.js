// Batería automática de integridad y regresión (Método v3.2)
// Ejecutar con: node scripts/test_integrity.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
global.window = {};
eval(fs.readFileSync(path.join(root, "data/codebook.js"), "utf8"));
eval(fs.readFileSync(path.join(root, "js/engine.js"), "utf8"));
const prio = require(path.join(root, "js/priority.js"));

const cb = window.CODEBOOK;
const engine = window.EthicsEngine;
const idx = engine.buildSubpillarIndex(cb);

// 1. Integridad interna del libro de códigos (7 / 52 / 252)
assert.strictEqual(cb.p.length, 7, "Deben existir exactamente 7 pilares");
const subIds = [];
const refFrags = new Set();
let sumN = 0;
cb.p.forEach((p, pi) => {
  p.s.forEach((s, si) => {
    const id = (s.n.match(/^(\d+\.\d+)/) || [])[1];
    assert.ok(id, `Subpilar sin ID válido en pilar ${pi + 1}`);
    subIds.push(id);
    sumN += s.n_;
    s.codes.forEach((c) => {
      c.f.forEach((fi) => {
        assert.ok(cb.f[fi], `Referencia rota a fragmento ${fi} en ${id}`);
        assert.strictEqual(cb.f[fi].pi, pi, `pi inconsistente en fragmento ${fi}`);
        assert.strictEqual(cb.f[fi].si, si, `si inconsistente en fragmento ${fi}`);
        assert.ok(!refFrags.has(fi), `Fragmento duplicado ${fi}`);
        refFrags.add(fi);
      });
    });
  });
});
assert.strictEqual(subIds.length, 52, "Deben existir exactamente 52 subpilares");
assert.strictEqual(new Set(subIds).size, 52, "No debe haber IDs de subpilar duplicados");
assert.strictEqual(cb.f.length, 252, "Deben existir exactamente 252 fragmentos");
assert.strictEqual(refFrags.size, 252, "Todos los 252 fragmentos deben estar referenciados sin huérfanos");
assert.strictEqual(sumN, 252, "La suma de n_ debe ser 252");
assert.strictEqual(engine.RULES.length, 40, "Deben existir exactamente 40 reglas evaluables");
assert.strictEqual(engine.ORG_QUESTIONS.length, 12, "Deben existir exactamente 12 controles organizacionales");

// 2. Vínculos directos e indirectos vs tabla borrador
const tablaMd = fs.readFileSync(path.join(root, "docs/Tabla_vinculos_controles_subpilares_BORRADOR.md"), "utf8");
const mdDirect = {};
const mdIndirect = {};
let curCtrl = null;
for (const line of tablaMd.split(/\r?\n/)) {
  if (!line.startsWith("|")) continue;
  const cols = line.split("|").map((s) => s.trim());
  if (cols.length < 5 || cols[1] === "Control organizacional" || cols[1].startsWith("---")) continue;
  const cm = cols[1].match(/^(\d+\.\d+)/);
  if (cm) curCtrl = cm[1];
  const sm = cols[2].match(/^(\d+\.\d+)/);
  if (curCtrl && sm && (cols[3] === "Directa" || cols[3] === "Indirecta")) {
    const t = cols[3] === "Directa" ? mdDirect : mdIndirect;
    (t[curCtrl] = t[curCtrl] || []).push(sm[1]);
  }
}
for (const c of prio.ORGANIZATIONAL_CONTROLS) {
  assert.deepStrictEqual([...(prio.VINCULOS_DIRECTOS[c] || [])].sort(), [...(mdDirect[c] || [])].sort(), `Mismatch directos en ${c}`);
  assert.deepStrictEqual([...(prio.VINCULOS_INDIRECTOS[c] || [])].sort(), [...(mdIndirect[c] || [])].sort(), `Mismatch indirectos en ${c}`);
}

// 3. Casos de referencia REQ-01, REQ-02, REQ-03
const demo = [
  { id: "r1", code: "REQ-01", title: "R1", importancia: null, alcance: null, a: { ...engine.defaultAnswers(), q1: "crud", q2: ["ninguna_persona"], q3: ["general"] } },
  { id: "r2", code: "REQ-02", title: "R2", importancia: null, alcance: null, a: { q1: "ai_decide", q2: ["personas", "vulnerables"], q3: ["educacion"], q4: "sensibles", q5: ["ninguna"], q6: "alto", q7: ["ninguno"], q8: ["sesgo_datos", "socioeconomico"], q9: ["ninguno"], q10: ["ninguno"] } },
  { id: "r3", code: "REQ-03", title: "R3", importancia: null, alcance: null, a: { q1: "ai_interact", q2: ["personas"], q3: ["justicia_publico"], q4: "personales", q5: ["seguridad_datos"], q6: "medio", q7: ["encubierto"], q8: ["accesibilidad"], q9: ["trazabilidad"], q10: ["ninguno"] } }
].map((r) => {
  const ev = engine.evaluateRequirement(r.a, idx);
  return { ...r, triage: ev.triage, findings: ev.findings };
});

const base = prio.evaluarPriorizacion(demo, {});
const byCode = Object.fromEntries(base.ordenCompleto.map((x) => [x.code, x]));
assert.strictEqual(byCode["REQ-01"].puntajeCompleto, 0);
assert.strictEqual(byCode["REQ-02"].puntajeCompleto, 9.2);
assert.strictEqual(byCode["REQ-03"].puntajeCompleto, 8.4);
assert.strictEqual(base.criticos.length, 1);
assert.strictEqual(base.criticos[0].code, "REQ-03");
assert.strictEqual(base.ordenCompleto[0].code, "REQ-03");

const allSi = Object.fromEntries(prio.ORGANIZATIONAL_CONTROLS.map((c) => [c, "si"]));
const resSi = prio.evaluarPriorizacion(demo, allSi);
const byCodeSi = Object.fromEntries(resSi.ordenCompleto.map((x) => [x.code, x]));
assert.strictEqual(byCodeSi["REQ-02"].amortiguacion, 1.4);
assert.strictEqual(byCodeSi["REQ-02"].puntajeCompleto, 7.8);
assert.strictEqual(byCodeSi["REQ-03"].amortiguacion, 0.85);
assert.strictEqual(byCodeSi["REQ-03"].puntajeCompleto, 7.55);

const r2Plus = prio.evaluarPriorizacion([{ ...demo[1], importancia: 3, alcance: 3 }], {}).ordenCompleto[0].puntajeCompleto;
const r2Minus = prio.evaluarPriorizacion([{ ...demo[1], importancia: 1, alcance: 1 }], {}).ordenCompleto[0].puntajeCompleto;
assert.strictEqual(prio.redondear2(r2Plus - r2Minus), 4);

// 4. Formato de ceros sin −0,00
for (const z of [0, -0, -0.001, 0.001, 0.1 + 0.2 - 0.3]) {
  assert.strictEqual(prio.formatearNumero(z), "0,00", `Fallo formato cero en ${z}`);
  assert.strictEqual(prio.formatearNumero(z, { signoPositivo: true }), "0,00", `Fallo formato cero+ en ${z}`);
}

// 5. 7 variantes de sensibilidad + desempate numérico de códigos (REQ-2 antes de REQ-10)
const sens = prio.pruebaSensibilidad(demo, { "6.3": "no", "1.5": "si" });
assert.strictEqual(sens.variantes.length, 7, "Deben existir exactamente 7 variantes de sensibilidad");
const tieNum = prio.evaluarPriorizacion([
  { id: "n10", code: "REQ-10", title: "Diez", triage: "medio", importancia: 2, alcance: 2, findings: [{ id: "1.1", score: 6 }] },
  { id: "n2", code: "REQ-2", title: "Dos", triage: "medio", importancia: 2, alcance: 2, findings: [{ id: "1.1", score: 6 }] }
], {});
assert.strictEqual(tieNum.ranking[0].code, "REQ-2", "REQ-2 debe ir antes que REQ-10 en empate");

// 6. Interfaz: 4 pestañas en orden Empresa -> Detección -> Integración -> Ranking y plan
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const tabs = [...html.matchAll(/<button class="tab[^"]*"[^>]*>(.*?)<\/button>/g)].map((m) => m[1].replace(/<[^>]+>/g, ""));
assert.strictEqual(tabs.length, 4, "Deben existir exactamente 4 pestañas");
assert.ok(tabs[0].includes("Empresa") && tabs[1].includes("Detección") && tabs[2].includes("Integración") && tabs[3].includes("Ranking y plan"), "Orden de pestañas inesperado: " + tabs.join(" | "));

console.log("INTEGRITY_TESTS_PASSED: 7 pilares, 52 subpilares, 252 fragmentos, 40 reglas, 12 controles, tabla v3.2, REQ-01..03, ceros, 7 variantes y 4 pestañas OK.");
