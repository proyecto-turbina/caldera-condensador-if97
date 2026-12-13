"use strict";
// Este módulo solo gestiona la interfaz y el informe. No modifica el modelo Rankine.
(() => {
  const q = s => document.querySelector(s);
  const form = q("#form"), btn = q("#btn-informe"), status = q("#estado-informe");
  const report = q("#informe-impreso"), welcome = q("#bienvenida");
  const numero = (n,d=2) => Number.isFinite(n) ? new Intl.NumberFormat("es-PE",{minimumFractionDigits:d,maximumFractionDigits:d}).format(n) : "—";
  let ultimo = null;
  function invalidar(msg = "Los parámetros cambiaron. Vuelve a calcular.") {
    ultimo = null; btn.disabled = true; status.textContent = msg;
  }
  function coincide(entradas) {
    const actual = new FormData(form);
    return form.checkValidity() && Object.entries(entradas).every(([k,v]) => actual.has(k) && Number(actual.get(k)) === v);
  }
  function guardar(datos, entradas) {
    if (!coincide(entradas)) { invalidar(); return; }
    ultimo = {datos, entradas: {...entradas}, fecha:new Date()};
    btn.disabled = false; status.textContent = "Informe listo con los últimos resultados calculados.";
  }
  window.rankineInforme = {invalidar, guardar};
  form.addEventListener("input", () => invalidar());
  function nodo(tag, text, parent, clase) {
    const e = document.createElement(tag); if (text !== null) e.textContent = text;
    if (clase) e.className = clase; if (parent) parent.append(e); return e;
  }
  function tabla(parent, columnas, filas) {
    const t=nodo("table",null,parent), head=nodo("thead",null,t), hr=nodo("tr",null,head);
    columnas.forEach(v=>nodo("th",v,hr)); const body=nodo("tbody",null,t);
    filas.forEach(f=>{const tr=nodo("tr",null,body);f.forEach(v=>nodo("td",v,tr));});
  }
  function grafico(parent, id) {
    const svg=q(id+" svg"); const div=nodo("div",null,parent,"report-graph");
    if(svg) div.append(svg.cloneNode(true)); else nodo("p","Gráfico no disponible.",div);
  }
  function construir({datos, entradas:e, fecha}) {
    report.replaceChildren();
    nodo("p","Caldera y condensador | UNMSM · FCF",report,"report-running-header");
    const h=nodo("header",null,report,"report-header");
    nodo("p","UNMSM · FACULTAD DE CIENCIAS FÍSICAS",h,"report-kicker");
    nodo("p","Escuela Profesional de Ingeniería Mecánica de Fluidos · Turbina de Gas y Vapor",h);
    nodo("h1","Informe de simulación Rankine",h);
    nodo("p","Dimensionamiento térmico de caldera y condensador · IAPWS-IF97",h);
    nodo("p","Cálculo: "+fecha.toLocaleString("es-PE"),h,"report-small");
    nodo("h2","1. Parámetros de entrada",report);
    const campos=[["Potencia neta","potencia_mw","MW"],["Presión de caldera","presion_caldera_mpa","MPa"],["Temperatura de vapor","temperatura_vapor_c","°C"],["Presión de condensador","presion_condensador_kpa","kPa"],["Eficiencia de turbina","eficiencia_turbina_pct","%"],["Eficiencia de bomba","eficiencia_bomba_pct","%"],["Agua de entrada","temperatura_agua_entrada_c","°C"],["Agua de salida","temperatura_agua_salida_c","°C"]];
    const entrada = campos.map(([n,k,u])=>[n,String(e[k])+" "+u]);
    tabla(report,["Parámetro","Valor","Parámetro","Valor"],entrada.slice(0,4).map((f,i)=>[...f,...entrada[i+4]]));
    nodo("h2","2. Resultados termodinámicos",report);
    const r=datos.resultados;
    const resultados=[["Flujo de vapor",numero(r.flujo_vapor_kg_s)+" kg/s"],["Calor en caldera",numero(r.calor_caldera_mw)+" MW"],["Calor rechazado",numero(r.calor_condensador_mw)+" MW"],["Flujo de agua",numero(r.flujo_agua_kg_s)+" kg/s"],["Rendimiento térmico",numero(r.rendimiento_termico_pct)+" %"],["Trabajo neto específico",numero(r.trabajo_neto_kj_kg)+" kJ/kg"],["Título de salida",r.titulo_salida_turbina===null?"No bifásico":numero(r.titulo_salida_turbina,4)],["Residuo energético",numero(r.residuo_balance_kw,7)+" kW"]];
    tabla(report,["Magnitud","Resultado","Magnitud","Resultado"],resultados.slice(0,4).map((f,i)=>[...f,...resultados[i+4]]));
    nodo("h2","3. Estados termodinámicos",report);
    tabla(report,["Estado","P (MPa)","T (°C)","h (kJ/kg)","s (kJ/kg·K)","x"],["1","2","3","4"].map(id=>{const a=datos.estados[id];return [id,numero(a.presion_mpa,4),numero(a.temperatura_c),numero(a.entalpia_kj_kg),numero(a.entropia_kj_kgk,4),numero(a.titulo,4)];}));
    
// Segunda página: balance energético y diagrama T-s
const p2 = nodo("section", null, report, "report-page2");

nodo("p", "Caldera y condensador | UNMSM · FCF",
     p2, "report-running-header");

// 4. Balance energético del ciclo Rankine
const balance = nodo("section", null, p2, "report-balance");

nodo("h2", "4. Balance energético", balance);

const qEntrada = r.calor_caldera_mw;
const qSalida = r.calor_condensador_mw;
const potencia = e.potencia_mw;

const porcentajeUtil = 100 * potencia / qEntrada;
const porcentajeRechazado = 100 * qSalida / qEntrada;

// Calor suministrado
const entradaBalance = nodo(
  "div", null, balance, "balance-entrada"
);

nodo("p", "Calor suministrado en la caldera", entradaBalance);

nodo(
  "strong",
  numero(qEntrada) + " MW",
  entradaBalance
);

// Distribución de la energía
const salidas = nodo(
  "div", null, balance, "balance-salidas"
);

const util = nodo("div", null, salidas, "balance-util");

nodo("p", "Potencia neta útil", util);
nodo("strong", numero(potencia) + " MW", util);
nodo("p", numero(porcentajeUtil) + " %", util);

const rechazo = nodo(
  "div", null, salidas, "balance-rechazo"
);

nodo("p", "Calor rechazado", rechazo);
nodo("strong", numero(qSalida) + " MW", rechazo);
nodo("p", numero(porcentajeRechazado) + " %", rechazo);

// Gráfico de barras proporcional
const barra = nodo(
  "div", null, balance, "balance-barra"
);

const barraUtil = nodo(
  "div", null, barra, "barra-util"
);

barraUtil.style.flexGrow = porcentajeUtil;

const barraRechazo = nodo(
  "div", null, barra, "barra-rechazo"
);

barraRechazo.style.flexGrow = porcentajeRechazado;

// Verificación de la primera ley
nodo(
  "p",
  "Q caldera − Q condensador − W neto = R",
  balance,
  "balance-ecuacion"
);

nodo(
  "p",
  numero(qEntrada) + " − " +
  numero(qSalida) + " − " +
  numero(potencia) + " ≈ 0 MW",
  balance,
  "balance-ecuacion"
);

nodo(
  "p",
  "Residuo energético: " +
  numero(r.residuo_balance_kw, 7) + " kW",
  balance,
  "balance-residuo"
);

nodo(
  "p",
  "Verificación de la conservación de la energía mediante la primera ley de la termodinámica.",
  balance,
  "report-small"
);

    // Segunda página del informe
    
    // Diagrama T-s
    const bloqueTS=nodo("section",null,p2,"report-ts");

    nodo("h2","5. Diagrama T–s",bloqueTS);
    grafico(bloqueTS,"#grafico-ts");

    nodo("p",
     "Trayectorias de bomba y turbina aproximadas; no son mediciones experimentales.",
     bloqueTS,"report-small");

   
// Tercera página: análisis de sensibilidad
const p3 = nodo("section", null, report, "report-page3");

nodo("p", "Caldera y condensador | UNMSM · FCF",
     p3, "report-running-header");

nodo("h2", "6. Análisis de sensibilidad", p3);

// Primera gráfica
const bloqueEta = nodo(
  "section", null, p3, "report-sensitivity"
);

nodo("p",
     "Flujo de vapor frente a eficiencia de turbina",
     bloqueEta);

grafico(bloqueEta, "#grafico-eta");

// Segunda gráfica
const bloquePresion = nodo(
  "section", null, p3, "report-sensitivity"
);

nodo("p",
     "Flujo de agua frente a presión del condensador",
     bloquePresion);

grafico(bloquePresion, "#grafico-presion");


    
// 7. Alcance del modelo
const alcance = nodo("section", null, p3, "report-alcance");

nodo("h2", "7. Alcance del modelo", alcance);

nodo("p",
     "Ciclo Rankine simple en régimen estacionario. Bomba y turbina adiabáticas, caldera y condensador a presión constante; sin pérdidas eléctricas. Los resultados son de dimensionamiento térmico preliminar, no geométrico.",
     alcance);

nodo("p",
     "Aplicación académica · https://caldera-condensador-if97.onrender.com/",
     alcance, "report-small");
}

  function limpiarImpresion(){document.body.classList.remove("imprimiendo-rankine");report.hidden=true;}
  window.addEventListener("afterprint",limpiarImpresion);
  btn.addEventListener("click",()=>{
    if(!ultimo || !coincide(ultimo.entradas)){invalidar();return;}
    construir(ultimo);report.hidden=false;document.body.classList.add("imprimiendo-rankine");
    window.print();
  });
  // Bienvenida una vez por sesión. No se demora ni se bloquea la llamada a la API.
  const clave="rankine-bienvenida-v5";
  function marcar(){try{sessionStorage.setItem(clave,"1");}catch(_){}}
  q("#btn-iniciar").addEventListener("click",()=>welcome.close());
  welcome.addEventListener("close",marcar);
  let vista=false; try{vista=sessionStorage.getItem(clave)==="1";}catch(_){}
  if(!vista && typeof welcome.showModal==="function") welcome.showModal();
})();
