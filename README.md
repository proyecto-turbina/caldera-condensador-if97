# PWA: Dimensionamiento de caldera y condensador (UNMSM)

**Tema 2 — Turbinas a Vapor y Gas — 2026-II**  
Prototipo académico: FastAPI + Python + `iapws` (IAPWS-IF97) + HTML/CSS/JS sin dependencias de frontend.

## 1. Objetivo

Dado el valor de potencia neta de un ciclo Rankine simple, determinar:

1. Caudal másico de vapor (kg/s).
2. Potencia térmica suministrada a la caldera (MW).
3. Potencia térmica rechazada en el condensador (MW).
4. Caudal másico de agua de enfriamiento (kg/s).

Además se calculan cuatro estados de ciclo, rendimiento térmico, diagrama T–s con campana de saturación y barridos de sensibilidad respecto a dos variables.

## 2. Estructura de carpetas

```text
pwa_caldera_condensador/
├── main.py                     # Modelo Rankine y rutas FastAPI
├── requirements.txt            # iapws y servidor
├── .python-version             # Python 3.11 para servidor
├── MODELO_AVANCE_1.md          # Modelo, hipótesis y validación pendiente
├── test_modelo.py              # Pruebas de balances físicos
└── static/
    ├── index.html              # Interfaz móvil
    ├── style.css               # Diseño adaptable
    ├── app.js                  # Datos, resultados y gráficos SVG
    ├── manifest.webmanifest    # PWA instalable
    ├── sw.js                   # Caché de interfaz (no de cálculos)
    └── icons/                  # Iconos para instalación
```

## 3. Ejecutar en Windows, paso a paso

1. Instala **Python 3.11** y **Visual Studio Code** (opcional).
2. Descomprime la carpeta. Abre una terminal PowerShell en ella.
3. Crea un entorno virtual:

   ```powershell
   py -3.11 -m venv .venv
   ```

4. Actívalo:

   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

   Si PowerShell bloquea la activación, utiliza CMD con `.venv\Scripts\activate.bat` o ejecuta directamente `.venv\Scripts\python.exe`.

5. Instala dependencias:

   ```powershell
   python -m pip install -r requirements.txt
   ```

6. Ejecuta la web:

   ```powershell
   python -m uvicorn main:app --reload
   ```

7. Abre `http://127.0.0.1:8000` en el navegador del PC.
8. Prueba el botón **Calcular dimensionamiento**. Debes observar cuatro valores, tabla de estados y gráficos.
9. Comprueba API opcional en `http://127.0.0.1:8000/docs`.
10. Pruebas automáticas:

   ```powershell
   python -m unittest test_modelo.py
   ```

## 4. Cómo convertirlo en un enlace PWA para Android/iPhone

Es imprescindible que el teléfono acceda mediante **HTTPS** para instalar la PWA en condiciones normales.

### Publicar en GitHub

1. Inicia sesión en https://github.com/ y elige **New repository**.
2. Ponle nombre, por ejemplo, `caldera-condensador-if97`.
3. Elige repo público o privado según preferencia.
4. Sube **todos los archivos y carpetas de este proyecto**, manteniendo su estructura. No subas `.venv` ni contraseñas.
5. Verifica que `main.py`, `requirements.txt` y `static/index.html` estén en el repositorio.

### Publicar en Render

1. Entra a https://dashboard.render.com/ y conecta tu cuenta de GitHub.
2. Elige **New > Web Service** (no Static Site; el cálculo requiere Python).
3. Selecciona el repositorio creado.
4. Configura lo siguiente:

   - Language: `Python 3`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - Plan: una opción disponible que admita Web Services (puede ser Free para una demo).

5. Espera a que el despliegue muestre que el servicio funciona.
6. Render mostrará el **enlace HTTPS real** `https://NOMBRE-DE-TU-SERVICIO.onrender.com` (el nombre real lo asigna Render).
7. Abre ese enlace en Android o iPhone y comprueba que los cálculos responden.

**Android (Chrome):** menú del navegador > *Instalar aplicación* o *Añadir a pantalla de inicio* (según versión).  
**iPhone (Safari):** Compartir > *Añadir a pantalla de inicio*.

