# Método de priorización de requisitos: proceso en cuatro fases (v3.2)

**Propósito.** Ordenar los requisitos de un sistema con IA según cuánto conviene corregir sus problemas éticos, considerando la necesidad del requisito para el proyecto y las condiciones de la organización que lo desarrolla.

**Versión.** 3.2. Cambios frente a 3.1: conteo corregido (16 sin control con vínculos indirectos), alcance de la necesidad precisado, criterio de desempate, hallazgos mostrados frente a los K que puntúan, valores por defecto de importancia y alcance, y factores de vínculos indirectos.

**Estado.** Diseño propuesto, sin validación externa. Los pesos, topes, ajustes y vínculos son decisiones de diseño justificadas con el libro de códigos, y se someten a prueba de sensibilidad.

---

## Resumen del proceso

| Fase | Entrada | Salida |
|---|---|---|
| 1. Empresa | Estado de los 12 controles organizacionales y tabla de vínculos | Amortiguación del puntaje ético por requisito y brechas |
| 2. Detección | Requisitos con su ficha de 10 preguntas y 2 preguntas de necesidad | Puntaje ético y necesidad (2 salidas separadas) |
| 3. Integración | Salidas de las fases 1 y 2 | Puntaje completo por requisito |
| 4. Ranking | Puntajes completos y palancas | Orden de requisitos y correcciones que aportan a otros |

---

## Fase 1. Empresa

**Idea.** Los controles organizacionales que funcionan amortiguan los problemas de los requisitos que cubren. Un control que no cumple no amortigua nada.

**Entrada.**

1. Estado de los 12 subpilares organizacionales, respondido una vez por proyecto: sí cumple, parcial, no cumple o no aplica.
2. Tabla de vínculos entre cada control y los subpilares de requisito. Se usan solo los vínculos directos en el método principal.

**Proceso.**

1. Para cada subpilar de requisito *s*, se calcula un factor de amortiguación según el control vinculado:
   - sí cumple: 0,75
   - parcial: 0,9
   - no cumple o no aplica: 1
   
   Si *s* tiene varios controles, se toma el de mejor estado (el factor más bajo).
   Un control sin evaluar se trata como «no aplica» (factor 1) y se muestra con una advertencia.
2. Para cada requisito, amortiguación = suma, sobre los K hallazgos que entran en el puntaje ético, de peso × (1 − factor), dividida entre K.
3. Amortiguación 0 cuando ningún control vinculado está en «sí» ni en «parcial».

**Salida.** Amortiguación del puntaje ético por requisito, junto con la lista de controles que no cumplen o están en parcial.

**Nota.** Un control que no cumple no sube el puntaje. Para que el riesgo no quede oculto, esos controles aparecen en el informe como brechas, aparte del ranking.

---

## Fase 2. Detección

**Entrada.** Cada requisito con su ficha de 10 preguntas (motor de triaje, sin cambios) y dos preguntas de necesidad:

- **Importancia para el sistema:** central (3), importante (2) o accesoria (1).
- **Alcance:** pocas personas (1), un grupo (2) o todos los usuarios (3).

**Proceso.**

1. El motor devuelve los hallazgos del requisito, cada uno con su peso (6 a 10) y su subpilar.

   Si importancia o alcance no están evaluados, se usa 2 en el que falte y se muestra una advertencia. Con 2 y 2, la necesidad es 0.
2. Puntaje ético = suma de los K pesos más altos, dividida entre K. Con K = 5 por defecto. Los hallazgos se toman en el orden que devuelve el motor. Si hay menos de K hallazgos, se suman los que haya y se divide igualmente entre K. Así cuentan la cantidad de problemas (hasta K) y su gravedad.
3. Necesidad = (importancia − 2) + (alcance − 2). Va de −2 a +2.

**Salidas separadas.**

- **Puntaje ético** (0 a 10 aproximadamente).
- **Necesidad** (−2 a +2).

Mantenerlas separadas permite que la fase 3 muestre cuánto aporta cada una.

---

## Fase 3. Integración

**Entrada.** Salidas de las fases 1 y 2.

