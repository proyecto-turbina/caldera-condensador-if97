"""Ejecutar con: python -m unittest test_modelo.py (necesita instalar iapws)."""
import unittest
from main import Datos, modelo, sensibilidad, curvas_ts


class TestModelo(unittest.TestCase):
    def setUp(self):
        self.datos = Datos()

    def test_balance_primera_ley(self):
        r = modelo(self.datos)["resultados"]
        self.assertAlmostEqual(
            r["calor_caldera_mw"] - r["calor_condensador_mw"],
            self.datos.potencia_mw,
            places=7,
        )
        self.assertLess(abs(r["residuo_balance_kw"]), 1e-6)
        self.assertGreater(r["flujo_vapor_kg_s"], 0)
        self.assertGreater(r["flujo_agua_kg_s"], 0)

    def test_eficiencia_turbina_requiere_menos_vapor(self):
        bajo = self.datos.model_copy(update={"eficiencia_turbina_pct": 75})
        alto = self.datos.model_copy(update={"eficiencia_turbina_pct": 90})
        self.assertGreater(
            modelo(bajo)["resultados"]["flujo_vapor_kg_s"],
            modelo(alto)["resultados"]["flujo_vapor_kg_s"],
        )

    def test_sensibilidad_dos_parametros(self):
        r = sensibilidad(self.datos)
        self.assertGreaterEqual(len(r["eta_t_vs_flujo_vapor"]), 3)
        self.assertGreaterEqual(len(r["pcond_vs_flujo_agua"]), 3)

    def test_curvas_ts_incluyen_domo_y_cierran_ciclo(self):
        m = modelo(self.datos)
        curvas = curvas_ts(self.datos, m["estados"])
        for serie in ["saturacion_liquido", "saturacion_vapor", "bomba",
                      "caldera", "turbina", "condensador"]:
            self.assertGreater(len(curvas[serie]), 20)
        for serie, estado_ini, estado_fin in [
            ("bomba", "1", "2"), ("caldera", "2", "3"),
            ("turbina", "3", "4"), ("condensador", "4", "1")
        ]:
            self.assertAlmostEqual(curvas[serie][0]["x"],
                                   m["estados"][estado_ini]["entropia_kj_kgk"], places=4)
            self.assertAlmostEqual(curvas[serie][-1]["x"],
                                   m["estados"][estado_fin]["entropia_kj_kgk"], places=4)

    def test_rechaza_temperaturas_agua_invalidas(self):
        with self.assertRaises(ValueError):
            Datos(temperatura_agua_entrada_c=35, temperatura_agua_salida_c=30)


if __name__ == "__main__":
    unittest.main()
