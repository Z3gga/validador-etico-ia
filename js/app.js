(function () {
  "use strict";

  const STORAGE_KEY = "validador_etico_v2_state";
  const codebook = window.CODEBOOK;
  const engine = window.EthicsEngine;
  const subIndex = engine.buildSubpillarIndex(codebook);

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.requirements)) return parsed;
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
      answers: answers || engine.defaultAnswers()
    };
    state.requirements.push(req);
    state.activeReqId = id;
    saveState();
    return req;
  }

  function loadDemoRequirements() {
    state.requirements = [
      {
        id: uid(),
        code: "REQ-01",
        title: "Catálogo interno de repuestos",
        desc: "El sistema debe permitir crear, editar, buscar y eliminar repuestos en el inventario de bodega.",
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
    renderMatrix();
    renderReport();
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

    renderQuestions(req);
    renderResults(req);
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
          renderQuestions(req);
          renderResults(req);
          renderReqList();
          renderReport();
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
    const primary = res.findings.filter((f) => f.critical || f.score >= 8).slice(0, 5);
    const primaryIds = new Set(primary.map((f) => f.id));
    const secondary = res.findings.filter((f) => !primaryIds.has(f.id));

    if (res.findings.length === 0) {
      sum.innerHTML = `No se detectaron riesgos éticos activos para este requisito. Puede continuar al flujo normal de especificación y desarrollo.`;
    } else {
      sum.innerHTML = `<strong>${primary.length} focos principales</strong> de atención inmediata${secondary.length ? ` (+ ${secondary.length} complementarios desplegables)` : ""} · Prioridad: <strong>${res.priorityScore}</strong>. <span class="muted" style="font-size:0.82rem">Ordenado por criticidad, peso heurístico (6–10) y respaldo en marcos/citas.</span>`;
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
          renderReport();
        });
      });
      container.appendChild(div);
    });

    document.getElementById("org-summary-pill").textContent = `${answered}/12 evaluados · ${gaps} brechas`;
  }

  function renderMatrix() {
    const container = document.getElementById("matrix-container");
    const q = (document.getElementById("matrix-search").value || "").toLowerCase().trim();
    const scopeFilter = document.getElementById("matrix-scope-filter").value;
    container.innerHTML = "";

    codebook.p.forEach((p, pi) => {
      const matchingSubs = p.s.filter((s, si) => {
        const id = (s.n.match(/^(\d+\.\d+)/) || ["", `${pi + 1}.${si + 1}`])[1];
        const meta = subIndex[id];
        if (scopeFilter !== "all" && meta.scope !== scopeFilter) return false;
        if (!q) return true;
        const hay = `${meta.name} ${meta.pillarName} ${meta.codes.join(" ")} ${meta.docs.join(" ")}`.toLowerCase();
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

  function renderReport() {
    const wrap = document.getElementById("priority-table-wrap");
    const pillarCounts = new Array(7).fill(0);

    if (!state.requirements.length) {
      wrap.innerHTML = `<p class="muted">Agrega requisitos en la pestaña 1 para ver la tabla de priorización.</p>`;
    } else {
      const triageRank = { critico: 4, alto: 3, medio: 2, bajo: 1 };
      const rows = state.requirements.map((req) => {
        const res = engine.evaluateRequirement(req.answers, subIndex);
        res.findings.forEach((f) => pillarCounts[f.meta.pillarIndex]++);
        return { req, res };
      }).sort((a, b) =>
        (triageRank[b.res.triage] || 0) - (triageRank[a.res.triage] || 0) ||
        b.res.priorityScore - a.res.priorityScore
      );

      wrap.innerHTML = `
        <table>
          <thead>
            <tr><th>ID</th><th>Requisito</th><th>Triaje</th><th>Subpilares detectados</th><th>Prioridad</th></tr>
          </thead>
          <tbody>
            ${rows.map(({ req, res }) => `
              <tr>
                <td><strong>${esc(req.code)}</strong></td>
                <td>${esc(req.title)}</td>
                <td><span class="triage-dot t-${res.triage}">${esc(res.triage.toUpperCase())}</span></td>
                <td>${res.findings.length ? esc(res.findings.map((f) => f.id).join(", ")) : "—"}</td>
                <td><strong>${res.priorityScore}</strong></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    // Add organizational gaps to pillar counts
    engine.ORG_QUESTIONS.forEach((oq) => {
      const st = state.orgAudit[oq.id];
      if (st === "no" || st === "parcial") {
        pillarCounts[subIndex[oq.id].pillarIndex]++;
      }
    });

    const maxP = Math.max(1, ...pillarCounts);
    const barsEl = document.getElementById("pillar-bars");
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

  function exportMarkdown() {
    const lines = ["# Informe de Evaluación Ética de Requisitos con IA", ""];
    lines.push("## 1. Priorización de Requisitos", "");
    state.requirements.forEach((req) => {
      const res = engine.evaluateRequirement(req.answers, subIndex);
      lines.push(`### ${req.code}: ${req.title}`);
      lines.push(`- **Triaje:** ${res.triageLabel} (Prioridad: ${res.priorityScore})`);
      if (req.desc) lines.push(`- **Descripción:** ${req.desc}`);
      if (!res.findings.length) {
        lines.push("- Sin riesgos éticos activos.");
      } else {
        res.findings.forEach((f) => {
          lines.push(`  - **${f.meta.name}** (Peso ${f.score}/10): ${f.reason} *Acción:* ${f.action}`);
        });
      }
      lines.push("");
    });

    lines.push("## 2. Gobernanza del Proyecto (12 Subpilares Organizacionales)", "");
    engine.ORG_QUESTIONS.forEach((oq) => {
      const st = state.orgAudit[oq.id] || "sin evaluar";
      lines.push(`- **${subIndex[oq.id].name}**: \`${st}\``);
    });

    downloadFile("informe_validador_etico.md", lines.join("\n"), "text/markdown;charset=utf-8");
  }

  function exportCSV() {
    const rows = [["ID", "Titulo", "Triaje", "Prioridad", "Subpilares"]];
    state.requirements.forEach((req) => {
      const res = engine.evaluateRequirement(req.answers, subIndex);
      rows.push([
        req.code,
        `"${(req.title || "").replace(/"/g, '""')}"`,
        res.triage,
        res.priorityScore,
        `"${res.findings.map((f) => f.id).join("; ")}"`
      ]);
    });
    downloadFile("priorizacion_etica.csv", rows.map((r) => r.join(",")).join("\n"), "text/csv;charset=utf-8");
  }

  function exportJSON() {
    const payload = {
      generatedAt: new Date().toISOString(),
      requirements: state.requirements.map((req) => ({
        ...req,
        evaluation: engine.evaluateRequirement(req.answers, subIndex)
      })),
      organizationalAudit: state.orgAudit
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

    const qById = {};
    engine.QUESTIONS.forEach((q) => {
      qById[q.id] = {
        type: q.type,
        allowed: new Set(q.options.map((o) => o.v))
      };
    });

    for (let i = 0; i < parsed.requirements.length; i++) {
      const r = parsed.requirements[i];
      if (!r || typeof r !== "object" || Array.isArray(r)) {
        return `El requisito #${i + 1} no es un objeto válido.`;
      }
      if (r.code !== undefined && typeof r.code !== "string") {
        return `El campo 'code' del requisito #${i + 1} debe ser texto.`;
      }
      if (r.title !== undefined && typeof r.title !== "string") {
        return `El campo 'title' del requisito #${i + 1} debe ser texto.`;
      }
      if (r.desc !== undefined && typeof r.desc !== "string") {
        return `El campo 'desc' del requisito #${i + 1} debe ser texto.`;
      }
      if (r.answers !== undefined) {
        if (!r.answers || typeof r.answers !== "object" || Array.isArray(r.answers)) {
          return `El campo 'answers' del requisito #${i + 1} debe ser un objeto.`;
        }
        for (const [qid, val] of Object.entries(r.answers)) {
          const spec = qById[qid];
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
        state.requirements = parsed.requirements.map((r) => ({
          id: typeof r.id === "string" && r.id ? r.id : uid(),
          code: r.code || "REQ",
          title: r.title || "Requisito importado",
          desc: r.desc || "",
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
      renderReport();
    });
  });

  document.getElementById("matrix-search").addEventListener("input", renderMatrix);
  document.getElementById("matrix-scope-filter").addEventListener("change", renderMatrix);

  document.getElementById("btn-export-md").addEventListener("click", exportMarkdown);
  document.getElementById("btn-export-csv").addEventListener("click", exportCSV);
  document.getElementById("btn-export-json").addEventListener("click", exportJSON);
  document.getElementById("btn-import-json").addEventListener("click", () => {
    document.getElementById("import-json-input").click();
  });
  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    importJSONFile(file);
    e.target.value = "";
  });

  const closeModal = () => { document.getElementById("trace-modal").hidden = true; };
  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("modal-close-bg").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  renderAll();
})();