**Puntaje completo del requisito:**

puntaje(r) = puntaje ético(r) − amortiguación(r) + necesidad(r)

Se conservan las tres partes en el resultado para que sea visible qué aportó cada una.

---

## Fase 4. Ranking

**Entrada.** Puntajes completos y lista de controles en parcial o no cumple.

**Proceso.**

1. Ordenar los requisitos así: primero por puntaje completo, de mayor a menor; con empate, por puntaje ético; y, si persiste, por el código del requisito.
2. Para cada requisito, mostrar todos sus hallazgos como subpilares a corregir, con su acción sugerida. Los K que entran en el puntaje van destacados. Corregir un hallazgo fuera de los K no cambia el puntaje; se muestra para completar el plan, y el informe lo dice.
3. Para cada corrección (subpilar a corregir), mostrar qué otros requisitos mejoraría, con su subpilar. Por ejemplo, si corregir 7.6 ayuda a REQ-02, REQ-03 y REQ-15, eso se muestra. Esta información aparece al lado del ranking y no se suma al puntaje, para que no se cuente dos veces.
4. Para cada control en no cumple o parcial, mostrar los requisitos que afecta, aunque no suban en el ranking. Los controles sin vínculo directo aparecen sin requisitos afectados.

**Bloque de requisitos críticos.** Los requisitos con nivel de triaje crítico van siempre arriba, en un bloque aparte con el título «Revisión inmediata, fuera del ranking». Dentro de cada bloque, el orden es el puntaje completo. Así el ranking coincide con la pestaña de triaje.

**Salida.** Ranking de requisitos con su desglose, correcciones sugeridas y lista de brechas de proyecto.

---

## Prueba de sensibilidad

Se repite el cálculo variando:

- la necesidad multiplicada por 0,5 (rango ±1) y por 1,5 (rango ±3);
- el factor de «sí cumple»: 0,6 y 0,85, con «parcial» fijo en 0,9. Con «sí» en 0,9 los dos estados quedarían iguales, por eso no se usa ese valor;
- la variante con vínculos indirectos además de los directos, con los mismos factores (0,75 y 0,9).
- el tope K: 3 y 7. En cada variante el divisor del puntaje ético y de la amortiguación pasa a ser K.

Se registra qué requisitos cambian de posición en cada variante. Si el orden casi no cambia, el resultado es robusto. Si cambia mucho, el resultado depende de un supuesto y debe reportarse como tal.

---

## Decisiones pendientes

1. **Quién responde las preguntas de necesidad.**
2. **Valores de amortiguación** (0,75 y 0,9 propuestos) y si se justifican con el libro de códigos.
3. **Qué hallazgos cuentan como «a corregir».** Se muestran todos; solo los K que puntúan entran en el puntaje. Propuesta aceptada, pendiente de confirmar por el autor.
4. **Tabla de vínculos.** Ver `docs/Tabla_vinculos_controles_subpilares_BORRADOR.md`. Solo con vínculos directos quedan 25 subpilares evaluables sin control (15 cubiertos). Con vínculos indirectos quedan 16 (24 cubiertos). La variante principal usa solo directos; la variante con indirectos es parte de la sensibilidad.
5. **Tope de hallazgos.** Cinco propuesto.

## Subpilares sin control

Cinco subpilares organizacionales (2.8, 3.5, 4.5, 5.1 y 5.2) no tienen vínculo directo: nunca amortiguan el puntaje y aparecen en la lista de brechas sin requisitos afectados.

## Limitaciones

- Los pesos del motor son heurísticos.
- Las preguntas de necesidad son juicio, no medición.
- La amortiguación puede ocultar riesgos que el proyecto no ha atendido. Se mitiga mostrando las brechas aparte.
- La necesidad tiene un rango de 4 frente a un puntaje ético de 0 a 10. Solo puede invertir el orden de dos requisitos cuyo puntaje ético difiera en menos de 4. Es intencional, pero hay que decirlo así en el póster.
- Ninguna parte del método está validada contra resultados externos. Se presenta como herramienta de ordenamiento transparente y ajustable.
