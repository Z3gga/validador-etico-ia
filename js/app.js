(function () {
  "use strict";

  const STORAGE_KEY = "validador_etico_v2_state";
  const codebook = window.CODEBOOK;
  const engine = window.EthicsEngine;
  const priority = window.EthicsPriority;
  const subIndex = engine.buildSubpillarIndex(codebook);

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.requirements)) {
          const err = validateImportedPayload({
            requirements: parsed.requirements,
            organizationalAudit: parsed.orgAudit
          });
          if (!err) {
            return {
              theme: parsed.theme === "dark" ? "dark" : "light",
              activeReqId: typeof parsed.activeReqId === "string" ? parsed.activeReqId : null,
              requirements: parsed.requirements,
              orgAudit: parsed.orgAudit && typeof parsed.orgAudit === "object" ? parsed.orgAudit : {}
            };
          }
        }
      }
    } catch (_) {}
    return {
      theme: "light",
      activeReqId: null,
      requirements: [],
      orgAudit: {} // { "1.5": "si" | "parcial" | "no" | "na" }
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function uid() {
    return "r_" + Math.random().toString(36).slice(2, 9);
  }

  function createRequirement(code, title, desc, answers) {
    const id = uid();
    const req = {
      id,
      code: code || `REQ-${String(state.requirements.length + 1).padStart(2, "0")}`,
      title: title || "Nuevo requisito",
      desc: desc || "",
      importancia: null,
      alcance: null,
      answers: answers || engine.defaultAnswers()
    };
    state.requirements.push(req);
    state.activeReqId = id;
    saveState();
    return req;
  }

  function loadDemoRequirements() {
    if (state.requirements.length > 0 || Object.keys(state.orgAudit || {}).length > 0) {
      if (!confirm("Esto reemplazará los requisitos y la evaluación de empresa actuales por los 3 ejemplos. ¿Continuar?")) {
        return;
      }
    }
    state.orgAudit = {};
    state.requirements = [
      {
        id: uid(),
        code: "REQ-01",
        title: "Catálogo interno de repuestos",
        desc: "El sistema debe permitir crear, editar, buscar y eliminar repuestos en el inventario de bodega.",
        importancia: null,
        alcance: null,
        answers: {
          ...engine.defaultAnswers(),
          q1: "crud",
          q2: ["ninguna_persona"],
          q3: ["general"]
        }
      },
      {
        id: uid(),
        code: "REQ-02",
        title: "Alertas tempranas de deserción estudiantil",
        desc: "El sistema analiza asistencia, calificaciones y datos socioeconómicos para predecir riesgo de deserción y priorizar becas automáticamente.",
        importancia: null,
        alcance: null,
        answers: {
          q1: "ai_decide",
          q2: ["personas", "vulnerables"],
          q3: ["educacion"],
          q4: "sensibles",
          q5: ["ninguna"],
          q6: "alto",
          q7: ["ninguno"],
          q8: ["sesgo_datos", "socioeconomico"],
          q9: ["ninguno"],
          q10: ["ninguno"]
        }
      },
      {
        id: uid(),
        code: "REQ-03",
        title: "Asistente conversacional de atención ciudadana",
        desc: "Chatbot con IA generativa que responde consultas sobre beneficios públicos sin intervención humana directa.",
        importancia: null,
        alcance: null,
        answers: {
          q1: "ai_interact",
          q2: ["personas"],
          q3: ["justicia_publico"],
          q4: "personales",
          q5: ["seguridad_datos"],
          q6: "medio",
          q7: ["encubierto"],
          q8: ["accesibilidad"],
          q9: ["trazabilidad"],
          q10: ["ninguno"]
        }
      }
    ];
    state.activeReqId = state.requirements[1].id;
    saveState();
    renderAll();
  }

  function getActiveReq() {
    return state.requirements.find((r) => r.id === state.activeReqId) || state.requirements[0] || null;
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme || "light");
  }

  // --- RENDERING ---
  function renderAll() {
    applyTheme();
    document.getElementById("count-reqs").textContent = state.requirements.length;
    renderReqList();
    renderActiveReq();
    renderOrgAudit();
    renderIntegration();
    renderPillarBars();
    renderPlan();
  }

  function renderReqList() {
    const listEl = document.getElementById("req-list");
    listEl.innerHTML = "";
    const active = getActiveReq();
    state.requirements.forEach((req) => {
      const res = engine.evaluateRequirement(req.answers, subIndex);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "req-item" + (active && active.id === req.id ? " active" : "");
      btn.innerHTML = `
        <div class="req-item-top">
          <span class="req-item-code">${esc(req.code)}</span>
          <span class="triage-dot t-${res.triage}">${res.findings.length} riesgos · ${res.triage.toUpperCase()}</span>
        </div>
        <span class="req-item-title">${esc(req.title || "Sin título")}</span>
      `;
      btn.addEventListener("click", () => {
        state.activeReqId = req.id;
        saveState();
        renderReqList();
        renderActiveReq();
      });
      listEl.appendChild(btn);
    });
  }

  function renderActiveReq() {
    const req = getActiveReq();
    const emptyEl = document.getElementById("req-empty");
    const editorEl = document.getElementById("req-editor");
    if (!req) {
      emptyEl.hidden = false;
      editorEl.hidden = true;
      return;
    }
    emptyEl.hidden = true;
    editorEl.hidden = false;

    document.getElementById("req-code").value = req.code;
    document.getElementById("req-title").value = req.title;
    document.getElementById("req-desc").value = req.desc;
    renderNeedFields(req);

    renderQuestions(req);
    renderResults(req);
  }

  function renderNeedFields(req) {
    const impEl = document.getElementById("req-importancia");
    const alcEl = document.getElementById("req-alcance");
    const warnEl = document.getElementById("req-need-warning");
    if (!impEl || !alcEl || !warnEl || !priority) return;

    const impVal = req.importancia === 1 || req.importancia === 2 || req.importancia === 3 ? String(req.importancia) : "";
    const alcVal = req.alcance === 1 || req.alcance === 2 || req.alcance === 3 ? String(req.alcance) : "";
    impEl.value = impVal;
    alcEl.value = alcVal;

    const evalRes = engine.evaluateRequirement(req.answers, subIndex);
    const f1 = priority.fase1Deteccion(evalRes.findings, { importancia: req.importancia, alcance: req.alcance });
    const eticoTxt = priority.formatearNumero(f1.puntajeEtico);
    const signo = priority.formatearNumero(f1.necesidad, { signoPositivo: true });
    if (f1.advertencias.length > 0) {
      warnEl.innerHTML = `Puntaje ético (Fase 1): <strong>${esc(eticoTxt)}</strong> · Necesidad: <strong>${esc(signo)}</strong> · <span class="triage-dot t-medio">Advertencia</span> ${esc(f1.advertencias.join(" "))}`;
    } else {
      warnEl.innerHTML = `Puntaje ético (Fase 1): <strong>${esc(eticoTxt)}</strong> · Necesidad: <strong>${esc(signo)}</strong> (importancia ${f1.importancia}, alcance ${f1.alcance}).`;
    }
  }

  function renderQuestions(req) {
    const container = document.getElementById("questions-container");
    container.innerHTML = "";
    const visibleQuestions = engine.QUESTIONS.filter((q) => !q.showIf || q.showIf(req.answers));
    document.getElementById("q-progress").textContent = `${visibleQuestions.length} de ${engine.QUESTIONS.length} preguntas activas`;

    let lastBlock = null;
    visibleQuestions.forEach((q) => {
      if (q.block !== lastBlock) {
        lastBlock = q.block;
        const bt = document.createElement("div");
        bt.className = "q-block-title";
        bt.textContent = q.blockTitle;
        container.appendChild(bt);
      }

      const qDiv = document.createElement("div");
      qDiv.className = "q-item";
      qDiv.innerHTML = `<div class="q-label">${esc(q.label)}</div><div class="q-help">${esc(q.help)}</div>`;

      const optsDiv = document.createElement("div");
      optsDiv.className = "q-options";

      q.options.forEach((opt) => {
        const lbl = document.createElement("label");
        lbl.className = "q-opt";
        const input = document.createElement("input");
        input.type = q.type === "single" ? "radio" : "checkbox";
        input.name = `q_${q.id}`;
        input.value = opt.v;

        if (q.type === "single") {
          input.checked = req.answers[q.id] === opt.v;
        } else {
          input.checked = Array.isArray(req.answers[q.id]) && req.answers[q.id].includes(opt.v);
        }

        input.addEventListener("change", () => {
          if (q.type === "single") {
            req.answers[q.id] = opt.v;
          } else {
            let cur = Array.isArray(req.answers[q.id]) ? [...req.answers[q.id]] : [];
            if (opt.v === q.exclusive) {
              cur = input.checked ? [opt.v] : [];
            } else {
              cur = cur.filter((x) => x !== q.exclusive);
              if (input.checked && !cur.includes(opt.v)) cur.push(opt.v);
              if (!input.checked) cur = cur.filter((x) => x !== opt.v);
              if (cur.length === 0 && q.exclusive) cur = [q.exclusive];
            }
            req.answers[q.id] = cur;
          }
          saveState();
          renderNeedFields(req);
          renderQuestions(req);
          renderResults(req);
          renderReqList();
          renderIntegration();
          renderPillarBars();
          renderPlan();
        });

        lbl.appendChild(input);
        const span = document.createElement("span");
        span.textContent = opt.t;
        lbl.appendChild(span);
        optsDiv.appendChild(lbl);
      });

      qDiv.appendChild(optsDiv);
      container.appendChild(qDiv);
    });
  }

  function renderResults(req) {
    const res = engine.evaluateRequirement(req.answers, subIndex);
    const badge = document.getElementById("triage-badge");
    badge.className = `triage-badge t-${res.triage}`;
    badge.textContent = res.triageLabel;

    const sum = document.getElementById("results-summary");
    const primary = res.findings.slice(0, 5);
    const primaryIds = new Set(primary.map((f) => f.id));
    const secondary = res.findings.filter((f) => !primaryIds.has(f.id));

    if (res.findings.length === 0) {
      sum.innerHTML = `No se detectaron riesgos éticos activos para este requisito. Puede continuar al flujo normal de especificación y desarrollo.`;
    } else {
      sum.innerHTML = `<strong>${primary.length} focos principales (Top 5 que puntúan)</strong>${secondary.length ? ` (+ ${secondary.length} complementarios desplegables)` : ""} · Índice de triaje: <strong>${res.priorityScore}</strong>. <span class="muted" style="font-size:0.82rem">Ordenado por criticidad, peso heurístico (6–10) y respaldo en marcos/citas.</span>`;
    }

    const list = document.getElementById("findings-list");
    list.innerHTML = "";

    const renderCard = (f) => {
      const card = document.createElement("div");
      card.className = "finding-card" + (f.critical ? " critical" : "");
      card.style.setProperty("--h", f.meta.pillarHue);
      card.innerHTML = `
        <div class="finding-top">
          <span class="finding-title">${esc(f.meta.name)}</span>
          <div class="finding-badges">
            <span class="scope-tag">${f.meta.scope === "mixto" ? "Mixto" : "Requisito"}</span>
            <span class="scope-tag" title="${f.meta.docs.length} marcos · ${f.meta.fragmentCount} citas">Peso ${f.score}/10 · ${f.meta.docs.length}M</span>
          </div>
        </div>
        <div class="muted" style="font-size:0.78rem">${esc(f.meta.pillarName)}</div>
        <p class="finding-reason">${esc(f.reason)}</p>
        <p class="finding-action">→ Acción sugerida: ${esc(f.action)}</p>
        <button type="button" class="btn btn-ghost trace-btn">Ver códigos y fragmentos (${f.meta.fragmentCount})</button>
      `;
      card.querySelector(".trace-btn").addEventListener("click", () => openTraceModal(f.id));
      return card;
    };

    primary.forEach((f) => list.appendChild(renderCard(f)));

    if (secondary.length > 0) {
      const det = document.createElement("details");
      det.className = "secondary-details";
      det.innerHTML = `<summary>Ver ${secondary.length} consideraciones complementarias</summary><div class="secondary-list"></div>`;
      const secList = det.querySelector(".secondary-list");
      secondary.forEach((f) => secList.appendChild(renderCard(f)));
      list.appendChild(det);
    }
  }

  function renderOrgAudit() {
    const container = document.getElementById("org-list");
    container.innerHTML = "";
    let gaps = 0;
    let answered = 0;

    engine.ORG_QUESTIONS.forEach((oq) => {
      const meta = subIndex[oq.id];
      const val = state.orgAudit[oq.id] || "";
      if (val) answered++;
      if (val === "no" || val === "parcial") gaps++;

      const div = document.createElement("div");
      div.className = "org-item";
      div.innerHTML = `
        <div class="org-item-top">
          <strong>${esc(meta.name)}</strong>
          <button type="button" class="btn btn-ghost btn-sm">Trazabilidad</button>
        </div>
        <div class="muted" style="font-size:0.78rem;margin-bottom:5px">${esc(meta.pillarName)}</div>
        <div style="font-size:0.9rem">${esc(oq.label)}</div>
        <div class="org-status-row">
          ${[
            ["si", "Sí cumple"],
            ["parcial", "Parcial"],
            ["no", "No cumple"],
            ["na", "No aplica"]
          ].map(([k, label]) => `<button type="button" class="org-status-btn ${val === k ? "active" : ""}" data-st="${k}">${label}</button>`).join("")}
        </div>
      `;
      div.querySelector("button.btn-sm").addEventListener("click", () => openTraceModal(oq.id));
      div.querySelectorAll(".org-status-btn").forEach((b) => {
        b.addEventListener("click", () => {
          state.orgAudit[oq.id] = b.dataset.st;
          saveState();
          renderOrgAudit();
          renderIntegration();
          renderPillarBars();
          renderPlan();
        });
      });
      container.appendChild(div);
    });

    document.getElementById("org-summary-pill").textContent = `${answered}/12 evaluados · ${gaps} brechas`;
  }

  function renderIntegration() {
    const wrap = document.getElementById("integration-wrap");
    const pill = document.getElementById("integration-summary-pill");
    if (!wrap || !priority) return;

    if (!state.requirements.length) {
      if (pill) pill.textContent = "0 requisitos";
      wrap.innerHTML = `<p class="muted">Agrega requisitos en la pestaña 2 (Detección) para ver la integración de puntajes.</p>`;
      return;
    }

    const inputReqs = state.requirements.map((req) => {
      const res = engine.evaluateRequirement(req.answers, subIndex);
      return {
        id: req.id,
        code: req.code,
        title: req.title,
        triage: res.triage,
        findings: res.findings,
        importancia: req.importancia ?? null,
        alcance: req.alcance ?? null
      };
    });

    const plan = priority.evaluarPriorizacion(inputReqs, state.orgAudit);
    const byId = Object.create(null);
    plan.ordenCompleto.forEach((item) => { byId[item.id] = item; });

    const directSubs = new Set();
    Object.values(priority.VINCULOS_DIRECTOS || {}).forEach((arr) => {
      arr.forEach((s) => directSubs.add(s));
    });

    if (pill) {
      pill.textContent = `${state.requirements.length} requisitos · ${plan.criticos.length} críticos`;
    }

    const rowsHtml = state.requirements.map((req) => {
      const item = byId[req.id];
      if (!item) return "";
      const amortTxt = fmt2(-item.amortiguacion);
      const necTxt = fmt2(item.necesidad, { signoPositivo: true });
      const triageTxt = item.triage === "critico" ? "CRÍTICO" : item.triage.toUpperCase();

      const conControl = item.correcciones.filter((c) => directSubs.has(c.id));
      const sinControl = item.correcciones.filter((c) => !directSubs.has(c.id));

      const conControlHtml = conControl.length
        ? conControl.map((c) => `<li><strong>${esc(c.nombre)}</strong> — Factor: <strong>${fmt2(c.factor)}</strong> · Peso ${c.score}/10${c.enPuntaje ? ` · <span class="scope-tag">En puntaje (Top ${plan.parametros.K})</span>` : ""}</li>`).join("")
        : `<li class="muted">Ningún hallazgo tiene control organizacional directo vinculado.</li>`;

      const sinControlHtml = sinControl.length
        ? sinControl.map((c) => `<li><strong>${esc(c.nombre)}</strong> — Factor: 1,00 (sin control directo) · Peso ${c.score}/10${c.enPuntaje ? ` · <span class="scope-tag">En puntaje (Top ${plan.parametros.K})</span>` : ""}</li>`).join("")
        : `<li class="muted">Todos los hallazgos tienen control directo vinculado.</li>`;

      return `
        <tr>
          <td><strong>${esc(item.code)}</strong></td>
          <td>${esc(item.title)}</td>
          <td><span class="triage-dot t-${item.triage}">${esc(triageTxt)}</span></td>
          <td>${fmt2(item.puntajeEtico)}</td>
          <td>${amortTxt}</td>
          <td>${necTxt}</td>
          <td><strong>${fmt2(item.puntajeCompleto)}</strong></td>
        </tr>
        <tr>
          <td colspan="7" style="padding-top:0;border-bottom:1px solid var(--line)">
            <details class="secondary-details" style="margin:4px 0 8px">
              <summary>Ver desglose de amortiguación (${conControl.length} con control directo · ${sinControl.length} sin control directo)</summary>
              <div style="margin-top:8px;font-size:0.86rem">
                <div><strong>Subpilares que amortiguan (vínculo directo):</strong></div>
                <ul style="margin:4px 0 8px 18px;padding:0">${conControlHtml}</ul>
                <div><strong>Subpilares sin control directo:</strong></div>
                <ul style="margin:4px 0 0 18px;padding:0">${sinControlHtml}</ul>
              </div>
            </details>
          </td>
        </tr>
      `;
    }).join("");

    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Requisito</th>
              <th>Nivel de triaje</th>
              <th>Puntaje ético</th>
              <th>Amortiguación</th>
              <th>Necesidad</th>
              <th>Puntaje completo</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  function renderPillarBars() {
    const barsEl = document.getElementById("pillar-bars");
    if (!barsEl) return;
    const pillarCounts = new Array(7).fill(0);

    state.requirements.forEach((req) => {
      const res = engine.evaluateRequirement(req.answers, subIndex);
      res.findings.forEach((f) => pillarCounts[f.meta.pillarIndex]++);
    });

    engine.ORG_QUESTIONS.forEach((oq) => {
      const st = state.orgAudit[oq.id];
      if (st === "no" || st === "parcial") {
        pillarCounts[subIndex[oq.id].pillarIndex]++;
      }
    });

    const maxP = Math.max(1, ...pillarCounts);
    barsEl.innerHTML = codebook.p.map((p, i) => `
      <div class="pillar-bar-row" style="--h:${p.h}">
        <div class="pillar-bar-top">
          <span>P${i + 1}. ${esc(p.n)}</span>
          <span>${pillarCounts[i]}</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.round((pillarCounts[i] / maxP) * 100)}%"></div></div>
      </div>
    `).join("");
  }

  function fmt2(n, opts) {
    return priority.formatearNumero(n, opts);
  }

  function renderPlan() {
    const sumPill = document.getElementById("plan-summary-pill");
    const warnWrap = document.getElementById("plan-warnings");
    const critCard = document.getElementById("plan-critical-card");
    const critWrap = document.getElementById("plan-critical-wrap");
    const rankWrap = document.getElementById("plan-ranking-wrap");
    const gapsWrap = document.getElementById("plan-gaps-wrap");
    const sensWrap = document.getElementById("plan-sensitivity-wrap");
    if (!priority || !rankWrap) return;

    const inputReqs = state.requirements.map((req) => {
      const res = engine.evaluateRequirement(req.answers, subIndex);
      return {
        id: req.id,
        code: req.code,
        title: req.title,
        triage: res.triage,
        findings: res.findings,
        importancia: req.importancia ?? null,
        alcance: req.alcance ?? null
      };
    });

    const sens = priority.pruebaSensibilidad(inputReqs, state.orgAudit);
    const plan = sens.base;

    sumPill.textContent = `${plan.ordenCompleto.length} requisitos · ${plan.criticos.length} críticos · ${plan.brechas.length} brechas`;

    // Advertencias de necesidad sin evaluar y controles sin evaluar
    const warns = [...plan.advertenciasEmpresa];
    const sinNec = plan.ordenCompleto.filter((r) => r.sinEvaluar.importancia || r.sinEvaluar.alcance);
    if (sinNec.length > 0) {
      warns.push(
        `Importancia o alcance sin evaluar (se usa 2 por defecto) en: ${sinNec.map((r) => r.code).join(", ")}.`
      );
    }
    warnWrap.innerHTML = warns.length
      ? warns.map((w) => `<p class="muted" style="margin:4px 0"><span class="triage-dot t-medio">Advertencia</span> ${esc(w)}</p>`).join("")
      : `<p class="muted" style="margin:4px 0">Todos los controles organizacionales y campos de necesidad están evaluados.</p>`;

    const renderReqBlock = (items) => {
      if (!items.length) {
        return `<p class="muted">No hay requisitos en este bloque.</p>`;
      }
      const tableHtml = `
        <div class="table-wrap" style="margin-bottom:14px">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>ID</th>
                <th>Requisito</th>
                <th>Ético</th>
                <th>Amort.</th>
                <th>Necesidad</th>
                <th>Completo</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((item) => {
                const necTxt = fmt2(item.necesidad, { signoPositivo: true });
                const amortTxt = fmt2(-item.amortiguacion);
                const warnMark = (item.sinEvaluar.importancia || item.sinEvaluar.alcance)
                  ? ` <span class="scope-tag" title="${esc(item.advertencias.join(" "))}">⚠ def. 2</span>`
                  : "";
                return `
                  <tr>
                    <td>${item.posicion}</td>
                    <td><strong>${esc(item.code)}</strong></td>
                    <td>${esc(item.title)}${warnMark}</td>
                    <td>${fmt2(item.puntajeEtico)}</td>
                    <td>${amortTxt}</td>
                    <td>${necTxt}</td>
                    <td><strong>${fmt2(item.puntajeCompleto)}</strong></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;

      const detailsHtml = items.map((item) => {
        if (!item.correcciones.length) {
          return `
            <div class="finding-card" style="margin-bottom:10px">
              <div class="finding-top">
                <span class="finding-title">${esc(item.code)} · ${esc(item.title)}</span>
                <span class="triage-dot t-${item.triage}">${esc(item.triage.toUpperCase())}</span>
              </div>
              <p class="muted" style="margin:4px 0">Sin hallazgos éticos activos que corregir.</p>
            </div>
          `;
        }
        const kCount = item.correcciones.filter((c) => c.enPuntaje).length;
        const extraCount = item.correcciones.length - kCount;
        return `
          <details class="secondary-details" style="margin-bottom:10px">
            <summary>${esc(item.code)} · ${esc(item.title)} — ${item.correcciones.length} subpilares a corregir (${kCount} en puntaje Top ${plan.parametros.K}${extraCount ? `, ${extraCount} complementarios` : ""})</summary>
            <div class="secondary-list">
              ${extraCount ? `<p class="muted" style="font-size:0.82rem;margin:0">Corregir un hallazgo fuera de los ${plan.parametros.K} destacados no cambia el puntaje; se muestra para completar el plan.</p>` : ""}
              ${item.correcciones.map((c) => {
                const otrosHtml = c.otrosRequisitos.length
                  ? `<p class="muted" style="font-size:0.82rem;margin:4px 0 0"><strong>También mejora:</strong> ${c.otrosRequisitos.map((o) => `${esc(o.code)}${o.enPuntaje ? " (en puntaje)" : " (fuera de Top K)"}`).join(", ")}</p>`
                  : `<p class="muted" style="font-size:0.82rem;margin:4px 0 0">No coincide con otros requisitos del backlog.</p>`;
                return `
                  <div class="finding-card${c.critical ? " critical" : ""}" style="${c.enPuntaje ? "border-color:var(--acc)" : ""}">
                    <div class="finding-top">
                      <span class="finding-title">${esc(c.nombre)}</span>
                      <div class="finding-badges">
                        <span class="scope-tag">${c.enPuntaje ? `En puntaje (Top ${plan.parametros.K})` : "Fuera de Top K"}</span>
                        <span class="scope-tag">Peso ${c.score}/10</span>
                        <span class="scope-tag">Factor ${fmt2(c.factor)}</span>
                      </div>
                    </div>
                    <p class="finding-action" style="margin-bottom:4px">→ Acción sugerida: ${esc(c.action)}</p>
                    ${otrosHtml}
                  </div>
                `;
              }).join("")}
            </div>
          </details>
        `;
      }).join("");

      return tableHtml + detailsHtml;
    };

    if (plan.criticos.length > 0) {
      critCard.hidden = false;
      critWrap.innerHTML = renderReqBlock(plan.criticos);
    } else {
      critCard.hidden = true;
      critWrap.innerHTML = "";
    }

    if (!plan.ordenCompleto.length) {
      rankWrap.innerHTML = `<p class="muted">Agrega requisitos en la pestaña 2 (Detección) para calcular el plan de reparación.</p>`;
    } else {
      rankWrap.innerHTML = renderReqBlock(plan.ranking);
    }

    // Brechas organizacionales abiertas
    if (!plan.brechas.length) {
      gapsWrap.innerHTML = `<p class="muted">No hay controles organizacionales en «parcial» o «no cumple».</p>`;
    } else {
      gapsWrap.innerHTML = plan.brechas.map((b) => {
        const meta = subIndex[b.controlId];
        const label = meta ? meta.name : b.controlId;
        const stLabel = b.estado === "no" ? "No cumple" : "Parcial";
        const stCls = b.estado === "no" ? "t-critico" : "t-medio";
        let affText = "";
        if (b.sinVinculoDirecto) {
          affText = `<p class="muted" style="font-size:0.84rem;margin:4px 0 0">Sin vínculo directo en la tabla (no amortigua el puntaje; se muestra como brecha de proyecto).</p>`;
        } else if (!b.requisitosAfectados.length) {
          affText = `<p class="muted" style="font-size:0.84rem;margin:4px 0 0">Sin requisitos afectados actualmente (vínculos directos: ${esc(b.subpilaresDirectos.join(", "))}).</p>`;
        } else {
          affText = `<p style="font-size:0.86rem;margin:4px 0 0"><strong>Requisitos afectados:</strong> ${b.requisitosAfectados.map((r) => `${esc(r.code)} (${r.subpilares.map((s) => esc(s.id)).join(", ")})`).join(" · ")}</p>`;
        }
        return `
          <div class="org-item" style="margin-bottom:8px">
            <div class="org-item-top">
              <strong>${esc(label)}</strong>
              <span class="triage-dot ${stCls}">${stLabel}</span>
            </div>
            ${affText}
          </div>
        `;
      }).join("");
    }

    // Prueba de sensibilidad (7 variantes)
    if (!plan.ordenCompleto.length) {
      sensWrap.innerHTML = `<p class="muted">Agrega requisitos para ejecutar la prueba de sensibilidad.</p>`;
    } else {
      sensWrap.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Variante</th><th>Cambios de posición</th></tr>
            </thead>
            <tbody>
              ${sens.variantes.map((v) => `
                <tr>
                  <td><strong>${esc(v.nombre)}</strong></td>
                  <td>${v.sinCambios
                    ? `<span class="triage-dot t-bajo">Sin cambios</span>`
                    : v.cambios.map((c) => `${esc(c.code)}: #${c.posBase} → #${c.posVariante}`).join(" · ")
                  }</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  function renderCodebookModal() {
    const container = document.getElementById("codebook-modal-body");
    const searchEl = document.getElementById("codebook-search");
    const scopeEl = document.getElementById("codebook-scope-filter");
    if (!container || !searchEl || !scopeEl) return;

    const q = (searchEl.value || "").toLowerCase().trim();
    const scopeFilter = scopeEl.value;
    container.innerHTML = "";

    codebook.p.forEach((p, pi) => {
      const matchingSubs = p.s.filter((s, si) => {
        const id = (s.n.match(/^(\d+\.\d+)/) || ["", `${pi + 1}.${si + 1}`])[1];
        const meta = subIndex[id];
        if (scopeFilter !== "all" && meta.scope !== scopeFilter) return false;
        if (!q) return true;
        const fragsTxt = meta.fragments.map((f) => `${f.id} ${f.t} ${f.j}`).join(" ");
        const hay = `${meta.name} ${meta.pillarName} ${meta.justification} ${meta.codes.join(" ")} ${meta.docs.join(" ")} ${fragsTxt}`.toLowerCase();
        return hay.includes(q);
      });

      if (!matchingSubs.length) return;

      const pDiv = document.createElement("div");
      pDiv.className = "matrix-pillar";
      pDiv.style.setProperty("--h", p.h);
      pDiv.innerHTML = `<div class="matrix-pillar-title">Pilar ${pi + 1}: ${esc(p.n)} (${matchingSubs.length})</div>`;

      const grid = document.createElement("div");
      grid.className = "matrix-sub-grid";
      matchingSubs.forEach((s) => {
        const id = s.n.match(/^(\d+\.\d+)/)[1];
        const meta = subIndex[id];
        const card = document.createElement("div");
        card.className = "matrix-sub";
        card.innerHTML = `
          <div class="matrix-sub-top">
            <strong style="font-size:0.9rem">${esc(meta.name)}</strong>
            <span class="scope-tag">${meta.scope}</span>
          </div>
          <div class="matrix-codes">Códigos (${meta.codes.length}): ${esc(meta.codes.join(", "))}</div>
          <button type="button" class="btn btn-ghost btn-sm">Ver ${meta.fragmentCount} fragmentos</button>
        `;
        card.querySelector("button").addEventListener("click", () => openTraceModal(id));
        grid.appendChild(card);
      });

      pDiv.appendChild(grid);
      container.appendChild(pDiv);
    });
  }

  function openTraceModal(subId) {
    const meta = subIndex[subId];
    if (!meta) return;
    document.getElementById("modal-pillar").textContent = `${meta.pillarName} · Alcance: ${meta.scope.toUpperCase()}`;
    document.getElementById("modal-title").textContent = meta.name;

    const body = document.getElementById("modal-body");
    body.innerHTML = `
      <p><strong>Justificación en el libro de códigos:</strong> ${esc(meta.justification)}</p>
      <p><strong>Marcos fuente:</strong> ${esc(meta.docs.join(" · "))}</p>
      <hr style="border:0;border-top:1px solid var(--line);margin:12px 0">
      <h4 style="margin:0 0 8px">Fragmentos de respaldo (${meta.fragments.length})</h4>
      ${meta.fragments.map((fr) => `
        <div class="frag-box">
          <div class="frag-meta">
            <span><strong>${esc(fr.id)}</strong></span>
            <span class="code-chip">${esc(fr.code)}</span>
            <span>${esc(fr.doc)}</span>
          </div>
          <p style="margin:4px 0">${esc(fr.t)}</p>
          <p class="muted" style="margin:2px 0;font-size:0.84rem"><em>Nota de codificación:</em> ${esc(fr.j)}</p>
        </div>
      `).join("")}
    `;
    document.getElementById("trace-modal").hidden = false;
  }

  // --- EXPORTS ---
  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function buildPriorityInputs() {
    return state.requirements.map((req) => {
      const res = engine.evaluateRequirement(req.answers, subIndex);
      return {
        id: req.id,
        code: req.code,
        title: req.title,
        desc: req.desc || "",
        triage: res.triage,
        triageLabel: res.triageLabel,
        priorityScore: res.priorityScore,
        findings: res.findings,
        importancia: req.importancia ?? null,
        alcance: req.alcance ?? null
      };
    });
  }

  function exportMarkdown() {
    const inputs = buildPriorityInputs();
    const sens = priority.pruebaSensibilidad(inputs, state.orgAudit);
    const plan = sens.base;
    const byId = Object.fromEntries(inputs.map((x) => [x.id, x]));

    const lines = [
      "# Informe de Evaluación y Priorización Ética de Requisitos con IA (Método v3.2)",
      "",
      "> **Aviso:** este ranking es un ordenamiento transparente de apoyo para revisión humana, no una decisión automática.",
      ""
    ];

    const renderSection = (title, items) => {
      lines.push(`## ${title}`, "");
      if (!items.length) {
        lines.push("Sin requisitos en este bloque.", "");
        return;
      }
      items.forEach((item) => {
        const raw = byId[item.id] || {};
        lines.push(`### #${item.posicion} · ${item.code}: ${item.title}`);
        lines.push(`- **Triaje:** ${raw.triageLabel || item.triage} (Índice de triaje: ${raw.priorityScore ?? 0})`);
        lines.push(`- **Método v3.2:** Puntaje completo **${fmt2(item.puntajeCompleto)}** = Ético ${fmt2(item.puntajeEtico)} − Amortiguación ${fmt2(item.amortiguacion)} + Necesidad ${fmt2(item.necesidad, { signoPositivo: true })}`);
        if (raw.desc) lines.push(`- **Descripción:** ${raw.desc}`);
        if (!item.correcciones.length) {
          lines.push("- Sin riesgos éticos activos.");
        } else {
          item.correcciones.forEach((c) => {
            const tag = c.enPuntaje ? `[Top ${plan.parametros.K}]` : "[Complementario]";
            lines.push(`  - **${c.nombre}** ${tag} (Peso ${c.score}/10, Factor ${fmt2(c.factor)}): ${c.reason} *Acción:* ${c.action}`);
          });
        }
        lines.push("");
      });
    };

    if (plan.criticos.length) {
      renderSection("1. Revisión inmediata, fuera del ranking (Críticos)", plan.criticos);
    }
    renderSection("2. Ranking de Priorización de Requisitos", plan.ranking);

    lines.push("## 3. Gobernanza del Proyecto (12 Subpilares Organizacionales)", "");
    engine.ORG_QUESTIONS.forEach((oq) => {
      const st = state.orgAudit[oq.id] || "sin evaluar";
      lines.push(`- **${subIndex[oq.id].name}**: \`${st}\``);
    });
    lines.push("");

    lines.push("## 4. Brechas Organizacionales Abiertas", "");
    if (!plan.brechas.length) {
      lines.push("No hay controles en «parcial» o «no cumple».", "");
    } else {
      plan.brechas.forEach((b) => {
        const meta = subIndex[b.controlId];
        const aff = b.sinVinculoDirecto
          ? "Sin vínculo directo en la tabla"
          : (b.requisitosAfectados.length ? b.requisitosAfectados.map((r) => `${r.code} (${r.subpilares.map((s) => s.id).join(", ")})`).join(" · ") : "Sin requisitos afectados");
        lines.push(`- **${meta ? meta.name : b.controlId}** (\`${b.estado}\`): ${aff}`);
      });
      lines.push("");
    }

    lines.push("## 5. Prueba de Sensibilidad (7 Variantes)", "");
    sens.variantes.forEach((v) => {
      const ch = v.sinCambios ? "Sin cambios" : v.cambios.map((c) => `${c.code}: #${c.posBase}→#${c.posVariante}`).join(" · ");
      lines.push(`- **${v.nombre}**: ${ch}`);
    });

    downloadFile("informe_validador_etico.md", lines.join("\n"), "text/markdown;charset=utf-8");
  }

  function csvCell(val) {
    let str = String(val === undefined || val === null ? "" : val).replace(/\r?\n/g, " ");
    if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
    return `"${str.replace(/"/g, '""')}"`;
  }

  function exportCSV() {
    const inputs = buildPriorityInputs();
    const plan = priority.evaluarPriorizacion(inputs, state.orgAudit);
    const byId = Object.fromEntries(inputs.map((x) => [x.id, x]));
    const rows = [[
      "Posicion", "Bloque", "ID", "Titulo", "Triaje", "Índice de triaje",
      "Puntaje etico", "Amortiguacion", "Necesidad", "Puntaje completo", "Subpilares"
    ]];
    plan.ordenCompleto.forEach((item) => {
      const raw = byId[item.id] || {};
      rows.push([
        String(item.posicion),
        csvCell(item.triage === "critico" ? "Revisión inmediata" : "Ranking"),
        csvCell(item.code),
        csvCell(item.title),
        csvCell(item.triage),
        String(raw.priorityScore ?? 0),
        csvCell(fmt2(item.puntajeEtico)),
        csvCell(fmt2(item.amortiguacion)),
        csvCell(fmt2(item.necesidad, { signoPositivo: true })),
        csvCell(fmt2(item.puntajeCompleto)),
        csvCell(item.findings.map((f) => f.id).join("; "))
      ]);
    });
    downloadFile("priorizacion_etica.csv", rows.map((r) => r.join(",")).join("\n"), "text/csv;charset=utf-8");
  }

  function buildMatrix52CSV() {
    const reqsBySub = {};
    state.requirements.forEach((req) => {
      const res = engine.evaluateRequirement(req.answers, subIndex);
      res.findings.forEach((f) => {
        if (!reqsBySub[f.id]) reqsBySub[f.id] = [];
        reqsBySub[f.id].push(req.code);
      });
    });

    const rows = [["Pilar", "Subpilar", "Códigos", "Documentos", "Fragmentos", "Requisitos"]];
    codebook.p.forEach((p, pi) => {
      p.s.forEach((s, si) => {
        const id = (s.n.match(/^(\d+\.\d+)/) || ["", `${pi + 1}.${si + 1}`])[1];
        const meta = subIndex[id];
        const reqList = reqsBySub[id] ? reqsBySub[id].join("; ") : "";
        rows.push([
          csvCell(`Pilar ${pi + 1}: ${p.n}`),
          csvCell(meta.name),
          csvCell(meta.codes.join("; ")),
          csvCell(meta.docs.join("; ")),
          String(meta.fragmentCount),
          csvCell(reqList)
        ]);
      });
    });
    return rows.map((r) => r.join(",")).join("\n");
  }

  function exportMatrix52CSV() {
    downloadFile("matriz_trazabilidad_52.csv", buildMatrix52CSV(), "text/csv;charset=utf-8");
  }

  function exportJSON() {
    const inputs = buildPriorityInputs();
    const sens = priority.pruebaSensibilidad(inputs, state.orgAudit);
    const plan = sens.base;
    const payload = {
      generatedAt: new Date().toISOString(),
      methodVersion: "v3.2",
      requirements: state.requirements.map((req) => {
        const ev = engine.evaluateRequirement(req.answers, subIndex);
        return {
          ...req,
          importancia: req.importancia ?? null,
          alcance: req.alcance ?? null,
          evaluation: {
            triage: ev.triage,
            triageLabel: ev.triageLabel,
            priorityScore: ev.priorityScore,
            findings: ev.findings.map((f) => ({
              id: f.id,
              score: f.score,
              critical: f.critical,
              reason: f.reason,
              action: f.action
            }))
          }
        };
      }),
      organizationalAudit: state.orgAudit,
      prioritizationV3_2: {
        parametros: plan.parametros,
        ordenCompleto: plan.ordenCompleto.map((item) => ({
          posicion: item.posicion,
          bloque: item.triage === "critico" ? "critico" : "ranking",
          id: item.id,
          code: item.code,
          title: item.title,
          triage: item.triage,
          puntajeEtico: item.puntajeEtico,
          amortiguacion: item.amortiguacion,
          necesidad: item.necesidad,
          puntajeCompleto: item.puntajeCompleto
        })),
        brechas: plan.brechas,
        sensibilidad: sens.variantes.map((v) => ({
          clave: v.clave,
          nombre: v.nombre,
          sinCambios: v.sinCambios,
          cambios: v.cambios
        }))
      }
    };
    downloadFile("validador_etico_export.json", JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
  }

  function validateImportedPayload(parsed) {
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return "El archivo JSON debe contener un objeto raíz válido.";
    }
    if (!Array.isArray(parsed.requirements)) {
      return "Falta el arreglo 'requirements' en el JSON.";
    }

    const qById = Object.create(null);
    engine.QUESTIONS.forEach((q) => {
      qById[q.id] = {
        type: q.type,
        exclusive: q.exclusive || null,
        allowed: new Set(q.options.map((o) => o.v))
      };
    });

    const seenIds = new Set();
    const seenCodes = new Set();
    const forbiddenKeys = new Set(["__proto__", "constructor", "prototype"]);

    for (let i = 0; i < parsed.requirements.length; i++) {
      const r = parsed.requirements[i];
      if (!r || typeof r !== "object" || Array.isArray(r)) {
        return `El requisito #${i + 1} no es un objeto válido.`;
      }
      if (typeof r.id === "string" && r.id) {
        if (forbiddenKeys.has(r.id.trim().toLowerCase())) return `ID interno no permitido '${r.id}' en el requisito #${i + 1}.`;
        if (seenIds.has(r.id)) return `ID interno duplicado '${r.id}' en el requisito #${i + 1}.`;
        seenIds.add(r.id);
      }
      if (r.code !== undefined && typeof r.code !== "string") {
        return `El campo 'code' del requisito #${i + 1} debe ser texto.`;
      }
      const normCode = typeof r.code === "string" ? r.code.trim().toLowerCase() : "";
      if (normCode) {
        if (forbiddenKeys.has(normCode)) return `Código no permitido '${r.code}' en el requisito #${i + 1}.`;
        if (seenCodes.has(normCode)) return `Código duplicado '${r.code}' en el requisito #${i + 1}.`;
        seenCodes.add(normCode);
      }
      if (r.title !== undefined && typeof r.title !== "string") {
        return `El campo 'title' del requisito #${i + 1} debe ser texto.`;
      }
      if (r.desc !== undefined && typeof r.desc !== "string") {
        return `El campo 'desc' del requisito #${i + 1} debe ser texto.`;
      }
      if (r.importancia !== undefined && r.importancia !== null) {
        if (typeof r.importancia !== "number" || !Number.isInteger(r.importancia) || r.importancia < 1 || r.importancia > 3) {
          return `El campo 'importancia' del requisito #${i + 1} debe ser 1, 2, 3 o null.`;
        }
      }
      if (r.alcance !== undefined && r.alcance !== null) {
        if (typeof r.alcance !== "number" || !Number.isInteger(r.alcance) || r.alcance < 1 || r.alcance > 3) {
          return `El campo 'alcance' del requisito #${i + 1} debe ser 1, 2, 3 o null.`;
        }
      }
      if (r.answers !== undefined) {
        if (!r.answers || typeof r.answers !== "object" || Array.isArray(r.answers)) {
          return `El campo 'answers' del requisito #${i + 1} debe ser un objeto.`;
        }
        for (const [qid, val] of Object.entries(r.answers)) {
          const spec = Object.prototype.hasOwnProperty.call(qById, qid) ? qById[qid] : null;
          if (!spec) {
            return `Pregunta desconocida '${qid}' en el requisito #${i + 1}.`;
          }
          if (spec.type === "single") {
            if (typeof val !== "string" || !spec.allowed.has(val)) {
              return `Valor inválido '${String(val)}' para '${qid}' en el requisito #${i + 1}.`;
            }
          } else {
            if (!Array.isArray(val) || val.some((v) => typeof v !== "string" || !spec.allowed.has(v))) {
              return `Lista de opciones inválida para '${qid}' en el requisito #${i + 1}.`;
            }
            if (spec.exclusive && val.length > 1 && val.includes(spec.exclusive)) {
              return `Opción exclusiva '${spec.exclusive}' mezclada con otras en '${qid}' del requisito #${i + 1}.`;
            }
          }
        }
      }
    }

    if (parsed.organizationalAudit !== undefined) {
      if (!parsed.organizationalAudit || typeof parsed.organizationalAudit !== "object" || Array.isArray(parsed.organizationalAudit)) {
        return "El campo 'organizationalAudit' debe ser un objeto.";
      }
      const allowedOrgVals = new Set(["si", "parcial", "no", "na", ""]);
      for (const [k, v] of Object.entries(parsed.organizationalAudit)) {
        if (!engine.ORGANIZATIONAL_IDS.has(k)) {
          return `Subpilar organizacional desconocido '${k}' en 'organizationalAudit'.`;
        }
        if (typeof v !== "string" || !allowedOrgVals.has(v)) {
          return `Estado organizacional inválido '${String(v)}' para '${k}'.`;
        }
      }
    }

    return null;
  }

  function importJSONFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const errMsg = validateImportedPayload(parsed);
        if (errMsg) {
          alert("JSON inválido: " + errMsg);
          return;
        }
        if (state.requirements.length > 0 || Object.keys(state.orgAudit || {}).length > 0) {
          if (!confirm("Importar este archivo reemplazará el proyecto actual. ¿Continuar?")) {
            return;
          }
        }
        state.requirements = parsed.requirements.map((r) => ({
          id: typeof r.id === "string" && r.id ? r.id : uid(),
          code: r.code || "REQ",
          title: r.title || "Requisito importado",
          desc: r.desc || "",
          importancia: r.importancia === 1 || r.importancia === 2 || r.importancia === 3 ? r.importancia : null,
          alcance: r.alcance === 1 || r.alcance === 2 || r.alcance === 3 ? r.alcance : null,
          answers: { ...engine.defaultAnswers(), ...(r.answers || {}) }
        }));
        state.orgAudit = parsed.organizationalAudit ? { ...parsed.organizationalAudit } : {};
        state.activeReqId = state.requirements[0] ? state.requirements[0].id : null;
        saveState();
        renderAll();
      } catch (err) {
        alert("No se pudo leer el archivo JSON: " + err.message);
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // --- EVENTS ---
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      document.querySelectorAll(".tab-panel").forEach((p) => {
        p.hidden = p.id !== `tab-${btn.dataset.tab}`;
      });
    });
  });

  document.getElementById("btn-theme").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    applyTheme();
  });

  document.getElementById("btn-load-demo").addEventListener("click", loadDemoRequirements);
  document.getElementById("btn-demo-empty").addEventListener("click", loadDemoRequirements);

  const addNew = () => { createRequirement(); renderAll(); };
  document.getElementById("btn-new-req").addEventListener("click", addNew);
  document.getElementById("btn-new-req-empty").addEventListener("click", addNew);

  document.getElementById("btn-delete-req").addEventListener("click", () => {
    const req = getActiveReq();
    if (!req) return;
    if (!confirm(`¿Eliminar el requisito "${req.code} · ${req.title || "Sin título"}"?`)) return;
    state.requirements = state.requirements.filter((r) => r.id !== req.id);
    state.activeReqId = state.requirements[0] ? state.requirements[0].id : null;
    saveState();
    renderAll();
  });

  ["req-code", "req-title", "req-desc"].forEach((id) => {
    document.getElementById(id).addEventListener("input", (e) => {
      const req = getActiveReq();
      if (!req) return;
      if (id === "req-code") req.code = e.target.value;
      if (id === "req-title") req.title = e.target.value;
      if (id === "req-desc") req.desc = e.target.value;
      saveState();
      renderReqList();
      renderIntegration();
      renderPillarBars();
      renderPlan();
    });
  });

  ["req-importancia", "req-alcance"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", (e) => {
      const req = getActiveReq();
      if (!req) return;
      const v = e.target.value === "" ? null : Number(e.target.value);
      if (id === "req-importancia") req.importancia = v;
      if (id === "req-alcance") req.alcance = v;
      saveState();
      renderNeedFields(req);
      renderIntegration();
      renderPlan();
    });
  });

  document.getElementById("btn-export-md").addEventListener("click", exportMarkdown);
  document.getElementById("btn-export-csv").addEventListener("click", exportCSV);
  document.getElementById("btn-export-json").addEventListener("click", exportJSON);
  document.getElementById("btn-export-matrix-csv").addEventListener("click", exportMatrix52CSV);
  document.getElementById("btn-import-json").addEventListener("click", () => {
    document.getElementById("import-json-input").click();
  });
  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    importJSONFile(file);
    e.target.value = "";
  });

  const closeTraceModal = () => { document.getElementById("trace-modal").hidden = true; };
  const closeCodebookModal = () => { document.getElementById("codebook-modal").hidden = true; };
  document.getElementById("modal-close").addEventListener("click", closeTraceModal);
  document.getElementById("modal-close-bg").addEventListener("click", closeTraceModal);
  document.getElementById("btn-open-codebook").addEventListener("click", () => {
    renderCodebookModal();
    document.getElementById("codebook-modal").hidden = false;
  });
  document.getElementById("codebook-modal-close").addEventListener("click", closeCodebookModal);
  document.getElementById("codebook-modal-close-bg").addEventListener("click", closeCodebookModal);
  document.getElementById("codebook-search").addEventListener("input", renderCodebookModal);
  document.getElementById("codebook-scope-filter").addEventListener("change", renderCodebookModal);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const traceModal = document.getElementById("trace-modal");
    const codebookModal = document.getElementById("codebook-modal");
    if (traceModal && !traceModal.hidden) closeTraceModal();
    else if (codebookModal && !codebookModal.hidden) closeCodebookModal();
  });

  renderAll();
})();

