"use strict";
const $ = sel => document.querySelector(sel);
const form = $("#form");
const fmt = (n, d = 2) => Number.isFinite(n)
  ? new Intl.NumberFormat("es-PE", {maximumFractionDigits:d, minimumFractionDigits:d}).format(n)
  : "—";
const NS = "http://www.w3.org/2000/svg";

function svgElement(tag, attrs = {}, text = null) {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  if (text !== null) el.textContent = text;
  return el;
}

function dibujarSerie(contenedor, puntos, tituloX, tituloY, cierre = false, etiquetas = false) {
  const nodo = $(contenedor); nodo.replaceChildren();
  if (!puntos || puntos.length < 2) {
    nodo.textContent = "Datos insuficientes para el gráfico."; return;
  }
  // Margen izquierdo ampliado: evita que las cifras del eje Y se superpongan con su título.
  const W=540,H=300, l=96,r=25,t=18,b=54;
  const xs=puntos.map(p=>p.x),ys=puntos.map(p=>p.y);
  let xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
  const dx=Math.max((xmax-xmin)*.08,.0001), dy=Math.max((ymax-ymin)*.12,.0001);
  xmin-=dx;xmax+=dx;ymin-=dy;ymax+=dy;
  const X=x=>l+(x-xmin)/(xmax-xmin)*(W-l-r);
  const Y=y=>H-b-(y-ymin)/(ymax-ymin)*(H-t-b);
  const svg=svgElement("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`${tituloY} en función de ${tituloX}`});
  for(let i=0;i<=4;i++){
    const xx=l+i*(W-l-r)/4, yy=t+i*(H-t-b)/4;
    svg.append(svgElement("line",{x1:xx,x2:xx,y1:t,y2:H-b,stroke:"#edf1f6"}));
    svg.append(svgElement("line",{x1:l,x2:W-r,y1:yy,y2:yy,stroke:"#edf1f6"}));
    svg.append(svgElement("text",{x:xx,y:H-b+17,"text-anchor":"middle",fill:"#586b7c","font-size":11},fmt(xmin+(xmax-xmin)*i/4,2)));
    svg.append(svgElement("text",{x:l-9,y:yy+4,"text-anchor":"end",fill:"#586b7c","font-size":11},fmt(ymax-(ymax-ymin)*i/4,1)));
  }
  svg.append(svgElement("line",{x1:l,x2:W-r,y1:H-b,y2:H-b,stroke:"#8396a6"}));
  svg.append(svgElement("line",{x1:l,x2:l,y1:t,y2:H-b,stroke:"#8396a6"}));
  const linea=puntos.map((p,i)=>`${i?'L':'M'}${X(p.x).toFixed(2)} ${Y(p.y).toFixed(2)}`).join(" ");
  const path=cierre ? `${linea} Z` : linea;
  svg.append(svgElement("path",{d:path,stroke:"#137a91","stroke-width":2.6,fill:"none","stroke-linejoin":"round"}));
  for(const p of puntos){
    const c=svgElement("circle",{cx:X(p.x),cy:Y(p.y),r:4.5,fill:"#137a91",stroke:"white","stroke-width":1.5});
    c.append(svgElement("title",{},`${p.nombre||''} ${tituloX}: ${fmt(p.x,3)}; ${tituloY}: ${fmt(p.y,3)}`));
    svg.append(c);
    if(etiquetas) svg.append(svgElement("text",{x:X(p.x)+9,y:Y(p.y)-8,fill:"#1c2b3c","font-size":12,"font-weight":700},p.nombre||""));
  }
  svg.append(svgElement("text",{x:W/2,y:H-6,"text-anchor":"middle",fill:"#405a70","font-size":12},tituloX));
  svg.append(svgElement("text",{x:17,y:H/2,transform:`rotate(-90 17 ${H/2})`,"text-anchor":"middle",fill:"#405a70","font-size":12},tituloY));
  nodo.append(svg);
}


function dibujarTS(curvas, estados) {
  const nodo = $("#grafico-ts");
  nodo.replaceChildren();
  if (!curvas || !curvas.saturacion_liquido || !curvas.saturacion_vapor) {
    nodo.textContent = "No se recibieron las curvas termodinámicas.";
    return;
  }
  const W = 860, H = 460, l = 76, r = 29, t = 62, b = 58;
  const todos = [
    ...curvas.saturacion_liquido, ...curvas.saturacion_vapor,
    ...curvas.bomba, ...curvas.caldera, ...curvas.turbina, ...curvas.condensador
  ];
  const xmax = Math.ceil(Math.max(...todos.map(p => p.x)) * 1.07 * 2) / 2;
  const ymax = Math.ceil(Math.max(...todos.map(p => p.y)) * 1.08 / 50) * 50;
  const xmin = 0, ymin = 0;
  const X = x => l + (x - xmin) / (xmax - xmin) * (W-l-r);
  const Y = y => H-b - (y - ymin) / (ymax-ymin) * (H-t-b);
  const svg = svgElement("svg", {
    viewBox: `0 0 ${W} ${H}`, role: "img",
    "aria-label": "Diagrama temperatura-entropía del ciclo Rankine con campana de saturación IAPWS-IF97"
  });
  const linea = puntos => puntos.map((p, i) =>
    `${i ? 'L' : 'M'}${X(p.x).toFixed(2)} ${Y(p.y).toFixed(2)}`
  ).join(" ");

  // Rejilla y ejes.
  for (let i = 0; i <= 6; i++) {
    const xx = l + i * (W-l-r) / 6;
    svg.append(svgElement("line", {x1:xx,x2:xx,y1:t,y2:H-b,stroke:"#eaf0f6"}));
    svg.append(svgElement("text", {x:xx,y:H-b+20,"text-anchor":"middle",fill:"#526579","font-size":12},fmt(xmin+(xmax-xmin)*i/6,1)));
  }
  for (let i = 0; i <= 5; i++) {
    const yy = t + i * (H-t-b) / 5;
    svg.append(svgElement("line", {x1:l,x2:W-r,y1:yy,y2:yy,stroke:"#eaf0f6"}));
    svg.append(svgElement("text", {x:l-11,y:yy+4,"text-anchor":"end",fill:"#526579","font-size":12},fmt(ymax-(ymax-ymin)*i/5,0)));
  }
  svg.append(svgElement("line",{x1:l,x2:W-r,y1:H-b,y2:H-b,stroke:"#7c8fa1","stroke-width":1.2}));
  svg.append(svgElement("line",{x1:l,x2:l,y1:t,y2:H-b,stroke:"#7c8fa1","stroke-width":1.2}));

  // Interior del domo (región bifásica) y curvas de saturación.
  const liquido = curvas.saturacion_liquido;
  const vapor = curvas.saturacion_vapor;
  const contorno = [...liquido, ...[...vapor].reverse()];
  svg.append(svgElement("path", {d:linea(contorno)+" Z",fill:"#dfeff8", "fill-opacity":0.72,stroke:"none"}));
  for (const serie of [liquido,vapor]) {
    svg.append(svgElement("path", {d:linea(serie),fill:"none",stroke:"#6e8da2","stroke-width":2.2}));
  }

  // Procesos del ciclo calculados con IF97.
  const procesos = [
    ["bomba", "Bomba 1→2", "#68788c"],
    ["caldera", "Caldera 2→3", "#d66a2b"],
    ["turbina", "Turbina 3→4", "#1767a0"],
    ["condensador", "Condensador 4→1", "#0f937c"]
  ];
  for (const [clave, nombre, color] of procesos) {
    const puntos = curvas[clave] || [];
    if (puntos.length < 2) continue;
    const trazo = svgElement("path", {
      d:linea(puntos),fill:"none",stroke:color,"stroke-width":3.4,
      "stroke-linecap":"round","stroke-linejoin":"round"
    });
    trazo.append(svgElement("title",{},nombre));
    svg.append(trazo);
  }

  // Identificación y etiquetas de los cuatro estados.
  const desplazamientos = {"1":[-20,23],"2":[13,-13],"3":[10,-14],"4":[12,20]};
  for (const id of ["1","2","3","4"]) {
    const e = estados[id], x = X(e.entropia_kj_kgk), y = Y(e.temperatura_c);
    const circ = svgElement("circle",{cx:x,cy:y,r:5.5,fill:"#143f60",stroke:"white","stroke-width":2});
    circ.append(svgElement("title",{},`Estado ${id}: T=${fmt(e.temperatura_c,2)} °C; s=${fmt(e.entropia_kj_kgk,4)} kJ/(kg·K)`));
    svg.append(circ);
    const [dx,dy] = desplazamientos[id];
    svg.append(svgElement("text",{x:x+dx,y:y+dy,"font-size":15,"font-weight":750,fill:"#132f46"},id));
  }

  // Leyenda legible: campana + procesos.
  const leyendas = [["Saturación", "#6e8da2"], ...procesos.map(p=>[p[1],p[2]])];
  const posiciones = [84,230,366,520,676];
  leyendas.forEach(([nombre,color],i)=>{
    const px = posiciones[i];
    svg.append(svgElement("line",{x1:px,y1:31,x2:px+20,y2:31,stroke:color,"stroke-width":3.3}));
    svg.append(svgElement("text",{x:px+25,y:35,"font-size":12,fill:"#41566b"},nombre));
  });
  svg.append(svgElement("text",{x:W/2,y:H-10,"text-anchor":"middle","font-size":13,fill:"#405a70"},"Entropía específica s (kJ/kg·K)"));
  svg.append(svgElement("text",{x:21,y:H/2,transform:`rotate(-90 21 ${H/2})`,"text-anchor":"middle","font-size":13,fill:"#405a70"},"Temperatura T (°C)"));
  nodo.append(svg);
}

function render(datos){
  const r=datos.resultados;
  const m=[
    ["Flujo de vapor",r.flujo_vapor_kg_s,"kg/s"],
    ["Calor en caldera",r.calor_caldera_mw,"MW"],
    ["Calor rechazado",r.calor_condensador_mw,"MW"],
    ["Flujo agua enfriamiento",r.flujo_agua_kg_s,"kg/s"]
  ];
  $("#metricas").replaceChildren(...m.map(([nombre,valor,unidad])=>{
    const c=document.createElement("div");c.className="metric";
    const n=document.createElement("small");n.textContent=nombre;
    const v=document.createElement("strong");v.textContent=fmt(valor);
    const u=document.createElement("span");u.textContent=unidad;
    c.append(n,v,u);return c;
  }));
  const otros=[
    ["Rendimiento térmico",fmt(r.rendimiento_termico_pct)+" %"],
    ["Trabajo neto específico",fmt(r.trabajo_neto_kj_kg)+" kJ/kg"],
    ["Título salida turbina",r.titulo_salida_turbina===null?"No bifásico":fmt(r.titulo_salida_turbina,4)],
    ["Residuo del balance energético",fmt(r.residuo_balance_kw,7)+" kW"]
  ];
  $("#complementarios").replaceChildren(...otros.map(([titulo,valor])=>{
    const fila=document.createElement("div"),i=document.createElement("span"),v=document.createElement("strong");
    i.textContent=titulo;v.textContent=valor;fila.append(i,v);return fila;
  }));
  const tbody=$("#tabla-estados tbody");tbody.replaceChildren();
  const puntos=[];
  for(const numero of ["1","2","3","4"]){
    const e=datos.estados[numero];
    const valores=[numero,fmt(e.presion_mpa,4),fmt(e.temperatura_c),fmt(e.entalpia_kj_kg),fmt(e.entropia_kj_kgk,4),e.titulo===null?"—":fmt(e.titulo,4)];
    const tr=document.createElement("tr");
    for(const val of valores){const td=document.createElement("td");td.textContent=val;tr.append(td)}
    tbody.append(tr);
    puntos.push({x:e.entropia_kj_kgk,y:e.temperatura_c,nombre:numero});
  }
  dibujarTS(datos.curvas_ts,datos.estados);
  dibujarSerie("#grafico-eta",datos.sensibilidad.eta_t_vs_flujo_vapor,"Eficiencia turbina (%)","Flujo vapor (kg/s)");
  dibujarSerie("#grafico-presion",datos.sensibilidad.pcond_vs_flujo_agua,"Presión condensador (kPa)","Flujo de agua (kg/s)");
  $("#estado-resultado").textContent="Cálculo terminado";
}

async function calcular(event){
  if(event) event.preventDefault();
  window.rankineInforme.invalidar("Calculando resultados…");
  const boton=$("#btn-calcular");
  $("#error").hidden=true; boton.disabled=true; boton.textContent="Calculando…";
  const payload={};
  new FormData(form).forEach((v,k)=>{payload[k]=Number(v)});
  try{
    const res=await fetch("/api/calcular",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const datos=await res.json();
    if(!res.ok){
      let mensaje=datos.detail;
      if(Array.isArray(mensaje)) mensaje=mensaje.map(e=>e.msg).join(" · ");
      throw Error(mensaje || "El servidor rechazó los datos.");
    }
    render(datos);
    window.rankineInforme.guardar(datos, payload);
  }catch(err){
    $("#error").textContent="No se pudo calcular: "+err.message+" Comprueba los datos y la conexión a Internet.";
    $("#error").hidden=false;
    $("#estado-resultado").textContent="Error";
    window.rankineInforme.invalidar("Corrige los datos y vuelve a calcular.");
  }finally{boton.disabled=false;boton.textContent="Calcular dimensionamiento"}
}
form.addEventListener("submit",calcular);
if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(console.warn);
calcular();
