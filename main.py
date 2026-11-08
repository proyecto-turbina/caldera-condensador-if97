"""Tema 2 - dimensionamiento de caldera y condensador.

PWA con API FastAPI; propiedades termodinámicas reales con IAPWS-IF97.
Unidades internas: MPa, K, kJ/kg, kJ/(kg.K), kg/s, kW.
"""
from pathlib import Path
from math import isfinite

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, model_validator
from iapws import IAPWS97

BASE = Path(__file__).resolve().parent
STATIC = BASE / "static"
CP_AGUA = 4.18  # kJ/(kg K). Aproximación inicial a revisar con el profesor.

app = FastAPI(title="Caldera y Condensador - UNMSM", version="1.0.0")
app.mount("/static", StaticFiles(directory=STATIC), name="static")


class Datos(BaseModel):
    potencia_mw: float = Field(100, gt=0, le=5000)
    presion_caldera_mpa: float = Field(10, gt=0, le=20)
    temperatura_vapor_c: float = Field(480, ge=100, le=600)
    presion_condensador_kpa: float = Field(10, ge=2, le=100)
    eficiencia_turbina_pct: float = Field(85, gt=0, le=100)
    eficiencia_bomba_pct: float = Field(80, gt=0, le=100)
    temperatura_agua_entrada_c: float = Field(20, ge=0, le=80)
    temperatura_agua_salida_c: float = Field(30, ge=0, le=90)

    @model_validator(mode="after")
    def revisar_rangos(self):
        if self.presion_caldera_mpa <= self.presion_condensador_kpa / 1000:
            raise ValueError("La presión de la caldera debe superar la del condensador.")
        if self.temperatura_agua_salida_c <= self.temperatura_agua_entrada_c:
            raise ValueError("El agua de enfriamiento debe salir a mayor temperatura.")
        return self


def estado(e, p_mpa: float, *, titulo=None):
    return {
        "presion_mpa": p_mpa,
        "temperatura_c": e.T - 273.15,
        "entalpia_kj_kg": e.h,
        "entropia_kj_kgk": e.s,
        "titulo": titulo,
    }


