# Actualización: diagrama T–s versión 2

Esta mejora sustituye el gráfico de segmentos rectos por un diagrama con campana de saturación calculada con IF97 y procesos termodinámicos aproximados. No cambia los resultados del dimensionamiento ni los gráficos de sensibilidad.

## Actualizar en GitHub Codespaces

1. Arrastra `Mejora_Grafico_TS_IF97.zip` desde tu computadora al explorador de archivos de Codespaces (carpeta principal).
2. Abre una terminal nueva y ejecuta `unzip -o Mejora_Grafico_TS_IF97.zip`.
3. Comprueba las pruebas: `python -m unittest test_modelo.py`.
4. Si el servidor ya estaba ejecutándose, vuelve a la terminal del servidor, presiona `Ctrl+C` y arráncalo de nuevo:
   `python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload`
5. Actualiza tu pestaña de la PWA con `Ctrl+Shift+R`.
6. Verifica que el título sea “Diagrama T–s del ciclo Rankine con campana de saturación”.

**Nota técnica:** la campana y los puntos son propiedades de IF97. Para dibujar la turbina y la bomba se adopta eficiencia isentrópica acumulada constante a presiones intermedias. Las trayectorias son modelos de aproximación y no mediciones experimentales.
