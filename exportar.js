// Exportar el tablero como documento (PDF) con el estilo de documentos PRIAT.
// Misma estructura que generar-tablero-pdf.py. Todo se arma en el navegador con los
// datos ya descifrados; nada sale del equipo. Uso: window.exportarTablero(RAW, logoSVG).
(() => {
"use strict";
const E = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MES = ["", "ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESL = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const f = (x) => { if (!x) return "–"; const [y, m, d] = x.slice(0, 10).split("-"); return `${+d}-${MES[+m]}-${y.slice(2)}`; };
const n = (x) => Number(x || 0).toLocaleString("en-US");
const vals = (o) => Object.values(o || {});
const cmp = (...ks) => (a, b) => { for (const k of ks) { const x = k(a), y = k(b); if (x < y) return -1; if (x > y) return 1; } return 0; };

const COLOR = { contabilidad: "#58C490", legal: "#90353F", activos: "#6885ED", inmuebles: "#FFC540", rh: "#8A5DF6", reportes: "#4DA1F7", "": "#A6ACC2" };
const ESTADO = { hecha: ["Hecho", "#58C490", "#fff"], en_curso: ["En curso", "#6885ED", "#fff"], pendiente: ["Por iniciar", "#DCDCDC", "#1A1A1A"], atorada: ["Atorada", "#EC3264", "#fff"] };
const EMP = { "Avanzado": ["#58C490", "#fff"], "En proceso": ["#1CCDDD", "#fff"], "Por arrancar": ["#FFC540", "#1A1A1A"], "Sin movimientos": ["#DCDCDC", "#1A1A1A"] };
const NIVELES = ["Diseñado", "Probado", "Capacitado", "En uso"];
const chip = (t, bg, fg) => `<span class="chip" style="background:${bg};color:${fg}">${E(t)}</span>`;
const est = (s) => ESTADO[s] || ESTADO.pendiente;
const chipE = (s) => chip(...est(s));
const col = (id) => COLOR[id] || COLOR[""];

function documento(d, logo, corte) {
  const fr = Object.entries(d.frentes || {}).sort((a, b) => (a[1].orden ?? 0) - (b[1].orden ?? 0));
  const FN = Object.fromEntries(fr.map(([k, v]) => [k, v.nombre])); FN[""] = "General";
  const fnm = (k) => FN[k || ""] || k;
  const et = vals(d.etapas), ind = vals(d.indicadores), logros = vals(d.logros);
  const funciona = logros.filter((v) => v.funciona).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  const historia = logros.filter((v) => !v.funciona).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  const emps = vals(d.empresas);
  const pagina = (titulo, sub, cuerpo) => `<section class="pag"><div class="ph"><div><div class="kick">Implementación de Odoo · PRIAT</div><h2>${E(titulo)}</h2>${sub ? `<div class="psub">${sub}</div>` : ""}</div><div class="pl">${logo}</div></div>${cuerpo}</section>`;

  // Portada
  const portada = `<section class="portada"><div class="pl big">${logo}</div>
  <div class="ptit"><div class="kick">Tablero de implementación</div><h1>Implementación de Odoo</h1>
  <p class="lead">PRIAT y filiales · ${emps.length} razones sociales</p><p class="corte">Corte al <b>${E(corte)}</b></p></div>
  <div class="indice"><div class="kick">Contenido</div><ol><li>Resumen: dónde estamos</li><li>Plan mes por mes</li><li>Empresas y conciliación bancaria</li><li>Procesos y responsables</li><li>Tareas por frente</li><li>Avance por semana</li></ol></div>
  <div class="pie">Responsables: Juan Carlos Aranda y Guillermo Aarón Álvarez · Versión en línea: tablero de implementación</div></section>`;

  // Resumen
  const FASES = [["Configuración", "mar–sep 2026", "ok"], ["Operación diaria en Odoo", "nov 2026 · estamos aquí", "hoy"], ["Paralelo con Compac", "dic 2026", ""], ["Odoo principal", "ene 2027", ""], ["Estabilización", "feb–mar 2027 · propuesta", "pr"]];
  const fases = FASES.map(([nm, t, c], i) => `<div class="fase ${c}"><div class="fn">${c === "ok" ? "✓" : i + 1}</div><div><div class="m">${E(nm)}</div><div class="t">${E(t)}</div></div></div>`).join("");
  const byFin = (a, b) => (a.fin || "").localeCompare(b.fin || "");
  const encurso = et.filter((v) => v.estado === "en_curso").sort(byFin);
  const sigue = et.filter((v) => v.estado === "pendiente").sort(byFin);
  const liEt = (v, extra = "") => `<li><b>${E(v.nombre)}</b><span>${E(fnm(v.frente))} · ${v.estado === "en_curso" ? "a más tardar el " + f(v.fin) : f(v.inicio) + " al " + f(v.fin)}${v.confirmada ? "" : " · propuesta"}</span>${extra}</li>`;
  const conc = d.indicadores?.conciliacion?.valor ?? 0;
  const colProc = encurso.map((v) => liEt(v, (v.nombre || "").startsWith("Conciliaciones") ? `<div class="bar"><i style="width:${conc}%"></i></div><span class="mono">${conc}% conciliado</span>` : "")).join("");
  const kpis = ind.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).map((k) => `<div class="kpi"><div class="kn">${E(k.nombre)}</div><div class="kv">${n(k.valor)}<small> ${E(k.unidad)}</small></div><div class="ks">${E(k.explica)}</div><div class="kf">${E(k.fuente)}</div></div>`).join("");
  const frentesHtml = fr.map(([fid, F]) => {
    const pcol = { "Prioridad alta": "#EC3264", "Prioridad media": "#FFC540", "Funcionando": "#58C490" }[F.prioridad] || "#A6ACC2";
    return `<div class="fr" style="--c:${col(fid)}"><div class="frh"><b>${E(F.nombre)}</b><span class="pp"><i style="background:${pcol}"></i>${E(F.prioridad)}</span></div><div class="frl">Listo: <b>${E(F.listo)}</b> · Líder: ${E(F.lider)}</div><p>${E(F.meta)}</p>${F.motivo ? `<p class="mot">${E(F.motivo)}</p>` : ""}</div>`;
  }).join("");
  const resumen = pagina("Resumen: dónde estamos", "", `<div class="fases">${fases}</div><div class="tri">
   <div class="col ok"><h4>✓ Ya funciona en Odoo</h4><ul class="check">${funciona.map((v) => `<li>${E(v.texto)}</li>`).join("")}</ul></div>
   <div class="col"><h4>En proceso</h4><ul class="ets">${colProc}</ul></div>
   <div class="col"><h4>Lo que sigue</h4><ul class="ets">${sigue.map((v) => liEt(v)).join("")}</ul></div></div>`)
  + pagina("Resumen: indicadores y frentes", "", `<div class="kpis">${kpis}</div><h3>Frentes</h3><div class="frs">${frentesHtml}</div>
   <h3>Cómo llegamos aquí</h3><table class="t"><thead><tr><th style="width:90px">Cuándo</th><th>Logro</th><th style="width:30%">Fuente</th></tr></thead><tbody>${historia.map((v) => `<tr><td>${E(v.cuando)}</td><td>${E(v.texto)}</td><td class="g">${E(v.fuente)}</td></tr>`).join("")}</tbody></table>`);

  // Plan
  const MESES = [["2026-11", "Noviembre", "Operación diaria · hoy"], ["2026-12", "Diciembre", "Paralelo con Compac"], ["2027-01", "Enero", "Odoo principal"], ["2027-02", "Febrero", "Estabilización · propuesta"], ["2027-03", "Marzo", "Estabilización · propuesta"]];
  const th = `<th class="fcol">Frente</th><th>Ya funciona</th>` + MESES.map(([, m, s], i) => `<th class="${i === 0 ? "hoy" : ""}">${m}<small>${s}</small></th>`).join("");
  const rows = fr.map(([fid, F]) => {
    const ya = funciona.filter((v) => v.frente === fid).map((v) => `<div class="hito ok">${E(v.texto)}</div>`).join("");
    const cells = MESES.map(([ym]) => "<td>" + et.filter((v) => v.frente === fid && (v.fin || "").slice(0, 7) === ym).sort(byFin)
      .map((v) => `<div class="hito ${v.estado}${v.confirmada ? "" : " prop"}">${E(v.nombre)}<small>${est(v.estado)[0].toLowerCase()} · ${f(v.fin)}${v.confirmada ? "" : " · propuesta"}</small></div>`).join("") + "</td>").join("");
    return `<tr><td class="fcol" style="border-left:4px solid ${col(fid)}"><b>${E(F.nombre)}</b><small>Listo: ${E(F.listo)}</small></td><td>${ya}</td>${cells}</tr>`;
  }).join("");
  const gen = funciona.filter((v) => !v.frente).map((v) => `<span class="gen">${E(v.texto)}</span>`).join("");
  const plan = pagina("Plan mes por mes", "Cada etapa está en el mes en que debe quedar. Lo punteado es propuesta, todavía sin compromiso.",
    `<div class="ley">${chipE("hecha")}${chipE("en_curso")}${chipE("pendiente")}<span class="chip prop">Propuesta</span></div><table class="plan"><thead><tr>${th}</tr></thead><tbody>${rows}</tbody></table>${gen ? `<p class="nota"><b>También funciona en todas las empresas:</b> ${gen}</p>` : ""}`);

  // Empresas
  const es = emps.slice().sort(cmp((v) => -(v.pct ?? -1), (v) => v.nombre || ""));
  const cnt = {}; es.forEach((v) => cnt[v.estado] = (cnt[v.estado] || 0) + 1);
  const sum = (k) => es.reduce((a, v) => a + (v[k] || 0), 0);
  const tm = sum("movimientos"), tc = sum("conciliados"), tp = sum("pendientes"), tcu = sum("cuentas");
  const tiles = `<div class="kpis k5"><div class="kpi"><div class="kn">Empresas</div><div class="kv">${es.length}</div></div><div class="kpi"><div class="kn">Cuentas bancarias</div><div class="kv">${tcu}</div></div><div class="kpi"><div class="kn">Movimientos</div><div class="kv">${n(tm)}</div></div><div class="kpi"><div class="kn">Conciliado</div><div class="kv">${tm ? Math.round(1000 * tc / tm) / 10 : 0}%</div><div class="ks">${n(tc)} movimientos</div></div><div class="kpi"><div class="kn">Por conciliar</div><div class="kv">${n(tp)}</div></div></div>
   <div class="ley">${Object.keys(EMP).map((k) => chip(`${k}: ${cnt[k] || 0}`, ...EMP[k])).join("")}</div>`;
  const erow = (v) => {
    const pil = ["PRIAT Advisors", "PRIAT Consultores", "PRIAT Asesores Profesionales"].some((p) => (v.nombre || "").includes(p)) ? ' <span class="chip pil">Piloto</span>' : "";
    const ec = EMP[v.estado] || EMP["Sin movimientos"];
    return `<tr><td>${E(v.nombre)}${pil}</td><td class="r">${v.cuentas || "–"}</td><td class="r">${n(v.movimientos)}</td><td class="r">${n(v.conciliados)}</td><td class="r">${n(v.pendientes)}</td><td><div class="bar sm"><i style="width:${v.pct || 0}%"></i></div></td><td class="r mono">${v.pct == null ? "–" : v.pct + "%"}</td><td>${chip(v.estado, ...ec)}</td></tr>`;
  };
  const etab = (l) => `<table class="t emp"><thead><tr><th>Empresa</th><th class="r">Cuentas</th><th class="r">Movs.</th><th class="r">Concil.</th><th class="r">Pend.</th><th style="width:60px">Avance</th><th class="r">%</th><th>Estado</th></tr></thead><tbody>${l.map(erow).join("")}</tbody></table>`;
  const empresas = pagina("Empresas y conciliación bancaria", "Fuente: archivo de conciliaciones bancarias de PRIAT (hoja «Base de Datos»). Ordenadas de mayor a menor avance.", tiles + etab(es.slice(0, 21)))
    + (es.length > 21 ? pagina("Empresas y conciliación bancaria (continúa)", "", etab(es.slice(21))) : "");

  // Procesos
  const procs = vals(d.procesos).sort((a, b) => (a.num ?? 0) - (b.num ?? 0));
  const FLUJO = ["Solicitud del cliente", "Cotización, iguala o contrato", "Factura y envío", "Cobranza y pago", "Banco y conciliación", "Contabilidad y balanza"];
  const flujo = `<div class="flujo">${FLUJO.map((x, i) => `<div><b>${i + 1}</b>${E(x)}</div>`).join("")}</div>`;
  const resp = (p) => (p.responsables || []).map((r) => `<span class="rq">${r.rol ? E(r.rol) + ": " : ""}<b>${E(r.quien)}</b></span>`).join(" ");
  const niv = (p) => `<div class="niv">${[0, 1, 2, 3].map((i) => `<i class="${(p.nivel || 0) > i ? "on" : ""}"></i>`).join("")}<span>${p.nivel ? NIVELES[p.nivel - 1] : "Por arrancar"}</span></div>`;
  const ptab = `<table class="t"><thead><tr><th style="width:24px">#</th><th>Proceso</th><th style="width:85px">Grupo</th><th style="width:28%">Responsables (macroproceso V01)</th><th style="width:130px">Madurez</th><th style="width:22%">Nota</th></tr></thead><tbody>${procs.map((p) => `<tr><td class="g">${p.num}</td><td><b>${E(p.nombre)}</b></td><td>${E(p.grupo)}</td><td>${resp(p)}</td><td>${niv(p)}</td><td class="g">${E(p.nota)}</td></tr>`).join("")}</tbody></table>`;
  const quien = new Map();
  procs.forEach((p) => (p.responsables || []).forEach((r) => { if (!quien.has(r.quien)) quien.set(r.quien, []); quien.get(r.quien).push(`${p.num}. ${p.nombre}` + (r.rol ? ` (${r.rol.toLowerCase()})` : "")); }));
  const qhtml = `<div class="quien">${[...quien].map(([k, v]) => `<div class="qb"><b>${E(k)}</b><ul>${v.map((x) => `<li>${E(x)}</li>`).join("")}</ul></div>`).join("")}</div>`;
  const enUso = procs.filter((p) => p.nivel === 4).length;
  const procesos = procs.length ? pagina("Procesos y responsables", `Macroproceso PRIAT V01 (Aarón). Hoy <b>${enUso} de ${procs.length}</b> procesos están en uso diario. Madurez: diseñado → probado → capacitado → en uso.`, flujo + ptab)
    + pagina("Quién hace qué", "Cada responsable con sus procesos, según el macroproceso V01.", qhtml) : "";

  // Tareas
  const T = vals(d.tareas);
  const tc_ = {}; T.forEach((v) => tc_[v.estado] = (tc_[v.estado] || 0) + 1);
  let tarBody = `<div class="ley">${chip("Hechas: " + (tc_.hecha || 0), ...ESTADO.hecha.slice(1))}${chip("En curso: " + (tc_.en_curso || 0), ...ESTADO.en_curso.slice(1))}${tc_.atorada ? chip("Atoradas: " + tc_.atorada, ...ESTADO.atorada.slice(1)) : ""}${chip("Por iniciar: " + (tc_.pendiente || 0), ...ESTADO.pendiente.slice(1))}</div>`;
  const ordenEst = { en_curso: 0, atorada: 0 };
  fr.forEach(([fid, F]) => {
    const ts = T.filter((v) => v.frente === fid && v.estado !== "hecha").sort(cmp((v) => ordenEst[v.estado] ?? 1, (v) => v.componente || "", (v) => v.fecha || "9999", (v) => v.orden ?? 0));
    const nh = T.filter((v) => v.frente === fid && v.estado === "hecha").length;
    if (!ts.length && !nh) return;
    const cc = fid === "contabilidad";
    const body = ts.map((v) => `<tr><td>${E(v.texto)}</td>${cc ? `<td class="g">${E(v.componente)}</td>` : ""}<td>${E(v.responsable)}</td><td class="dt">${f(v.fecha)}</td><td>${chipE(v.estado)}</td></tr>`).join("");
    tarBody += `<div class="blk" style="--c:${col(fid)}"><div class="blkh"><b>${E(F.nombre)}</b><span>${ts.length} abiertas · ${nh} hechas</span></div>${ts.length ? `<table class="t"><thead><tr><th>Tarea</th>${cc ? '<th style="width:20%">Componente</th>' : ""}<th style="width:13%">Responsable</th><th style="width:62px">Fecha</th><th style="width:70px">Estado</th></tr></thead><tbody>${body}</tbody></table>` : '<p class="g">Sin tareas abiertas.</p>'}</div>`;
  });
  const hechHtml = fr.map(([fid, F]) => {
    const hs = T.filter((v) => v.frente === fid && v.estado === "hecha").sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
    return hs.length ? `<div class="hb"><b>${E(F.nombre)} · ${hs.length}</b><ul>${hs.map((x) => `<li>${E(x.texto)}</li>`).join("")}</ul></div>` : "";
  }).join("");
  const tareas = pagina("Tareas abiertas por frente", "Primero las que están en curso; después las que están por iniciar.", tarBody)
    + pagina("Tareas hechas", "Lo que ya se terminó, por frente (incluye lo hecho en Odoo antes del tablero).", `<div class="hechas">${hechHtml}</div>`);

  // Semanas
  const sem = Object.entries(d.semanas || {}).sort((a, b) => b[0].localeCompare(a[0])).map(([, v]) => `<div class="sem"><div class="semh"><b>Semana del ${f(v.inicio)}</b><span>${v.cerrada ? "Cerrada" : "En curso"}</span></div>
    <p>${E(v.resumen)}</p><div class="dos"><div><h4>Logros</h4><ul class="check">${(v.logros || []).map((x) => `<li>${E(x)}</li>`).join("")}</ul></div>
    <div><h4>Compromisos para la siguiente semana</h4><ul>${(v.siguiente || []).map((x) => `<li>${E(x)}</li>`).join("")}</ul></div></div></div>`).join("");
  const semanas = sem ? pagina("Avance por semana", "Resumen de cada semana. A partir del 20-nov se manda cada viernes por correo.", sem) : "";

  return portada + resumen + plan + empresas + procesos + tareas + semanas;
}

const CSS = `
@page { size: letter landscape; margin: 11mm 12mm; }
* { box-sizing: border-box; }
body { font-family: Inter, Arial, sans-serif; color:#1A1A1A; background:#fff; font-size: 9pt; margin:0; line-height:1.35; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1,h2,h3,h4 { font-family: Montserrat, Arial, sans-serif; margin:0; }
.logo { height: 22px; width:auto; color:#1A1A1A; display:block; }
.pag { break-before: page; }
.portada { height: 190mm; display:grid; grid-template-columns: 1.3fr 1fr; grid-template-rows: auto 1fr auto; gap: 0 40px; }
.portada .big .logo { height: 40px; }
.portada .ptit { grid-column:1; align-self:center; }
.portada h1 { font-size: 34pt; font-weight:800; letter-spacing:-.5px; margin: 6px 0 8px; }
.lead { font-size: 13pt; color:#2E2E2E; margin:0; } .corte { font-size: 12pt; color:#737373; margin-top: 18px; border-left:4px solid #1CCDDD; padding-left:10px; }
.portada .indice { grid-column:2; grid-row:2; align-self:center; background:#F5F5F5; border-radius:6px; padding:18px 22px; }
.indice ol { margin: 8px 0 0; padding-left: 18px; font-size: 11pt; line-height:1.9; }
.portada .pie { grid-column: 1 / 3; color:#737373; font-size:8.5pt; border-top:1px solid #DCDCDC; padding-top:8px; }
.kick { font-size: 7.8pt; text-transform: uppercase; letter-spacing: 1.2px; color:#737373; font-weight:600; }
.ph { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid #1A1A1A; padding-bottom:7px; margin-bottom:10px; }
.ph h2 { font-size: 16pt; font-weight:800; margin-top:2px; } .psub { color:#737373; font-size:8.8pt; margin-top:2px; max-width: 200mm; }
h3 { font-size: 11pt; margin: 12px 0 6px; } h4 { font-size: 9.6pt; margin-bottom: 6px; }
.fases { display:grid; grid-template-columns: repeat(5,1fr); border:1px solid #DCDCDC; border-radius:6px; overflow:hidden; margin-bottom: 10px; }
.fase { display:flex; gap:8px; align-items:center; padding:8px 10px; border-right:1px solid #DCDCDC; }
.fase:last-child { border-right:0; }
.fn { width:20px; height:20px; border-radius:50%; background:#DCDCDC; color:#1A1A1A; display:grid; place-items:center; font-size:8pt; font-weight:700; flex:none; }
.fase.ok .fn { background:#58C490; color:#fff; } .fase.hoy { background:#EAF9FB; } .fase.hoy .fn { background:#1CCDDD; color:#fff; }
.fase .m { font-weight:700; font-size:8.8pt; } .fase .t { color:#737373; font-size:7.8pt; } .fase.pr .fn { background:#fff; border:1px dashed #A6ACC2; }
.tri { display:grid; grid-template-columns: repeat(3,1fr); gap:10px; }
.col { border:1px solid #DCDCDC; border-radius:6px; padding:10px 12px; } .col.ok { background:#EEF9F3; border-color:#BFE8D2; }
ul { margin:0; padding:0; list-style:none; }
.check li { padding-left:15px; position:relative; margin-bottom:4px; } .check li:before { content:"✓"; position:absolute; left:0; color:#2E9E68; font-weight:700; }
.ets li { margin-bottom:6px; } .ets li b { display:block; font-weight:600; } .ets li span { color:#737373; font-size:8pt; }
.bar { height:5px; background:#DCDCDC; border-radius:3px; margin:3px 0 2px; overflow:hidden; } .bar i { display:block; height:100%; background:#6885ED; }
.bar.sm { height:6px; margin:0; } .mono { font-family: "JetBrains Mono", Menlo, monospace; font-size:7.8pt; color:#737373; }
.kpis { display:grid; grid-template-columns: repeat(5,1fr); gap:8px; }
.kpi { border:1px solid #DCDCDC; border-radius:6px; padding:8px 10px; }
.kn { font-weight:600; font-size:8.4pt; } .kv { font-family:Montserrat, Arial, sans-serif; font-weight:800; font-size:17pt; margin:2px 0; } .kv small { font-family:Inter, Arial, sans-serif; font-weight:500; font-size:8pt; color:#737373; }
.ks { font-size:7.9pt; color:#2E2E2E; } .kf { font-size:7.3pt; color:#737373; margin-top:3px; }
.frs { display:grid; grid-template-columns: repeat(3,1fr); gap:8px; }
.fr { border:1px solid #DCDCDC; border-left:4px solid var(--c); border-radius:5px; padding:7px 10px; break-inside:avoid; }
.frh { display:flex; justify-content:space-between; align-items:center; gap:6px; } .frh b { font-family:Montserrat, Arial, sans-serif; font-size:9.6pt; }
.pp { font-size:7.6pt; color:#2E2E2E; white-space:nowrap; } .pp i { display:inline-block; width:7px; height:7px; border-radius:50%; margin-right:4px; }
.frl { font-size:8pt; color:#737373; margin:2px 0 3px; } .fr p { margin:0; font-size:8.3pt; } .fr p.mot { color:#737373; margin-top:3px; border-left:2px solid #DCDCDC; padding-left:6px; }
table { width:100%; border-collapse:collapse; }
.t th { background:#1A1A1A; color:#fff; font-weight:600; font-size:7.8pt; text-align:left; padding:5px 6px; }
.t td { border-bottom:1px solid #DCDCDC; padding:4px 6px; vertical-align:top; font-size:8.4pt; }
.t tr { break-inside:avoid; } .t thead { display: table-header-group; }
.r { text-align:right; } .g { color:#737373; } .dt { white-space:nowrap; }
.chip { display:inline-block; font-weight:700; font-size:7.3pt; padding:2px 7px; border-radius:10px; white-space:nowrap; }
.chip.prop { border:1px dashed #737373; color:#2E2E2E; } .chip.pil { background:#1A1A1A; color:#fff; font-size:6.6pt; padding:1px 5px; margin-left:4px; }
.ley { display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin: 8px 0; }
.plan th { background:#1A1A1A; color:#fff; font-size:8pt; text-align:left; padding:5px 6px; vertical-align:top; } .plan th small { display:block; font-weight:400; color:#C9C9C9; font-size:7pt; }
.plan th.hoy { background:#1CCDDD; } .plan th.hoy small { color:#fff; }
.plan td { border:1px solid #DCDCDC; padding:3px; vertical-align:top; width:14%; } .plan td.fcol { width:13%; padding:5px 7px; } .plan td.fcol small { display:block; color:#737373; font-size:7.4pt; }
.plan { zoom: .86; } .plan tr { break-inside: avoid; }
.hito { font-size:6.9pt; line-height:1.18; border-radius:3px; padding:2px 4px; margin-bottom:2px; background:#F5F5F5; border-left:3px solid #A6ACC2; }
.hito small { display:block; color:#737373; font-size:6.2pt; }
.hito.ok, .hito.hecha { background:#EEF9F3; border-left-color:#58C490; } .hito.en_curso { background:#EEF1FD; border-left-color:#6885ED; }
.hito.prop { background:#fff; border:1px dashed #A6ACC2; border-left:3px dashed #A6ACC2; }
.nota { background:#F5F5F5; padding:7px 10px; border-radius:5px; font-size:8.3pt; margin-top:8px; } .gen { display:inline-block; margin-right:10px; } .gen:before { content:"✓ "; color:#2E9E68; font-weight:700; }
.k5 { margin-bottom: 4px; }
.emp td { padding:3px 6px; font-size:8.2pt; }
.flujo { display:grid; grid-template-columns: repeat(6,1fr); gap:4px; margin-bottom:10px; }
.flujo div { background:#F5F5F5; border-radius:5px; padding:6px 8px; font-size:8.2pt; font-weight:600; } .flujo b { display:inline-grid; place-items:center; width:16px; height:16px; border-radius:50%; background:#1A1A1A; color:#fff; font-size:7pt; margin-right:5px; }
.rq { display:inline-block; background:#F5F5F5; border-radius:9px; padding:1px 7px; margin:1px 2px 1px 0; font-size:7.8pt; }
.niv { display:flex; gap:2px; align-items:center; } .niv i { width:14px; height:6px; background:#DCDCDC; border-radius:2px; } .niv i.on { background:#58C490; } .niv span { font-size:7.6pt; margin-left:5px; color:#2E2E2E; }
.quien { columns: 3; column-gap: 12px; } .qb { break-inside:avoid; border:1px solid #DCDCDC; border-radius:5px; padding:7px 10px; margin-bottom:8px; }
.qb b { font-family:Montserrat, Arial, sans-serif; font-size:9pt; } .qb ul { margin-top:4px; } .qb li { font-size:8.2pt; margin-bottom:2px; }
.blk { border-left:4px solid var(--c); padding-left:8px; margin-bottom:10px; } .blkh { display:flex; justify-content:space-between; align-items:baseline; margin-bottom:4px; break-after:avoid; }
.blkh b { font-family:Montserrat, Arial, sans-serif; font-size:10pt; } .blkh span { color:#737373; font-size:8pt; }
.hechas { columns: 4; column-gap: 14px; } .hb { margin-bottom:8px; } .hb b { break-after: avoid; font-family:Montserrat, Arial, sans-serif; font-size:8.8pt; display:block; margin-bottom:3px; }
.hb li { font-size:7.9pt; padding-left:11px; position:relative; margin-bottom:1px; } .hb li:before { content:"✓"; position:absolute; left:0; color:#2E9E68; font-size:7pt; }
.sem { border:1px solid #DCDCDC; border-radius:6px; padding:10px 12px; margin-bottom:10px; break-inside:avoid; }
.semh { display:flex; justify-content:space-between; } .semh b { font-family:Montserrat, Arial, sans-serif; font-size:11pt; } .semh span { color:#737373; }
.sem p { margin:5px 0 8px; } .dos { display:grid; grid-template-columns: 1fr 1fr; gap:14px; } .dos ul:not(.check) li { padding-left:12px; position:relative; margin-bottom:3px; } .dos ul:not(.check) li:before { content:"→"; position:absolute; left:0; color:#737373; }
/* En pantalla: hojas sobre fondo gris y barra para guardar */
@media screen {
  html { background:#E9E9E9; }
  body { width: 279.4mm; margin: 64px auto 24px; }
  .portada, .pag { background:#fff; padding: 11mm 12mm; min-height: 215.9mm; box-shadow: 0 1px 6px rgba(0,0,0,.15); margin-bottom: 16px; }
  .portada { height: auto; }
  .barra { position: fixed; top:0; left:0; right:0; z-index:9; display:flex; gap:12px; align-items:center; justify-content:center; background:#1A1A1A; color:#fff; padding:10px 16px; font-size:10pt; }
  .barra button { font: inherit; font-weight:600; border:0; border-radius:6px; padding:7px 14px; background:#1CCDDD; color:#1A1A1A; cursor:pointer; }
}
@media print { .barra { display:none; } }
`;

function corteHoy() { const d = new Date(); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESL[d.getMonth()]} de ${d.getFullYear()}`; }
function archivoHoy() { const d = new Date(); return `Tablero Odoo PRIAT - corte ${d.getDate()}-${MES[d.getMonth() + 1]}-${d.getFullYear()}`; }

window.exportarTablero = function (data, logo) {
  const w = window.open("", "_blank");
  if (!w) return false;
  const corte = corteHoy();
  const cuerpo = documento(data, logo, corte);
  w.document.open();
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>${E(archivoHoy())}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@600;700;800&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><div class="barra"><span>Documento con corte al ${E(corte)}. En el cuadro de impresión elige «Guardar como PDF».</span><button type="button" onclick="window.print()">Guardar PDF</button></div>${cuerpo}</body></html>`);
  w.document.close();
  const imprimir = () => setTimeout(() => w.print(), 300);
  (w.document.fonts ? w.document.fonts.ready : Promise.resolve()).then(() => { if (w.document.readyState === "complete") imprimir(); else w.addEventListener("load", imprimir, { once: true }); });
  return true;
};
})();