**Importante:** Render Free puede suspender el servicio tras inactividad; abre la aplicación antes de la sustentación. Los archivos de la interfaz pueden quedar en caché, pero **los cálculos requieren conexión**, pues IAPWS-IF97 corre en el servidor Python. No se afirma funcionamiento offline completo.

## 5. Datos iniciales (solo para probar la app)

| Variable | Valor |
| --- | ---: |
| Potencia neta | 100 MW |
| Presión caldera | 10 MPa |
| Vapor entrada turbina | 480 °C |
| Presión condensador | 10 kPa |
| Eficiencia turbina | 85 % |
| Eficiencia bomba | 80 % |
| Agua refrigeración entrada/salida | 20 / 30 °C |

**No son datos extraídos de los libros ni validación.** Se eligieron únicamente para una primera prueba funcional.

## 6. Balance de energía

Caldera: `Q_caldera = m_v (h3 - h2)`  
Turbina: `W_turbina = m_v (h3 - h4)`  
Bomba: `W_bomba = m_v (h2 - h1)`  
Condensador: `Q_cond = m_v (h4 - h1)`  
Potencia neta: `W_neta = W_turbina - W_bomba`  
Agua refrigeración: `m_agua = Q_cond / [4.18 * (T_salida - T_entrada)]`

Se espera `Q_caldera - Q_cond - W_neta = 0` (redondeo numérico aparte).

## 7. Límites del prototipo

- Ciclo Rankine **simple**, sin regeneración ni recalentamiento.
- Presión de caldera subcrítica (hasta 20 MPa en los controles), entrada sobrecalentada.
- Bomba y turbina adiabáticas; se usan eficiencias isentrópicas.
- Sin caídas de presión, pérdidas térmicas ni pérdidas eléctricas en generador.
- Agua saturada en estado 1.
- `cp` agua de enfriamiento = 4.18 kJ/(kg.K), constante; hay una aproximación de densidad para m³/h.
- Gráfico T–s une estados mediante segmentos **esquemáticos**; no dibuja curvas termodinámicas de procesos exactas.
- La interfaz puede mostrarse sin red tras cargar; **las solicitudes de cálculo no funcionan offline**.
- Falta validar contra 3 ejemplos de bibliografía + 1 cálculo manual, y completar el informe definitivo.

## 8. Entregas exigidas por el profesor

**Avance 1 (semana 12):** define modelo, ecuaciones, unidades, diagrama, estados, límites de validez y plan de validación. Usa `MODELO_AVANCE_1.md`.  
**Avance 2 (semana 14):** enseña la PWA calculando en teléfono y al modificar una entrada.  
**Final (semana 16):** PWA + informe de 6–8 páginas + defensa oral individual (video de 3 minutos opcional).  

Para validar, documenta 2 ejemplos de Cengel & Boles y 1 de Dixon, Yahya o Saravanamuttoo, más un cálculo a mano. **No inventes datos ni referencias de ejemplos**: registra edición, capítulo, problema, datos, resultado, solución de la app y error (%), conforme al PDF.

## 9. Bibliografía y documentación

- IAPWS, *Revised Release on the IAPWS Industrial Formulation 1997* — https://iapws.org/technical-guidance/release/IF97-Rev
- Biblioteca Python `iapws` — https://iapws.readthedocs.io/en/latest/
- FastAPI en Render — https://render.com/docs/deploy-fastapi
- MDN, PWA instalables — https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable

## 10. Nota de verificación

Los archivos Python y JavaScript han sido revisados sintácticamente. **La ejecución de cálculos con `iapws` deberá comprobarse en tu entorno**, ya que el entorno usado para generar este paquete no permitió descargar esta dependencia. El requisito de validación bibliográfica sigue pendiente.


## Actualización del diagrama T–s (versión 2)

- La campana de saturación se evalúa con `IAPWS97(T=T, x=0)` y `IAPWS97(T=T, x=1)`.
- Los procesos en caldera y condensador son a presión constante.
- La forma de las trayectorias reales de bomba y turbina **no está determinada únicamente por las propiedades de entrada/salida**: aquí se adopta una eficiencia isentrópica acumulada constante para cada presión intermedia. Se declara para evitar confundir el trazado interpolado con una medición experimental.
- Para actualizar una sesión de Codespaces ya abierta: reemplazar los archivos, detener Uvicorn con `Ctrl+C`, reiniciar con `--reload` y recargar la PWA con `Ctrl+Shift+R`.