def modelo(datos: Datos) -> dict:
    p_b = datos.presion_caldera_mpa
    p_c = datos.presion_condensador_kpa / 1000  # kPa -> MPa
    t3 = datos.temperatura_vapor_c + 273.15  # °C -> K
    eta_t = datos.eficiencia_turbina_pct / 100
    eta_p = datos.eficiencia_bomba_pct / 100
    delta_t_agua = datos.temperatura_agua_salida_c - datos.temperatura_agua_entrada_c

    # Se limita la versión inicial al ciclo subcrítico y vapor sobrecalentado.
    t_sat_caldera = IAPWS97(P=p_b, x=1).T
    if t3 <= t_sat_caldera + 0.1:
        raise ValueError(
            f"El vapor de entrada debe estar sobrecalentado: T3 > "
            f"{t_sat_caldera - 273.15:.2f} °C para esta presión."
        )

    # Transferencia de calor físicamente posible al agua de enfriamiento.
    t_sat_cond = IAPWS97(P=p_c, x=0).T
    if datos.temperatura_agua_salida_c >= t_sat_cond - 273.15:
        raise ValueError(
            "La temperatura de salida del agua debe ser menor que la "
            f"de condensación ({t_sat_cond - 273.15:.2f} °C)."
        )

    # 1: salida del condensador / entrada de la bomba (líquido saturado).
    e1 = IAPWS97(P=p_c, x=0)

    # 2s: compresión isentrópica de referencia de la bomba.
    e2s = IAPWS97(P=p_b, s=e1.s)
    h2 = e1.h + (e2s.h - e1.h) / eta_p
    e2 = IAPWS97(P=p_b, h=h2)

    # 3: salida de la caldera / entrada de la turbina (sobrecalentado).
    e3 = IAPWS97(P=p_b, T=t3)

    # 4s: expansión isentrópica de referencia de la turbina.
    e4s = IAPWS97(P=p_c, s=e3.s)
    h4 = e3.h - eta_t * (e3.h - e4s.h)
    e4 = IAPWS97(P=p_c, h=h4)

    # Fracción másica de vapor en salida, solo si hay mezcla bifásica.
    e_g = IAPWS97(P=p_c, x=1)
    titulo4 = ((e4.h - e1.h) / (e_g.h - e1.h)
               if e1.h <= e4.h <= e_g.h else None)

    w_turb = e3.h - e4.h
    w_bomba = e2.h - e1.h
    w_neto = w_turb - w_bomba  # kJ/kg
    q_caldera = e3.h - e2.h
    q_condensador = e4.h - e1.h

    if min(w_turb, w_bomba, w_neto, q_caldera, q_condensador) <= 0:
        raise ValueError("Los datos no producen un ciclo Rankine físicamente válido.")

    # 1 MW = 1000 kW; 1 kW = 1 kJ/s.
    potencia_kw = datos.potencia_mw * 1000
    flujo_vapor = potencia_kw / w_neto  # kg/s
    potencia_caldera_kw = flujo_vapor * q_caldera
    potencia_condensador_kw = flujo_vapor * q_condensador
    flujo_agua = potencia_condensador_kw / (CP_AGUA * delta_t_agua)

    # Comprobación exacta de primera ley (por kg y por tiempo).
    residuo_kw = (potencia_caldera_kw - potencia_condensador_kw
                  - potencia_kw)
    resultados = {
        "flujo_vapor_kg_s": flujo_vapor,
        "calor_caldera_mw": potencia_caldera_kw / 1000,
        "calor_condensador_mw": potencia_condensador_kw / 1000,
        "flujo_agua_kg_s": flujo_agua,
        "flujo_agua_m3_h_aprox": flujo_agua * 3.6,  # densidad ~1000 kg/m3
        "trabajo_turbina_kj_kg": w_turb,
        "trabajo_bomba_kj_kg": w_bomba,
        "trabajo_neto_kj_kg": w_neto,
        "calor_especifico_caldera_kj_kg": q_caldera,
        "calor_especifico_condensador_kj_kg": q_condensador,
        "rendimiento_termico_pct": 100 * w_neto / q_caldera,
        "titulo_salida_turbina": titulo4,
        "temperatura_saturacion_condensador_c": t_sat_cond - 273.15,
        "residuo_balance_kw": residuo_kw,
    }
    if not all(isfinite(float(v)) for v in resultados.values() if v is not None):
        raise ValueError("El cálculo devolvió valores no finitos.")

    return {
        "resultados": resultados,
        "estados": {
            "1": estado(e1, p_c, titulo=0.0),
            "2": estado(e2, p_b),
            "3": estado(e3, p_b),
            "4": estado(e4, p_c, titulo=titulo4),
        },
        "supuestos": [
            "Ciclo Rankine simple y estacionario; 1 kg/s de agua = 1 kg/s de vapor.",
            "Sin pérdidas de presión en caldera, condensador y tuberías.",
            "Agua saturada a la salida del condensador y vapor sobrecalentado a la salida de caldera.",
            "Eficiencias isentrópicas constantes para bomba y turbina.",
            "Potencia neta del ciclo, sin pérdidas eléctricas del generador.",
            "Calor específico del agua de enfriamiento aproximado y constante: 4.18 kJ/(kg.K).",
        ],
    }



def punto_ts(e) -> dict:
    """Coordenadas termodinámicas para el gráfico T-s: s [kJ/(kg K)] y T [°C]."""
    return {"x": float(e.s), "y": float(e.T - 273.15)}


