# AVANCE 1 – TEMA 2
## Dimensionamiento de caldera y condensador mediante IAPWS-IF97

**Curso:** Turbinas a Vapor y Gas — UNMSM, semestre 2026-II  
**Docente:** Mg. Jairo Pinedo T.  
**Grupo:** [Completar integrantes]  
**Fecha:** [Completar]

### 1. Problema y objetivo

Calcular, a partir de la potencia neta de un ciclo de vapor, el flujo másico de vapor, la potencia térmica recibida en caldera, la potencia térmica rechazada en condensador y el flujo de agua de enfriamiento. Construir un prototipo PWA para consultar parámetros y resolver el ciclo por IF97.

### 2. Elección justificada del modelo

Se usa ciclo Rankine simple real con cuatro estados: (1) salida de condensador/entrada de bomba: líquido saturado; (2) salida de bomba/entrada de caldera: líquido comprimido; (3) salida de caldera/entrada de turbina: vapor sobrecalentado; (4) salida de turbina/entrada de condensador: vapor húmedo o sobrecalentado. Se adopta régimen permanente y se modelan irreversibilidades mediante eficiencias isentrópicas.

Es una **elección de modelado del grupo**. El enunciado proporciona resultados mínimos, pero no especifica necesariamente los valores de entrada ni todos los supuestos.

### 3. Variables y unidades

| Entrada | Símbolo | Unidad |
| --- | --- | --- |
| Potencia neta de ciclo | W_neta | MW |
| Presión caldera | P_b | MPa |
| Temperatura vapor en turbina | T_3 | °C |
| Presión condensador | P_c | kPa |
| Eficiencia isentrópica turbina | η_t | % |
| Eficiencia isentrópica bomba | η_p | % |
| Temperatura entrada agua de enfriamiento | T_a,e | °C |
| Temperatura salida agua de enfriamiento | T_a,s | °C |

Internamente se usan MPa, K, kJ/kg, kJ/(kg.K), kg/s, kW. Se convierte 1 MPa = 1000 kPa, T[K] = T[°C] + 273.15 y 1 MW = 1000 kW.

### 4. Ecuaciones (cada estado calculado con IF97)

1. `h1, s1 = IF97(Pcond, x=0)`. Se usa saturación líquida.
2. `h2s = IF97(Pcaldera, s=s1).h`.
3. `h2 = h1 + (h2s-h1)/ηp`.
4. `h3, s3 = IF97(Pcaldera, T3)`.
5. `h4s = IF97(Pcond, s=s3).h`.
6. `h4 = h3 - ηt (h3-h4s)`.
7. `w_t = h3-h4`; `w_p = h2-h1`; `w_neto = w_t-w_p`.
8. `m_v = (W_neta[MW] · 1000) / w_neto`.
9. `Q_caldera[kW] = m_v (h3-h2)`.
10. `Q_cond[kW] = m_v (h4-h1)`.
11. `m_agua = Q_cond[kW] / [cp_agua (T_a,s - T_a,e)]`.
12. `η_termica = (w_t-w_p)/(h3-h2)`.
13. Verificación: `Q_caldera - Q_cond - W_neta[kW] ≈ 0`.

### 5. Supuestos

- Ciclo simple, flujo permanente, bomba y turbina adiabáticas.
- Sin pérdidas de carga entre equipos.
- Salida del condensador: líquido saturado; salida de caldera: sobrecalentado.
- Eficiencias isentrópicas conocidas; las propiedades se extraen de IAPWS-IF97.
- Potencia neta del ciclo, sin eficiencia del generador ni consumos auxiliares.
- El calor rechazado en el condensador se transfiere íntegramente al agua de enfriamiento.
- `cp_agua = 4.18 kJ/(kg.K)` constante (primera aproximación).

### 6. Restricciones / límites de validez

- El programa inicial restringe presión caldera hasta 20 MPa (subcrítico) y temperatura entrada de vapor hasta 600 °C.
- La temperatura en estado 3 tiene que superar la temperatura de saturación a Pcaldera.
- La presión de caldera es mayor que la del condensador.
- La temperatura de salida del agua de enfriamiento tiene que superar la de entrada y ser menor que la de saturación a Pcond.
- El modelo no dimensiona superficies de intercambio, ni combustible, ni rendimiento de combustión; estima **cargas térmicas** y **caudales**.
- **T–s representado esquemáticamente:** los puntos son de IF97, los trazos entre estados no son trayectorias termodinámicas detalladas.

### 7. Diagrama funcional del algoritmo

Entradas -> Validación física y conversión de unidades -> IF97 estados 1, 2s, 2, 3, 4s y 4 -> Eficiencias y balances -> Caudales y potencias -> Comprobación de energía -> Resultados y gráficos.

### 8. Plan de validación (OBLIGATORIO y todavía pendiente)

Se necesitan resultados auténticos de los ejemplos resueltos; no se deben inventar.

| Ejemplo (obra, edición, capítulo, problema) | Resultado principal y unidad | Libro | App | Error relativo (%) |
| --- | --- | --- | --- | --- |
| Cengel & Boles, ejemplo 1 [completar] | [ ] | [ ] | [ ] | [ ] |
| Cengel & Boles, ejemplo 2 [completar] | [ ] | [ ] | [ ] | [ ] |
| Dixon / Yahya / Saravanamuttoo, ejemplo 3 [completar] | [ ] | [ ] | [ ] | [ ] |
| Cálculo manual del grupo [completar] | [ ] | [ ] | [ ] | [ ] |

`Error relativo (%) = 100 × |Resultado_app - Resultado_referencia| / |Resultado_referencia|`

**Meta:** ≤ 2 % por ejemplo. Si los libros emplean un modelo ideal o supuestos distintos, deben ajustarse las entradas o explicarse explícitamente las diferencias.

### 9. Sensibilidad a dos parámetros

- A) Variar eficiencia isentrópica de turbina y observar cambio en flujo requerido de vapor para potencia neta fija.
- B) Variar presión del condensador y observar cambio en calor rechazado y flujo de agua de enfriamiento.

Mantener todas las otras entradas constantes, registrar tablas/gráficos y explicar relaciones termodinámicas.

### 10. Cronograma y tareas del grupo

| Hito | Acción |
| --- | --- |
| Semana 12 | Presentar este modelo, ecuaciones, supuestos, flujo lógico y estrategia de validación |
| Semana 14 | Demostrar funcionamiento en móvil, cambio de un dato y gráficos |
| Semana 16 | Entregar PWA, PDF de 6–8 páginas y realizar defensa oral individual |

**Distribución de trabajo:** [integrante / contribución por definir].

### 11. Declaración de uso de IA — BORRADOR A ADAPTAR

> Durante el desarrollo se consultó ChatGPT como apoyo para estructurar el modelo, obtener un prototipo de código Python/FastAPI y preparar documentación. El grupo revisará y validará las fórmulas, la implementación y los resultados contra bibliografía antes de la entrega. Cada integrante será responsable de comprender y explicar sus aportes.

**Nota:** adaptar esta declaración a lo realmente realizado. No presentar como validado un modelo que todavía no ha pasado las pruebas bibliográficas.
