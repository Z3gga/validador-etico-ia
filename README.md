# Validador Ético de Requisitos con IA

Herramienta web autocontenida de **triaje determinista y priorización temprana de riesgos éticos** para requisitos de software que incorporan Inteligencia Artificial, basada en un libro de códigos consolidado de **6 marcos internacionales** (Unión Europea, UNESCO, NIST, OCDE, AI4People e IEEE).

---

## Características principales

- **Cobertura del libro de códigos (52 / 52 subpilares)**:
  - **40 subpilares evaluables automáticamente a nivel de requisito** (32 directos de requisito + 8 mixtos confirmables en el proyecto) mediante un motor de reglas deterministas.
  - **12 subpilares organizacionales** de evaluación **manual** (una vez por proyecto) en un módulo de auditoría dedicado; no entran al triaje ni al ranking automático de requisitos.
- **Cuestionario adaptativo en lenguaje cotidiano**: 10 preguntas organizadas en 5 bloques condicionales (una operación `CRUD` básica sin impacto en personas solo responde 3 preguntas).
- **Control de ruido y priorización transparente**: destaca hasta **5 focos principales** (criticidad o peso `>= 8`) ordenados por: `criticidad → peso heurístico (6–10) → respaldo documental (cantidad de marcos fuente y fragmentos) → ID de subpilar`.
- **Trazabilidad completa**: cada subpilar detectado enlaza directamente con su justificación, códigos y los **252 fragmentos** originales de los 6 marcos.
- **Gestión multi-requisito y portabilidad**: backlog persistente en `localStorage`, **importación/exportación JSON con validación de esquema** para mover proyectos entre navegadores o despliegues estáticos, y exportación a **Markdown (`.md`)** y **CSV**.
- **Sin dependencias ni servidor**: funciona abriendo `index.html` directamente en cualquier navegador moderno.

> **Nota metodológica:** Este prototipo es un instrumento de **triaje determinista y trazabilidad** (no una versión de C-v7.4). Los puntajes de regla (`6–10`) son heurísticos de triaje y no implementan los tres criterios de gravedad de C-v7.4. El desempate por cantidad de marcos y fragmentos mide **consenso/respaldo documental** en el libro de códigos (con sesgo natural hacia los marcos con más fragmentos, como UE y UNESCO), no gravedad clínica ni legal. Los ejemplos precargados (`REQ-01` a `REQ-03`) son casos ilustrativos, no una validación empírica independiente.

---

## Estructura del proyecto

```text
validador-etico-ia/
├── index.html          # Interfaz principal con 4 pestañas (una por fase) y modal de trazabilidad
├── styles.css          # Estilos (modo claro y oscuro)
├── data/
│   └── codebook.js     # Libro de códigos fijo: 7 pilares, 52 subpilares, 252 fragmentos
├── docs/
│   ├── Metodo_priorizacion_v3_2_proceso.md
│   └── Tabla_vinculos_controles_subpilares_BORRADOR.md
└── js/
    ├── engine.js       # Cuestionario adaptativo, 40 reglas de requisito y 12 organizacionales
    ├── priority.js     # Módulo de priorización en 4 fases (método v3.2) y prueba de sensibilidad
    └── app.js          # Lógica de interfaz, backlog, integración, ranking y exportación
```

---

## Cómo usar (4 pestañas · 4 fases del método v3.2)

1. Abre `index.html` en tu navegador (doble clic o arrastrando el archivo).
2. **1. Detección**: carga los ejemplos de prueba o crea nuevos requisitos, define **importancia** y **alcance** (necesidad), responde el cuestionario adaptativo y revisa en vivo el triaje, el puntaje ético y el modal de trazabilidad («Ver códigos y fragmentos»).
3. **2. Empresa**: evalúa una sola vez los 12 controles organizacionales del proyecto (`Sí cumple`, `Parcial`, `No cumple`, `No aplica`).
4. **3. Integración**: revisa por requisito los cuatro valores (`Puntaje ético`, `Amortiguación`, `Necesidad` y `Puntaje completo`) y despliega cada fila para ver los subpilares que amortiguan por vínculo directo y los que no tienen control directo.
5. **4. Ranking y plan**: consulta el aviso de revisión humana, el bloque «Revisión inmediata, fuera del ranking» (críticos), el ranking con plan de corrección, las brechas organizacionales abiertas, la prueba de sensibilidad (7 variantes), la cobertura por pilar y los botones de exportación (`.md`, `.csv`, `.json`, importar `.json` y **Exportar matriz 52/52 (CSV)**).

---

## Niveles de triaje

| Nivel | Criterio | Acción recomendada |
| :--- | :--- | :--- |
| **Crítico** | Activa el subpilar `5.6` (vigilancia, sistema encubierto o puntuación ciudadana) | Detener o rediseñar el requisito antes de continuar |
| **Alto** | `>= 2` hallazgos con peso `>= 8`, o `>= 1` con peso `>= 9` y `>= 3` hallazgos totales, o `>= 5` con peso `>= 7`, o `>= 9` hallazgos activos | Revisión ética obligatoria y mitigación previa al desarrollo |
| **Medio** | Hallazgos activos sin alcanzar los umbrales de `Alto` ni `Crítico` | Mitigación recomendada durante la especificación |
| **Bajo** | `0` hallazgos activos | Continuar con el flujo normal de desarrollo |

---

## Nota sobre el libro de códigos

El archivo `data/codebook.js` conserva intacta la estructura fija de **7 pilares**, **52 subpilares** y **252 fragmentos** del mapa de códigos original, sin alterar sus nombres, justificaciones ni citas documentales.

