(function (global) {
  "use strict";

  const ORGANIZATIONAL_CONTROLS = [
    "1.5", "1.6", "2.4", "2.8", "3.5", "4.5",
    "5.1", "5.2", "6.3", "6.5", "6.6", "7.1"
  ];

  // Tabla de vínculos (docs/Tabla_vinculos_controles_subpilares_BORRADOR.md)
  const VINCULOS_DIRECTOS = {
    "1.5": ["1.1", "1.3", "5.7"],
    "1.6": ["1.1", "1.2", "1.4", "2.1"],
    "2.4": ["2.3"],
    "2.8": [],
    "3.5": [],
    "4.5": [],
    "5.1": [],
    "5.2": [],
    "6.3": ["1.3", "6.1", "6.2", "6.4"],
    "6.5": ["1.4", "1.7"],
    "6.6": ["5.9"],
    "7.1": ["7.2", "7.3", "7.4"]
  };

  const VINCULOS_INDIRECTOS = {
    "1.5": [],
    "1.6": ["1.7"],
    "2.4": ["2.5"],
    "2.8": ["2.5", "7.4"],
    "3.5": ["3.1", "3.2", "3.3", "4.2"],
    "4.5": ["6.2", "6.4"],
    "5.1": ["5.3", "5.4", "5.9"],
    "5.2": ["5.4", "5.8", "7.6"],
    "6.3": [],
    "6.5": ["6.2"],
    "6.6": ["3.3", "6.2"],
    "7.1": []
  };

  const DEFAULT_FACTORES = { si: 0.75, parcial: 0.9, no: 1, na: 1 };

  function redondear2(n) {
    const val = Math.round((Number(n) + Number.EPSILON) * 100) / 100;
    return val === 0 ? 0 : val;
  }

  function formatearNumero(n, opts) {
    const cfg = opts || {};
    const val = redondear2(n);
    if (val === 0) return "0,00";
    const absTxt = Math.abs(val).toFixed(2).replace(".", ",");
    if (val < 0) return `−${absTxt}`;
    return cfg.signoPositivo ? `+${absTxt}` : absTxt;
  }

  // Función pura de la parte 1 (compatible con 3 argumentos y factores opcionales)
  function amortiguacion(hallazgos, controlesPorSubpilar, K = 5, factoresCustom) {
    if (!Array.isArray(hallazgos) || !K || K <= 0) return 0;
    const mapa = controlesPorSubpilar && typeof controlesPorSubpilar === "object" ? controlesPorSubpilar : {};
    const factores = factoresCustom && typeof factoresCustom === "object" ? factoresCustom : DEFAULT_FACTORES;
    const topK = hallazgos.slice(0, K);
    let suma = 0;

    for (const h of topK) {
      const entrada = mapa[h.id];
      const estados = Array.isArray(entrada) ? entrada : (entrada !== undefined ? [entrada] : []);
      let factor = 1;
      for (const estado of estados) {
        const f = Object.prototype.hasOwnProperty.call(factores, estado) ? factores[estado] : 1;
        if (f < factor) factor = f;
      }
      suma += h.score * (1 - factor);
    }

    return suma / K;
  }

  function factorSubpilar(subId, controlesPorSubpilar, factoresCustom) {
    const mapa = controlesPorSubpilar && typeof controlesPorSubpilar === "object" ? controlesPorSubpilar : {};
    const factores = factoresCustom && typeof factoresCustom === "object" ? factoresCustom : DEFAULT_FACTORES;
    const entrada = mapa[subId];
    const estados = Array.isArray(entrada) ? entrada : (entrada !== undefined ? [entrada] : []);
    let factor = 1;
    for (const estado of estados) {
      const f = Object.prototype.hasOwnProperty.call(factores, estado) ? factores[estado] : 1;
      if (f < factor) factor = f;
    }
    return factor;
  }

  function esValorNecesidadValido(v) {
    if (v === null || v === undefined || v === "") return false;
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 3;
  }

  // Fase 1: Detección (puntaje ético y necesidad por separado)
  function fase1Deteccion(hallazgos, contexto, opts) {
    const cfg = opts || {};
    const K = cfg.K || 5;
    const necesidadMult = cfg.necesidadMult !== undefined ? cfg.necesidadMult : 1;
    const lista = Array.isArray(hallazgos) ? hallazgos : [];
    const topK = lista.slice(0, K);

    let sumaPesos = 0;
    for (const h of topK) {
      sumaPesos += h.score;
    }
    const puntajeEticoRaw = K > 0 ? sumaPesos / K : 0;

    const ctx = contexto || {};
    const impValida = esValorNecesidadValido(ctx.importancia);
    const alcValido = esValorNecesidadValido(ctx.alcance);
    const importancia = impValida ? Number(ctx.importancia) : 2;
    const alcance = alcValido ? Number(ctx.alcance) : 2;

    const advertencias = [];
    if (!impValida) {
      advertencias.push("Importancia sin evaluar: se usa 2 por defecto.");
    }
    if (!alcValido) {
      advertencias.push("Alcance sin evaluar: se usa 2 por defecto.");
    }

    const necesidadBase = (importancia - 2) + (alcance - 2);
    const necesidadRaw = necesidadBase * necesidadMult;

    return {
      puntajeEtico: redondear2(puntajeEticoRaw),
      puntajeEticoRaw,
      necesidad: redondear2(necesidadRaw),
      necesidadRaw,
      necesidadBase,
      importancia,
      alcance,
      topKIds: topK.map((h) => h.id),
      sinEvaluar: {
        importancia: !impValida,
        alcance: !alcValido
      },
      advertencias
    };
  }

  // Fase 2: Empresa (mapa de controles por subpilar, amortiguación y brechas)
  function construirControlesPorSubpilar(orgAudit, incluirIndirectos) {
    const audit = orgAudit && typeof orgAudit === "object" ? orgAudit : {};
    const mapa = {};
    const controlesSinEvaluar = [];

    for (const ctrlId of ORGANIZATIONAL_CONTROLS) {
      const estado = audit[ctrlId] || "";
      if (!estado) {
        controlesSinEvaluar.push(ctrlId);
      }
      const subs = [...(VINCULOS_DIRECTOS[ctrlId] || [])];
      if (incluirIndirectos) {
        for (const s of (VINCULOS_INDIRECTOS[ctrlId] || [])) {
          if (!subs.includes(s)) subs.push(s);
        }
      }
      for (const subId of subs) {
        if (!mapa[subId]) mapa[subId] = [];
        mapa[subId].push(estado || "na");
      }
    }

    const advertencias = [];
    if (controlesSinEvaluar.length > 0) {
      advertencias.push(
        `Controles organizacionales sin evaluar (factor 1, como «no aplica»): ${controlesSinEvaluar.join(", ")}.`
      );
    }

    return { controlesPorSubpilar: mapa, controlesSinEvaluar, advertencias };
  }

  function calcularBrechas(requisitosEvaluados, orgAudit) {
    const audit = orgAudit && typeof orgAudit === "object" ? orgAudit : {};
    const brechas = [];

    for (const ctrlId of ORGANIZATIONAL_CONTROLS) {
      const estado = audit[ctrlId] || "";
      if (estado !== "parcial" && estado !== "no") continue;

      const subsDirectos = VINCULOS_DIRECTOS[ctrlId] || [];
      const setDirectos = new Set(subsDirectos);
      const afectados = [];

      for (const req of requisitosEvaluados) {
        const topSet = new Set(req.topKIds || []);
        const subpilares = [];
        for (const f of (req.findings || [])) {
          if (setDirectos.has(f.id)) {
            subpilares.push({ id: f.id, enPuntaje: topSet.has(f.id) });
          }
        }
        if (subpilares.length > 0) {
          afectados.push({
            id: req.id,
            code: req.code,
            title: req.title,
            subpilares
          });
        }
      }

      brechas.push({
        controlId: ctrlId,
        estado,
        subpilaresDirectos: subsDirectos,
        sinVinculoDirecto: subsDirectos.length === 0,
        requisitosAfectados: afectados
      });
    }

    return brechas;
  }

  // Fase 3: Integración
  function fase3Integracion(puntajeEticoRaw, amortiguacionRaw, necesidadRaw) {
    const puntajeEtico = redondear2(puntajeEticoRaw);
    const amort = redondear2(amortiguacionRaw);
    const necesidad = redondear2(necesidadRaw);
    const puntajeCompleto = redondear2(puntajeEticoRaw - amortiguacionRaw + necesidadRaw);

    return {
      puntajeEtico,
      amortiguacion: amort,
      necesidad,
      puntajeCompleto
    };
  }

  function compararRequisitos(a, b) {
    const diffCompleto = redondear2(b.puntajeCompleto) - redondear2(a.puntajeCompleto);
    if (diffCompleto !== 0) return diffCompleto;
    const diffEtico = redondear2(b.puntajeEtico) - redondear2(a.puntajeEtico);
    if (diffEtico !== 0) return diffEtico;
    return String(a.code || "").localeCompare(String(b.code || ""), "es", { numeric: true });
  }

  // Fase 4: Ranking, plan de corrección y brechas
  function evaluarPriorizacion(requisitos, orgAudit, opts) {
    const cfg = Object.assign({
      K: 5,
      factorSi: 0.75,
      factorParcial: 0.9,
      necesidadMult: 1,
      incluirIndirectos: false
    }, opts || {});

    const factores = {
      si: cfg.factorSi,
      parcial: cfg.factorParcial,
      no: 1,
      na: 1
    };

    const fase2Info = construirControlesPorSubpilar(orgAudit, cfg.incluirIndirectos);
    const listaReqs = Array.isArray(requisitos) ? requisitos : [];

    const evaluados = listaReqs.map((r) => {
      const hallazgos = Array.isArray(r.findings) ? r.findings : [];
      const f1 = fase1Deteccion(hallazgos, { importancia: r.importancia, alcance: r.alcance }, {
        K: cfg.K,
        necesidadMult: cfg.necesidadMult
      });
      const amortRaw = amortiguacion(hallazgos, fase2Info.controlesPorSubpilar, cfg.K, factores);
      const f3 = fase3Integracion(f1.puntajeEticoRaw, amortRaw, f1.necesidadRaw);

      return {
        id: r.id,
        code: r.code || "",
        title: r.title || "",
        triage: r.triage || "bajo",
        findings: hallazgos,
        topKIds: f1.topKIds,
        importancia: f1.importancia,
        alcance: f1.alcance,
        sinEvaluar: f1.sinEvaluar,
        advertencias: f1.advertencias,
        puntajeEtico: f3.puntajeEtico,
        amortiguacion: f3.amortiguacion,
        necesidad: f3.necesidad,
        necesidadBase: f1.necesidadBase,
        puntajeCompleto: f3.puntajeCompleto
      };
    });

    // Construir índice de qué requisitos contienen cada subpilar (paso 3 de la Fase 4)
    const reqsPorSubpilar = {};
    for (const item of evaluados) {
      const topSet = new Set(item.topKIds);
      for (const f of item.findings) {
        if (!reqsPorSubpilar[f.id]) reqsPorSubpilar[f.id] = [];
        reqsPorSubpilar[f.id].push({
          id: item.id,
          code: item.code,
          title: item.title,
          enPuntaje: topSet.has(f.id)
        });
      }
    }

    for (const item of evaluados) {
      const topSet = new Set(item.topKIds);
      item.correcciones = item.findings.map((f) => {
        const factor = factorSubpilar(f.id, fase2Info.controlesPorSubpilar, factores);
        const otros = (reqsPorSubpilar[f.id] || []).filter((o) =>
          item.id !== undefined ? o.id !== item.id : o.code !== item.code
        );
        return {
          id: f.id,
          nombre: f.meta ? f.meta.name : f.id,
          pilar: f.meta ? f.meta.pillarName : (f.pilar || ""),
          score: f.score,
          critical: !!f.critical,
          action: f.action || "",
          reason: f.reason || "",
          enPuntaje: topSet.has(f.id),
          factor,
          otrosRequisitos: otros
        };
      });
    }

    const criticos = evaluados.filter((x) => x.triage === "critico").sort(compararRequisitos);
    const ranking = evaluados.filter((x) => x.triage !== "critico").sort(compararRequisitos);
    const ordenCompleto = [...criticos, ...ranking].map((item, idx) => {
      item.posicion = idx + 1;
      return item;
    });

    const brechas = calcularBrechas(evaluados, orgAudit);

    return {
      parametros: cfg,
      criticos,
      ranking,
      ordenCompleto,
      brechas,
      controlesSinEvaluar: fase2Info.controlesSinEvaluar,
      advertenciasEmpresa: fase2Info.advertencias
    };
  }

  // Prueba de sensibilidad: 7 variantes del método v3.2
  function pruebaSensibilidad(requisitos, orgAudit) {
    const base = evaluarPriorizacion(requisitos, orgAudit, {
      K: 5,
      factorSi: 0.75,
      factorParcial: 0.9,
      necesidadMult: 1,
      incluirIndirectos: false
    });

    const posBasePorClave = {};
    base.ordenCompleto.forEach((item, i) => {
      const key = item.id !== undefined ? item.id : item.code;
      posBasePorClave[key] = i + 1;
    });

    const definiciones = [
      { clave: "necesidad_x0_5", nombre: "Necesidad ×0,5 (rango ±1)", opts: { necesidadMult: 0.5 } },
      { clave: "necesidad_x1_5", nombre: "Necesidad ×1,5 (rango ±3)", opts: { necesidadMult: 1.5 } },
      { clave: "si_0_6", nombre: "Factor «sí cumple» = 0,6 (parcial = 0,9)", opts: { factorSi: 0.6, factorParcial: 0.9 } },
      { clave: "si_0_85", nombre: "Factor «sí cumple» = 0,85 (parcial = 0,9)", opts: { factorSi: 0.85, factorParcial: 0.9 } },
      { clave: "con_indirectos", nombre: "Vínculos directos + indirectos (0,75 y 0,9)", opts: { incluirIndirectos: true } },
      { clave: "K_3", nombre: "Tope K = 3 (divisor 3)", opts: { K: 3 } },
      { clave: "K_7", nombre: "Tope K = 7 (divisor 7)", opts: { K: 7 } }
    ];

    const variantes = definiciones.map((def) => {
      const res = evaluarPriorizacion(requisitos, orgAudit, def.opts);
      const cambios = [];
      res.ordenCompleto.forEach((item, i) => {
        const key = item.id !== undefined ? item.id : item.code;
        const posBase = posBasePorClave[key];
        const posVariante = i + 1;
        if (posVariante !== posBase) {
          cambios.push({
            id: item.id,
            code: item.code,
            title: item.title,
            posBase,
            posVariante,
            delta: posBase - posVariante
          });
        }
      });

      return {
        clave: def.clave,
        nombre: def.nombre,
        parametros: res.parametros,
        orden: res.ordenCompleto.map((x) => ({
          id: x.id,
          code: x.code,
          posicion: x.posicion,
          puntajeCompleto: x.puntajeCompleto
        })),
        cambios,
        sinCambios: cambios.length === 0
      };
    });

    return { base, variantes };
  }

  const api = {
    ORGANIZATIONAL_CONTROLS,
    VINCULOS_DIRECTOS,
    VINCULOS_INDIRECTOS,
    DEFAULT_FACTORES,
    redondear2,
    formatearNumero,
    amortiguacion,
    fase1Deteccion,
    construirControlesPorSubpilar,
    fase3Integracion,
    evaluarPriorizacion,
    pruebaSensibilidad
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.amortiguacion = amortiguacion;
    global.EthicsPriority = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