def curvas_ts(datos: Datos, estados: dict) -> dict:
    """Construye las curvas T-s con IF97 para el ciclo Rankine simple.

    Supuestos de trazado: caldera y condensador isobáricos. En bomba y
    turbina se usa la MISMA eficiencia isentrópica global hasta cada
    presión intermedia para estimar la trayectoria (hipótesis adicional).
    No son datos experimentales de equipos.
    """
    p_b = datos.presion_caldera_mpa
    p_c = datos.presion_condensador_kpa / 1000
    eta_p = datos.eficiencia_bomba_pct / 100
    eta_t = datos.eficiencia_turbina_pct / 100

    e1 = IAPWS97(P=p_c, x=0)
    e2 = IAPWS97(P=p_b, h=estados["2"]["entalpia_kj_kg"])
    e3 = IAPWS97(P=p_b, T=datos.temperatura_vapor_c + 273.15)
    e4 = IAPWS97(P=p_c, h=estados["4"]["entalpia_kj_kg"])
    ts_b = IAPWS97(P=p_b, x=0).T
    ts_c = e1.T

    # Domo a partir de estados de líquido saturado (x=0) y vapor saturado
    # (x=1); termina antes del punto crítico para estabilidad numérica.
    liquido, vapor = [], []
    for i in range(86):
        t = 273.16 + (646.6 - 273.16) * i / 85
        try:
            liquido.append(punto_ts(IAPWS97(T=t, x=0)))
            vapor.append(punto_ts(IAPWS97(T=t, x=1)))
        except (ValueError, NotImplementedError, OverflowError):
            continue

    # Proceso 1 -> 2: bomba real, presión creciente.
    bomba = [punto_ts(e1)]
    for i in range(1, 30):
        p = p_c * (p_b / p_c) ** (i / 30)
        h_is = IAPWS97(P=p, s=e1.s).h
        h_real = e1.h + (h_is - e1.h) / eta_p
        bomba.append(punto_ts(IAPWS97(P=p, h=h_real)))
    bomba.append(punto_ts(e2))

    # Proceso 2 -> 3: calentamiento del líquido, vaporización y
    # sobrecalentamiento a presión constante de caldera.
    caldera = [punto_ts(e2)]
    for i in range(1, 25):
        t = e2.T + (ts_b - 0.2 - e2.T) * i / 24
        caldera.append(punto_ts(IAPWS97(P=p_b, T=t)))
    caldera.append(punto_ts(IAPWS97(P=p_b, x=0)))
    for i in range(1, 31):
        caldera.append(punto_ts(IAPWS97(P=p_b, x=i / 30)))
    for i in range(1, 26):
        t = ts_b + (e3.T - ts_b) * i / 25
        caldera.append(punto_ts(IAPWS97(P=p_b, T=t)))
    caldera.append(punto_ts(e3))

    # Proceso 3 -> 4: expansión real; eficiencia acumulada constante
    # desde el estado 3 hasta cada presión de muestreo.
    turbina = [punto_ts(e3)]
    for i in range(1, 41):
        p = p_b * (p_c / p_b) ** (i / 40)
        h_is = IAPWS97(P=p, s=e3.s).h
        h_real = e3.h - eta_t * (e3.h - h_is)
        turbina.append(punto_ts(IAPWS97(P=p, h=h_real)))
    turbina[-1] = punto_ts(e4)

    # Proceso 4 -> 1: rechazo isobárico de calor. Si sale vapor
    # sobrecalentado, se desrecalienta antes de condensarse.
    condensador = [punto_ts(e4)]
    eg = IAPWS97(P=p_c, x=1)
    if e4.h > eg.h:
        for i in range(1, 17):
            t = e4.T + (ts_c + 0.2 - e4.T) * i / 16
            condensador.append(punto_ts(IAPWS97(P=p_c, T=t)))
        condensador.append(punto_ts(eg))
        x_ini = 1.0
    else:
        x_ini = max(0.0, min(1.0, (e4.h - e1.h) / (eg.h - e1.h)))
    for i in range(1, 35):
        x = x_ini * (1 - i / 34)
        condensador.append(punto_ts(IAPWS97(P=p_c, x=x)))
    condensador[-1] = punto_ts(e1)

    return {
        "saturacion_liquido": liquido,
        "saturacion_vapor": vapor,
        "bomba": bomba,
        "caldera": caldera,
        "turbina": turbina,
        "condensador": condensador,
        "trayectorias_aproximadas": True,
    }


def sensibilidad(datos: Datos) -> dict:
    """Dos barridos separados; se conserva el resto de las entradas."""
    etas, pcs = [], []
    for offset in [-10, -5, 0, 5, 10]:  # puntos porcentuales
        eta = datos.eficiencia_turbina_pct + offset
        if not 0 < eta <= 100:
            continue
        variante = datos.model_copy(update={"eficiencia_turbina_pct": eta})
        try:
            r = modelo(variante)["resultados"]
            etas.append({"x": eta, "y": r["flujo_vapor_kg_s"]})
        except (ValueError, NotImplementedError):
            continue

    for factor in [0.8, 0.9, 1.0, 1.1, 1.2]:
        p = datos.presion_condensador_kpa * factor
        if not 2 <= p <= 100:
            continue
        variante = datos.model_copy(update={"presion_condensador_kpa": p})
        try:
            r = modelo(variante)["resultados"]
            pcs.append({"x": p, "y": r["flujo_agua_kg_s"]})
        except (ValueError, NotImplementedError):
            continue
    return {"eta_t_vs_flujo_vapor": etas, "pcond_vs_flujo_agua": pcs}


@app.get("/")
def inicio():
    return FileResponse(STATIC / "index.html")


@app.get("/manifest.webmanifest")
def manifiesto():
    return FileResponse(STATIC / "manifest.webmanifest", media_type="application/manifest+json")


@app.get("/sw.js")
def service_worker():
    return FileResponse(STATIC / "sw.js", media_type="application/javascript")


@app.post("/api/calcular")
def calcular(datos: Datos):
    try:
        calculo = modelo(datos)
        calculo["sensibilidad"] = sensibilidad(datos)
        calculo["curvas_ts"] = curvas_ts(datos, calculo["estados"])
        return calculo
    except (ValueError, NotImplementedError, ZeroDivisionError, OverflowError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
