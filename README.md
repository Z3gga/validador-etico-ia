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
Validador etico/
├── index.html          # Interfaz principal con 4 pestañas y modal de trazabilidad
├── styles.css          # Estilos (modo claro y oscuro)
├── data/
│   └── codebook.js     # Libro de códigos fijo: 7 pilares, 52 subpilares, 252 fragmentos
└── js/
    ├── engine.js       # Cuestionario adaptativo, 40 reglas de requisito y 12 organizacionales
    └── app.js          # Lógica de interfaz, backlog, trazabilidad y exportación
```

---

## Cómo usar

1. Abre `index.html` en tu navegador (doble clic o arrastrando el archivo).
2. En la pestaña **1. Requisitos**, haz clic en **Cargar ejemplos** para probar casos precargados o presiona **+ Nuevo** para evaluar tus propios requisitos.
3. Responde el cuestionario adaptativo según lo que especifica el requisito y revisa en vivo el nivel de triaje (`Crítico`, `Alto`, `Medio`, `Bajo`) y las acciones sugeridas.
4. En **2. Gobernanza del Proyecto (12)**, evalúa una sola vez las prácticas organizacionales del proyecto.
5. En **3. Trazabilidad 52/52**, explora o filtra todos los subpilares, códigos y citas de los marcos fuente.
6. En **4. Priorización y Exportar**, revisa el orden de prioridad del backlog y descarga el informe en `.md`, `.csv` o `.json`.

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

