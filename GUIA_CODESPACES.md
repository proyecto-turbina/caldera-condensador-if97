# Guía rápida — GitHub Codespaces (sin instalar Python ni VS Code)

1. Descarga este ZIP.
2. Crea un repositorio GitHub personal llamado `caldera-condensador-if97`; marca **Add a README file** para iniciar la rama `main`.
3. En repositorio, `Add file` > `Upload files` > selecciona este ZIP > `Commit changes`.
4. `Code` > `Codespaces` > `Create codespace on main`.
5. En la terminal de Codespaces ejecuta las instrucciones en orden (puedes copiar cada línea):

```bash
unzip -o PWA_Tema2_Listo_para_Codespaces.zip
python -m pip install -r requirements.txt
python -m unittest test_modelo.py
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

6. Abre la pestaña `Ports` > puerto 8000 > `Open in Browser`.
7. Con el servidor en ejecución, prueba cambiar la potencia y pulsar **Calcular dimensionamiento**.
8. Guarda los archivos descomprimidos en GitHub (en otra terminal, para no parar el servidor):

```bash
git add main.py requirements.txt .python-version .gitignore MODELO_AVANCE_1.md test_modelo.py README.md GUIA_CODESPACES.md static
git commit -m "Agregar PWA de caldera y condensador con IAPWS-IF97"
git push
```

9. Para conseguir enlace de entrega independiente del Codespace, conecta el repositorio a Render como **Web Service**, con `pip install -r requirements.txt` como Build Command y `uvicorn main:app --host 0.0.0.0 --port $PORT` como Start Command.

IMPORTANTE: si GitHub Codespaces se detiene por inactividad, la URL de prueba dejará de ejecutar los cálculos. Render también tiene límites de su plan gratuito. Para instalar como PWA requiere HTTPS (como la URL de Render); necesita Internet para llamar a Python e IAPWS-IF97.
