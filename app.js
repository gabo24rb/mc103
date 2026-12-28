/* MC103 · Lógica principal. Todo se guarda en este dispositivo; no hay llamadas a servidores. */
import { ALIMENTOS, COMBOS, COMIDAS, FUENTES } from './data-foods.js';
import { MODOS, REGLAS, SEMANA_BASE, SESIONES_GYM, SESION_CASA, SESION_CARDIO } from './data-workouts.js';

/* ───────────── 1. Fechas (siempre 'AAAA-MM-DD' en hora local) ───────────── */
const aFecha = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoy = () => aFecha(new Date());
const utc = (f) => { const [a, m, d] = f.split('-').map(Number); return Date.UTC(a, m - 1, d); };
const sumarDias = (f, n) => new Date(utc(f) + n * 864e5).toISOString().slice(0, 10);
const difDias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const diaSemana = (f) => new Date(utc(f)).getUTCDay();
const lunesDe = (f) => sumarDias(f, -((diaSemana(f) + 6) % 7));
const mayor = (a, b) => (a > b ? a : b);
const esFecha = (f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(utc(f)) && sumarDias(f, 0) === f;
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const fechaCorta = (f) => `${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1]}`;

/* ───────────── 2. Formato ───────────── */
const fmt = (n, dec = 0) => new Intl.NumberFormat('es-CL', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }).format(Number(n) || 0);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/* Acepta "115,4" y "115.4"; en campos enteros también "1.850". */
function leerNum(txt, dec) {
  let s = String(txt).trim().replace(/\s/g, '');
  if (!dec && /^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
  s = s.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

/* ───────────── 3. Campos editables (Ajustes, Onboarding y validación) ───────────── */
const c = (g, k, label, min, max, dec = 0, extra = {}) => ({ g, k, label, min, max, dec, ...extra });
const CAMPOS_CUERPO = [
  c('perfil', 'pesoInicial', 'Peso inicial (kg)', 40, 300, 1),
  c('perfil', 'metaKg', 'Kilos a bajar', 0, 100, 1),
  c('perfil', 'edad', 'Edad', 18, 90),
  c('perfil', 'altura', 'Altura (cm)', 130, 230, 1)
];
const CAMPOS_MEDIDAS = [
  ['pecho', 'Pecho'], ['cintura', 'Cintura'], ['bajo_ombligo', 'Bajo ombligo'], ['cadera', 'Cadera'],
  ['biceps_reposo', 'Bíceps en reposo'], ['muslo', 'Muslo'], ['gemelo', 'Gemelo'], ['cuello', 'Cuello']
].map(([k, l]) => c('medidas', k, `${l} (cm)`, 15, 250, 1));
const CAMPOS_CONFIG = [
  c('config', 'factorFuerza', 'Factor día Fuerza', 1, 2.5, 2),
  c('config', 'factorCardio', 'Factor día Cardio', 1, 2.5, 2),
  c('config', 'factorDescanso', 'Factor día Descanso', 1, 2.5, 2),
  c('config', 'piso', 'Piso calórico (kcal)', 1500, 4000),
  c('config', 'protKg', 'Proteína (g/kg meta)', 1, 3, 2),
  c('config', 'ventana', 'Días del promedio de peso', 1, 30),
  c('config', 'aguaMl', 'Meta de agua (ml)', 500, 6000),
  c('config', 'vasoMl', 'Vaso o botella (ml)', 100, 2000),
  c('config', 'mcdMax', "Máx. McDonald's/semana", 0, 14)
];
const TODOS = [...CAMPOS_CUERPO, ...CAMPOS_MEDIDAS, ...CAMPOS_CONFIG];
const valido = (f, v) => Number.isFinite(v) && v >= f.min && v <= f.max && (f.dec > 0 || Number.isInteger(v));

/* ───────────── 4. Estado y persistencia ───────────── */
const PARTES = ['perfil', 'config', 'logs', 'comidas', 'rutinas'];
const clave = (p) => `mc103.${p}`;
const porDefecto = () => ({
  perfil: {
    sexo: 'm', edad: 23, altura: 182, experiencia: 'Base muscular fuerte (años previos de gym)',
    pesoInicial: 115, metaKg: 20, pesoConfirmado: false, onboarding: false,
    medidas: { pecho: 126, cintura: 119, bajo_ombligo: 116, cadera: 125, biceps_reposo: 33, muslo: 70, gemelo: 50, cuello: 46 }
  },
  config: {
    inicio: '2027-01-01', meta: '2027-04-10', factorFuerza: 1.5, factorCardio: 1.4, factorDescanso: 1.25,
    piso: 1850, protKg: 2, ventana: 7, aguaMl: 3500, vasoMl: 500, mcdMax: 4
  },
  logs: {},                                   // { fecha: { peso, medidas, mision: { modo, hecho }, agua } }
  comidas: { dias: {}, propias: [], mcd: {} }, // mcd: { lunes: cantidad }
  rutinas: { semana: [...SEMANA_BASE] }
});

const esObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const numONulo = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
function sanearAlimento(a) {
  if (!esObj(a) || numONulo(a.kcal) === null) return null;
  return { id: String(a.id ?? ''), fuente: a.fuente === 'mcd' ? 'mcd' : 'propio', nombre: String(a.nombre ?? 'Alimento').slice(0, 80),
    kcal: a.kcal, p: numONulo(a.p) ?? 0, c: numONulo(a.c), g: numONulo(a.g), sodio: numONulo(a.sodio) };
}
/* Reconstruye un estado confiable desde datos guardados o importados: lo inválido vuelve al valor por defecto. */
function sanear(crudo) {
  const e = porDefecto();
  const o = (p) => (esObj(crudo?.[p]) ? crudo[p] : {});
  const perfil = o('perfil'), config = o('config');
  const fuente = { perfil, config, medidas: esObj(perfil.medidas) ? perfil.medidas : {} };
  for (const f of TODOS) {
    const v = fuente[f.g][f.k];
    if (typeof v === 'number' && valido(f, v)) grupo(e, f.g)[f.k] = v;
  }
  if (perfil.sexo === 'f') e.perfil.sexo = 'f';
  if (typeof perfil.experiencia === 'string') e.perfil.experiencia = perfil.experiencia.slice(0, 120);
  e.perfil.pesoConfirmado = perfil.pesoConfirmado === true;
  e.perfil.onboarding = perfil.onboarding === true;
  if (esFecha(config.inicio) && esFecha(config.meta) && config.inicio < config.meta) Object.assign(e.config, { inicio: config.inicio, meta: config.meta });

  const campoPeso = CAMPOS_CUERPO[0];
  for (const [f, l] of Object.entries(o('logs'))) {
    if (!esFecha(f) || !esObj(l)) continue;
    const n = {};
    if (valido(campoPeso, l.peso)) n.peso = l.peso;
    if (Number.isInteger(l.agua) && l.agua >= 0) n.agua = l.agua;
    if (esObj(l.mision)) n.mision = { modo: Object.hasOwn(MODOS, l.mision.modo) ? l.mision.modo : null, hecho: l.mision.hecho === true };
    if (esObj(l.medidas)) n.medidas = Object.fromEntries(CAMPOS_MEDIDAS.filter((m) => valido(m, l.medidas[m.k])).map((m) => [m.k, l.medidas[m.k]]));
    e.logs[f] = n;
  }
  const com = o('comidas');
  for (const [f, d] of Object.entries(esObj(com.dias) ? com.dias : {})) {
    if (!esFecha(f) || !esObj(d)) continue;
    e.comidas.dias[f] = Object.fromEntries(COMIDAS.map(({ id }) => [id, (Array.isArray(d[id]) ? d[id] : []).map(sanearAlimento).filter(Boolean)]));
  }
  e.comidas.propias = (Array.isArray(com.propias) ? com.propias : []).map(sanearAlimento).filter(Boolean);
  for (const [f, n] of Object.entries(esObj(com.mcd) ? com.mcd : {})) if (esFecha(f) && Number.isInteger(n) && n >= 0) e.comidas.mcd[f] = n;
  const sem = o('rutinas').semana;
  if (Array.isArray(sem) && sem.length === 7 && sem.every((t) => ['fuerza', 'cardio', 'descanso'].includes(t))) e.rutinas.semana = [...sem];
  return e;
}
function grupo(est, g) { return g === 'medidas' ? est.perfil.medidas : est[g]; }

function cargar() {
  const crudo = {};
  for (const p of PARTES) {
    let txt = null;
    try { txt = localStorage.getItem(clave(p)); crudo[p] = txt && JSON.parse(txt); }
    catch { try { localStorage.setItem(`${clave(p)}.dañado`, txt); } catch { /* sin almacenamiento */ } }
  }
  return sanear(crudo);
}
function guardar(...partes) {
  try {
    for (const p of partes.length ? partes : PARTES) localStorage.setItem(clave(p), JSON.stringify(estado[p]));
    return true;
  } catch {
    toast('No se pudo guardar: revisa el espacio o el modo incógnito.');
    return false;
  }
}

/* ───────────── 5. Fotos privadas (IndexedDB, listo para el bloque Progreso) ───────────── */
const fotosDB = {
  abrir() {
    return new Promise((ok, mal) => {
      const r = indexedDB.open('mc103-fotos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id', autoIncrement: true }).createIndex('fecha', 'fecha');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
  },
  async operar(modo, fn) {
    const db = await this.abrir();
    try {
      return await new Promise((ok, mal) => {
        const tx = db.transaction('fotos', modo);
        const r = fn(tx.objectStore('fotos'));
        tx.oncomplete = () => ok(r.result);
        tx.onerror = tx.onabort = () => mal(tx.error);
      });
    } finally { db.close(); }
  },
  guardar(blob, { fecha = hoy(), angulo = 'frente' } = {}) { return this.operar('readwrite', (s) => s.add({ fecha, angulo, blob })); },
  listar() { return this.operar('readonly', (s) => s.index('fecha').getAll()); },
  borrar(id) { return this.operar('readwrite', (s) => s.delete(id)); },
  vaciar() { return this.operar('readwrite', (s) => s.clear()); }
};

/* ───────────── 6. Motor matemático (funciones puras sobre un estado) ───────────── */
const KCAL_KG = 7700;
const FACTOR = { fuerza: 'factorFuerza', cardio: 'factorCardio', descanso: 'factorDescanso' };

/* Mifflin-St Jeor. */
const tmb = ({ sexo, altura, edad }, peso) => 10 * peso + 6.25 * altura - 5 * edad + (sexo === 'f' ? -161 : 5);
/* US Navy en cm. Devuelve null si las medidas no permiten calcular. */
function grasaNavy({ sexo, altura }, cintura, cuello, cadera) {
  const dif = sexo === 'f' ? cintura + cadera - cuello : cintura - cuello;
  if (!(dif > 0)) return null;
  const den = sexo === 'f'
    ? 1.29579 - 0.35004 * Math.log10(dif) + 0.221 * Math.log10(altura)
    : 1.0324 - 0.19077 * Math.log10(dif) + 0.15456 * Math.log10(altura);
  const v = 495 / den - 450;
  return v > 0 && v < 75 ? v : null;
}
const pesajes = (est) => Object.keys(est.logs).filter((f) => est.logs[f].peso).sort();
function pesoActual(est, f = hoy()) {
  const u = pesajes(est).filter((x) => x <= f).pop();
  return u ? est.logs[u].peso : est.perfil.pesoInicial;
}
/* Promedio de los pesajes dentro de la ventana; si no hay, el último peso conocido. */
function pesoPromedio(est, f = hoy()) {
  const desde = sumarDias(f, 1 - est.config.ventana);
  const v = pesajes(est).filter((x) => x >= desde && x <= f).map((x) => est.logs[x].peso);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : pesoActual(est, f);
}
const pesoMeta = (est) => est.perfil.pesoInicial - est.perfil.metaKg;
const proteinaMeta = (est) => Math.round(pesoMeta(est) * est.config.protKg);
/* Antes del inicio oficial se cuenta desde el inicio (99 días); después, desde hoy. */
const diasRestantes = (est, f) => Math.max(0, difDias(mayor(f, est.config.inicio), est.config.meta));

function metasPara(est, f, tipo, peso = pesoPromedio(est, f)) {
  const dias = diasRestantes(est, f);
  const basal = tmb(est.perfil, peso);
  const tdee = basal * est.config[FACTOR[tipo]];
  const deficitReq = dias ? Math.max(0, peso - pesoMeta(est)) * KCAL_KG / dias : 0;
  const teorico = tdee - deficitReq;
  const enPiso = deficitReq > 0 && teorico < est.config.piso;
  const kcal = enPiso ? est.config.piso : teorico;
  return { peso, dias, tmb: basal, tdee, deficitReq, teorico, enPiso, kcal, deficit: tdee - kcal };
}
const modoPorDefecto = (est, f) => ({ fuerza: 'gym', cardio: 'cardio', descanso: 'descanso' })[est.rutinas.semana[diaSemana(f)]];
const modoDe = (est, f) => est.logs[f]?.mision?.modo || modoPorDefecto(est, f);
const metasDia = (est, f = hoy()) => metasPara(est, f, MODOS[modoDe(est, f)].tipo);

/* g/semana requeridos y g/semana estimados con el piso, según la semana tipo. */
function ritmo(est, f = hoy()) {
  const dias = est.rutinas.semana.map((t) => metasPara(est, f, t));
  const gramos = (k) => dias.reduce((s, d) => s + d[k], 0) / KCAL_KG * 1000;
  return { requerido: gramos('deficitReq'), estimado: gramos('deficit') };
}
/* Simula día a día (TMB baja con el peso) hasta la fecha meta. */
function proyeccion(est, f = hoy()) {
  let peso = pesoPromedio(est, f);
  let dia = mayor(f, est.config.inicio);
  const puntos = [{ f: dia, peso }];
  while (dia < est.config.meta) {
    peso -= metasPara(est, dia, est.rutinas.semana[diaSemana(dia)], peso).deficit / KCAL_KG;
    dia = sumarDias(dia, 1);
    puntos.push({ f: dia, peso });
  }
  return puntos;
}
/* Peso de la línea recta meta en una fecha. */
function pesoIdeal(est, f) {
  const t = difDias(est.config.inicio, f) / difDias(est.config.inicio, est.config.meta);
  return est.perfil.pesoInicial - est.perfil.metaKg * Math.min(1, Math.max(0, t));
}
/* Última medida registrada de cada zona; si no hay registro, la inicial. */
function medidasActuales(est) {
  return Object.keys(est.logs).sort().reduce((m, f) => ({ ...m, ...est.logs[f].medidas }), { ...est.perfil.medidas });
}
function grasas(est) {
  const m = medidasActuales(est);
  return { m, cintura: grasaNavy(est.perfil, m.cintura, m.cuello, m.cadera), ombligo: grasaNavy(est.perfil, m.bajo_ombligo, m.cuello, m.cadera) };
}
function totales(items) {
  const t = { kcal: 0, p: 0, c: 0, g: 0, sodio: 0 };
  for (const i of items) for (const k in t) t[k] += i[k] ?? 0;
  return t;
}

/* ───────────── 7. Acceso a datos del día ───────────── */
let estado = cargar();
let tab = ['hoy', 'rutina', 'comida', 'plan', 'progreso'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'hoy';
let fechaVista = hoy();

const logDe = (f) => (estado.logs[f] ??= {});
const comidaDe = (f) => (estado.comidas.dias[f] ??= Object.fromEntries(COMIDAS.map((m) => [m.id, []])));
const itemsDe = (f, m) => estado.comidas.dias[f]?.[m] ?? [];
const itemsDia = (f) => COMIDAS.flatMap((m) => itemsDe(f, m.id));
const catalogo = () => [...COMBOS, ...ALIMENTOS, ...estado.comidas.propias];
const mcdSemana = () => estado.comidas.mcd[lunesDe(hoy())] ?? 0;

/* ───────────── 8. Piezas de interfaz ───────────── */
const $ = (s, r = document) => r.querySelector(s);
const macros = (a) => [`${fmt(a.kcal)} kcal`, `${fmt(a.p)}g P`, a.c != null && `${fmt(a.c)}g C`, a.g != null && `${fmt(a.g)}g G`].filter(Boolean).join(' · ');
const pct = (v) => (v === null ? '—' : `${fmt(v, 1)}%`);
const gsem = (g) => `${fmt(Math.abs(Math.round(g / 10) * 10))} g/semana`;

function barra(clase, valor, meta, etiqueta) {
  const p = meta > 0 ? Math.min(100, valor / meta * 100) : 0;
  return `<div class="barra ${clase}" role="progressbar" aria-label="${etiqueta}" aria-valuemin="0" aria-valuemax="${Math.round(meta)}" aria-valuenow="${Math.min(Math.round(valor), Math.round(meta))}" aria-valuetext="${fmt(valor)} de ${fmt(meta)}"><i style="width:${p}%"></i></div>`;
}
function avisoPiso(est, f) {
  const m = metasDia(est, f);
  if (f >= est.config.meta) return '<p class="aviso"><strong>Llegaste a la fecha meta.</strong> Las calorías pasan a mantención. Define una nueva fecha en Ajustes si quieres seguir.</p>';
  if (!m.enPiso) return '';
  const r = ritmo(est, f), fin = proyeccion(est, f).at(-1).peso;
  return `<p class="aviso"><strong>Piso de seguridad activo.</strong> La meta exige ${fmt(m.teorico)} kcal hoy (${gsem(r.requerido)}). Comiendo ${fmt(m.kcal)} kcal ${r.estimado > 0 ? 'bajarías cerca de' : 'subirías cerca de'} <strong>${gsem(r.estimado)}</strong> y llegarías al ${fechaCorta(est.config.meta)} con unos ${fmt(fin, 1)} kg.</p>`;
}
function filaSemana() {
  const l = lunesDe(hoy());
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(l, i));
  const n = dias.filter((d) => estado.logs[d]?.mision?.hecho).length;
  return `<div class="fila suave mt"><span>Misiones de la semana</span><span class="num">${n}/7</span></div>
    <div class="semana">${dias.map((d) => { const h = estado.logs[d]?.mision?.hecho;
      return `<span class="${d === hoy() ? 'hoy' : ''}" aria-label="${DIAS[diaSemana(d)]}: ${h ? 'completada' : 'sin completar'}">${DIAS[diaSemana(d)][0]}<i class="${h ? 'si' : ''}">${h ? '✓' : ''}</i></span>`; }).join('')}</div>`;
}
function sesionDe(est, f) {
  const modo = modoDe(est, f);
  if (modo === 'casa') return SESION_CASA;
  if (modo === 'cardio') return SESION_CARDIO;
  if (modo === 'descanso') return null;
  const n = (diaSemana(f) + 6) % 7;                       // 0 = lunes
  const previos = [1, 2, 3, 4, 5, 6, 0].slice(0, n).filter((d) => est.rutinas.semana[d] === 'fuerza').length;
  return SESIONES_GYM[previos % SESIONES_GYM.length];
}
const listaEjercicios = (s) => `<ul class="lista">${s.ejercicios.map((e) => `<li><span>${e.nombre}</span><span class="suave num">${e.series > 1 ? `${e.series} × ` : ''}${e.reps}</span></li>`).join('')}</ul>`;

function tarjetaMision() {
  const f = hoy(), modo = modoDe(estado, f), s = sesionDe(estado, f), hecho = !!estado.logs[f]?.mision?.hecho;
  return `<section class="tarjeta">
    <h2>Misión de hoy</h2>
    <div class="seg mt" role="group" aria-label="Tipo de entrenamiento">${['gym', 'casa', 'cardio'].map((m) => `<button type="button" data-accion="modo" data-modo="${m}" aria-pressed="${m === modo}">${MODOS[m].nombre}</button>`).join('')}</div>
    <p class="mt"><b>${s ? s.nombre : MODOS.descanso.nombre}</b><br><span class="suave">${s ? `${s.foco}. ` : ''}${MODOS[modo].detalle}</span></p>
    ${modo === 'descanso' ? '' : `<button type="button" class="btn check mt" data-accion="hecho" aria-pressed="${hecho}">${hecho ? '✓ Completado' : 'Marcar como completado'}</button>`}
    ${filaSemana()}
    ${modo === 'descanso' ? '' : '<button type="button" class="btn txt ancho chico mt" data-accion="modo" data-modo="descanso">Hoy es descanso total</button>'}
  </section>`;
}
function bloqueComida(m, detalle) {
  const items = itemsDe(hoy(), m.id), t = totales(items);
  return `<div class="comida">
    <div class="fila"><h3 style="font-size:15px">${m.nombre}${m.opcional ? ' <span class="suave">opcional</span>' : ''}</h3><span class="suave num">${items.length ? `${fmt(t.kcal)} kcal · ${fmt(t.p)}g P` : 'Sin registro'}</span></div>
    ${items.length ? `<ul class="lista">${items.map((a, i) => `<li><span>${esc(a.nombre)}<small class="num">${detalle ? macros(a) : `${fmt(a.kcal)} kcal`}</small></span><button type="button" class="btn txt" data-accion="quitar-comida" data-comida="${m.id}" data-i="${i}" aria-label="Quitar ${esc(a.nombre)}">✕</button></li>`).join('')}</ul>` : ''}
    <div class="botones mt">
      <button type="button" class="btn chico" data-accion="abrir-comida" data-comida="${m.id}">+ Agregar</button>
      ${m.opcional ? '' : COMBOS.map((k) => `<button type="button" class="btn chico" data-accion="sumar" data-comida="${m.id}" data-id="${k.id}">${k.corto}</button>`).join('')}
    </div></div>`;
}
function tarjetaMcd() {
  const n = mcdSemana(), max = estado.config.mcdMax;
  return `<section class="tarjeta"><div class="fila">
    <div><h2>Break McDonald's</h2><p class="suave">${n > max ? `Te pasaste por ${n - max}. ` : n === max ? 'Límite alcanzado. ' : ''}Se reinicia el lunes ${fechaCorta(sumarDias(lunesDe(hoy()), 7))}</p></div>
    <div class="contador"><button type="button" class="btn" data-accion="mcd" data-n="-1" aria-label="Restar un break" ${n ? '' : 'disabled'}>−1</button>
    <b class="num ${n >= max ? 'tope' : ''}">${n}/${max}</b>
    <button type="button" class="btn" data-accion="mcd" data-n="1" aria-label="Sumar un break">+1</button></div></div></section>`;
}
function tarjetaAgua() {
  const { aguaMl, vasoMl } = estado.config, n = estado.logs[hoy()]?.agua ?? 0, total = Math.ceil(aguaMl / vasoMl);
  return `<section class="tarjeta"><div class="fila"><h2>Agua</h2><span class="num"><b>${fmt(n * vasoMl / 1000, 1)}</b> <span class="suave">/ ${fmt(aguaMl / 1000, 1)} L</span></span></div>
    <div class="agua mt ${total > 7 ? 'muchos' : ''}">${Array.from({ length: total }, (_, i) => `<button type="button" data-accion="agua" data-n="${i + 1}" aria-pressed="${i < n}" aria-label="${fmt((i + 1) * vasoMl)} ml">${i < n ? '✓' : i + 1}</button>`).join('')}</div>
    <p class="suave mt">Cada uno son ${fmt(vasoMl)} ml. Toca el último marcado para quitarlo.</p></section>`;
}
function tarjetaMetas(f) {
  const m = metasDia(estado, f), t = totales(itemsDia(f)), prot = proteinaMeta(estado), kcal = Math.round(m.kcal);
  const resta = kcal - t.kcal, restaP = prot - Math.round(t.p);
  return `<section class="tarjeta" aria-label="Metas del día">
    <div class="metrica"><div class="fila"><span>Calorías <b class="num">${fmt(t.kcal)}</b> <span class="suave num">/ ${fmt(kcal)}</span></span><span class="num">${resta >= 0 ? `Quedan ${fmt(resta)}` : `<span style="color:var(--ambar)">Exceso ${fmt(-resta)}</span>`}</span></div>${barra(resta < 0 ? 'exceso' : '', t.kcal, kcal, 'Calorías')}</div>
    <div class="metrica"><div class="fila"><span>Proteína <b class="num">${fmt(t.p)}</b> <span class="suave num">/ ${fmt(prot)} g</span></span><span class="num">${restaP > 0 ? `Quedan ${fmt(restaP)} g` : '✓ Lograda'}</span></div>${barra('prot', t.p, prot, 'Proteína')}</div>
  </section>`;
}

/* ───────────── 9. Vistas ───────────── */
const VISTAS = {
  hoy() {
    const f = hoy(), act = pesoActual(estado), meta = pesoMeta(estado), g = grasas(estado), falta = act - meta;
    const dias = difDias(f, estado.config.meta), reg = estado.logs[f]?.peso, prom = pesoPromedio(estado);
    return `<h1 hidden>Hoy</h1>
    <section class="tarjeta" aria-label="Resumen">
      <div class="resumen">
        <div class="cuenta">${dias > 0 ? `<div class="grande num">${dias}</div><div class="suave">${dias === 1 ? 'día' : 'días'} para la boda<br>${fechaCorta(estado.config.meta)}</div>` : `<div class="grande">${dias === 0 ? '¡Hoy!' : '✓'}</div><div class="suave">${dias === 0 ? 'Es la boda' : 'La boda ya pasó'}</div>`}</div>
        <div><div class="peso num">${fmt(act, 1)} <small>→ ${fmt(meta, 1)} kg</small></div>
          <div>${falta > 0 ? `Faltan <b class="num">${fmt(falta, 1)} kg</b>` : '<b>¡Meta de peso lograda!</b>'}</div>
          <div class="suave num">Promedio ${estado.config.ventana} días: ${fmt(prom, 1)} kg</div></div>
      </div>
      <button type="button" class="medidas num" data-accion="medir" aria-label="Registrar medidas. Cintura ${fmt(g.m.cintura, 1)} cm, bajo ombligo ${fmt(g.m.bajo_ombligo, 1)} cm, grasa estimada ${pct(g.cintura)}">
        <span><b>${fmt(g.m.cintura, 1)}</b><span>Cintura cm</span></span><span><b>${fmt(g.m.bajo_ombligo, 1)}</b><span>Bajo ombligo cm</span></span>
        <span><b>${pct(g.cintura)}</b><span>Grasa con cintura</span></span><span><b>${pct(g.ombligo)}</b><span>Ref. bajo ombligo</span></span>
      </button>
    </section>
    ${tarjetaMetas(f)}
    ${avisoPiso(estado, f)}
    <section class="tarjeta"><form data-form="peso" novalidate>
      <label for="peso-hoy" class="fila"><h2>Peso de hoy</h2><span class="suave">${reg ? `Registrado: ${fmt(reg, 1)} kg` : 'En ayunas, después del baño'}</span></label>
      <div class="linea"><input id="peso-hoy" name="peso" inputmode="decimal" autocomplete="off" placeholder="${fmt(act, 1)} kg" aria-describedby="peso-error"><button class="btn pri">${reg ? 'Actualizar' : 'Guardar'}</button></div>
      <p class="error" id="peso-error" role="alert"></p></form></section>
    ${tarjetaMision()}
    <section class="tarjeta"><div class="fila" style="margin-bottom:10px"><h2>Comidas de hoy</h2><span class="suave num">${fmt(totales(itemsDia(f)).kcal)} kcal</span></div>${COMIDAS.map((m) => bloqueComida(m, false)).join('')}</section>
    ${tarjetaAgua()}
    ${tarjetaMcd()}`;
  },
  rutina() {
    const f = hoy(), s = sesionDe(estado, f), l = lunesDe(f);
    return `<h1>Rutina</h1>${tarjetaMision()}
    ${s ? `<section class="tarjeta"><h2>${s.nombre}</h2><p class="suave">${s.foco}</p>${listaEjercicios(s)}</section>` : ''}
    <section class="tarjeta"><h2>Semana</h2><ul class="lista">${Array.from({ length: 7 }, (_, i) => { const d = sumarDias(l, i), x = sesionDe(estado, d);
      return `<li><span>${DIAS[diaSemana(d)]}<small>${x ? x.nombre : 'Descanso total'}</small></span><span class="suave">${MODOS[modoDe(estado, d)].nombre}</span></li>`; }).join('')}</ul>
      <p class="suave mt">Gimnasio máximo ${REGLAS.gymMax} min. Con ${REGLAS.trasladoMin} min de traslado, el tope es ${REGLAS.topeMin / 60} horas.</p></section>
    <p class="suave">Esta es la base inicial. El registro de series y cargas llega en el bloque de Rutina.</p>`;
  },
  comida() {
    const t = totales(itemsDia(hoy())), prop = estado.comidas.propias;
    return `<h1>Comida</h1>${tarjetaMetas(hoy())}
    <section class="tarjeta"><p class="suave num" style="margin-bottom:10px">Carbohidratos ${fmt(t.c)} g · Grasas ${fmt(t.g)} g · Sodio ${fmt(t.sodio)} mg</p>${COMIDAS.map((m) => bloqueComida(m, true)).join('')}</section>
    ${tarjetaMcd()}
    <section class="tarjeta"><h2>${FUENTES.mcd}</h2><ul class="lista">${[...COMBOS, ...ALIMENTOS].map((a) => `<li><span>${a.nombre}<small class="num">${macros(a)}${a.sodio != null ? ` · ${fmt(a.sodio)} mg sodio` : ''}</small></span></li>`).join('')}</ul></section>
    ${prop.length ? `<section class="tarjeta"><h2>Mis alimentos</h2><ul class="lista">${prop.map((a, i) => `<li><span>${esc(a.nombre)}<small class="num">${macros(a)}</small></span><button type="button" class="btn txt" data-accion="borrar-propio" data-i="${i}" aria-label="Borrar ${esc(a.nombre)}">✕</button></li>`).join('')}</ul></section>` : ''}`;
  },
  plan() {
    const { config: k } = estado, f = hoy(), base = mayor(f, k.inicio), previo = f < k.inicio;
    const r = ritmo(estado, f), filas = ['fuerza', 'cardio', 'descanso'].map((t) => [t, metasPara(estado, base, t, pesoPromedio(estado, f))]);
    const pr = proyeccion(estado, f), sem = pr.filter((_, i) => i % 7 === 0 || i === pr.length - 1), x = filas[0][1];
    const nombre = { fuerza: 'Fuerza', cardio: 'Cardio', descanso: 'Descanso' };
    return `<h1>${previo ? 'Plan oficial' : 'Plan'}</h1>
    ${previo ? `<p class="aviso"><strong>Vista previa.</strong> Parte el ${fechaCorta(k.inicio)}. Usa estos días para calibrar tu peso y medidas; el plan se ajusta solo.</p>` : ''}
    <section class="tarjeta"><h2>Curva hasta el ${fechaCorta(k.meta)}</h2>${grafico(pr)}
      <details><summary>Ver tabla semanal</summary><table><thead><tr><th>Fecha</th><th>Proyección</th><th>Línea meta</th></tr></thead><tbody>${sem.map((p) => `<tr><td>${fechaCorta(p.f)}</td><td>${fmt(p.peso, 1)} kg</td><td>${fmt(pesoIdeal(estado, p.f), 1)} kg</td></tr>`).join('')}</tbody></table></details></section>
    ${avisoPiso(estado, f)}
    <section class="tarjeta"><h2>Calorías por tipo de día</h2><table><thead><tr><th>Día</th><th>Gasto</th><th>Teórico</th><th>Meta</th></tr></thead><tbody>${filas.map(([t, m]) => `<tr><td>${nombre[t]}</td><td>${fmt(m.tdee)}</td><td>${fmt(m.teorico)}</td><td><b>${fmt(m.kcal)}</b></td></tr>`).join('')}</tbody></table></section>
    <section class="tarjeta"><h2>Cómo se calcula</h2><ul class="lista num">
      ${[['Peso usado (promedio)', `${fmt(x.peso, 1)} kg`], ['Metabolismo basal (TMB)', `${fmt(x.tmb)} kcal`], ['Días restantes del plan', x.dias], ['Déficit requerido', `${fmt(x.deficitReq)} kcal/día`], ['Ritmo requerido', gsem(r.requerido)], [r.estimado >= 0 ? 'Baja estimada con tu meta' : 'Subida estimada con tu meta', gsem(r.estimado)], ['Proteína', `${fmt(proteinaMeta(estado))} g/día`], ['Piso calórico', `${fmt(k.piso)} kcal`]].map(([a, b]) => `<li><span class="suave">${a}</span><b>${b}</b></li>`).join('')}</ul>
      <button type="button" class="btn ancho mt" data-accion="ajustes">Cambiar datos y factores</button></section>`;
  },
  progreso() {
    const g = grasas(estado), act = pesoActual(estado), cambio = act - estado.perfil.pesoInicial;
    const ps = pesajes(estado).reverse(), ms = Object.keys(estado.logs).filter((f) => Object.keys(estado.logs[f].medidas ?? {}).length).sort().reverse();
    return `<h1>Progreso</h1>
    <section class="tarjeta"><div class="fila"><div><div class="peso num">${fmt(act, 1)} <small>kg</small></div><p class="suave num">${cambio > 0 ? '+' : cambio < 0 ? '−' : ''}${fmt(Math.abs(cambio), 1)} kg desde el inicio (${fmt(estado.perfil.pesoInicial, 1)})</p></div>
      <div style="text-align:right"><div class="peso num">${pct(g.cintura)}</div><p class="suave">Grasa US Navy</p></div></div></section>
    <section class="tarjeta"><div class="fila"><h2>Medidas</h2><button type="button" class="btn pri chico" data-accion="medir">Registrar</button></div>
      <table class="mt"><thead><tr><th>Zona</th><th>Inicial</th><th>Actual</th><th>Cambio</th></tr></thead><tbody>${CAMPOS_MEDIDAS.map((m) => { const i = estado.perfil.medidas[m.k], a = g.m[m.k], d = a - i;
        return `<tr><td>${m.label.replace(' (cm)', '')}</td><td>${fmt(i, 1)}</td><td>${fmt(a, 1)}</td><td>${d ? `${d > 0 ? '+' : '−'}${fmt(Math.abs(d), 1)}` : '—'}</td></tr>`; }).join('')}</tbody></table>
      ${ms.length ? `<details><summary>Historial de medidas (${ms.length})</summary><ul class="lista">${ms.map((f) => `<li><span>${fechaCorta(f)} ${f.slice(0, 4)}<small class="num">${CAMPOS_MEDIDAS.filter((m) => estado.logs[f].medidas[m.k]).map((m) => `${m.label.replace(' (cm)', '')} ${fmt(estado.logs[f].medidas[m.k], 1)}`).join(' · ')}</small></span><button type="button" class="btn txt" data-accion="borrar-log" data-f="${f}" data-k="medidas" aria-label="Borrar medidas del ${fechaCorta(f)}">✕</button></li>`).join('')}</ul></details>` : ''}</section>
    <section class="tarjeta"><h2>Historial de peso</h2>${ps.length ? `<ul class="lista num">${ps.map((f) => `<li><span>${fechaCorta(f)} ${f.slice(0, 4)}</span><span><b>${fmt(estado.logs[f].peso, 1)} kg</b> <button type="button" class="btn txt" data-accion="borrar-log" data-f="${f}" data-k="peso" aria-label="Borrar peso del ${fechaCorta(f)}">✕</button></span></li>`).join('')}</ul>` : '<p class="suave mt">Aún no hay pesajes. Registra el primero en la pestaña Hoy.</p>'}</section>
    <p class="suave">Las fotos privadas llegan en el bloque de Progreso y se guardarán solo en este teléfono.</p>`;
  }
};

/* ───────────── 10. Gráfico SVG ───────────── */
let escala = null;
function grafico(pr) {
  const { inicio, meta } = estado.config, reales = pesajes(estado).filter((f) => f <= meta);
  const f0 = reales[0] && reales[0] < inicio ? reales[0] : inicio, dias = difDias(f0, meta);
  const W = 360, H = 210, L = 34, R = 42, T = 10, B = 24;
  const ys = [...pr.map((p) => p.peso), ...reales.map((f) => estado.logs[f].peso), estado.perfil.pesoInicial, pesoMeta(estado)];
  const paso = Math.max(...ys) - Math.min(...ys) > 40 ? 10 : 5;
  const y0 = Math.floor((Math.min(...ys) - 0.5) / paso) * paso, y1 = Math.ceil((Math.max(...ys) + 0.5) / paso) * paso;
  const X = (f) => L + difDias(f0, f) / dias * (W - L - R), Y = (v) => T + (y1 - v) / (y1 - y0) * (H - T - B);
  escala = { X, f0, dias, L, R, W };
  const grid = []; for (let v = y0; v <= y1; v += paso) grid.push(v);
  const meses = []; for (let i = 0; i <= dias; i++) { const f = sumarDias(f0, i); if (f.endsWith('-01')) meses.push(f); }
  const vis = pr.filter((p) => p.f >= f0 && p.f <= meta), fin = vis.at(-1);
  let ym = Y(pesoMeta(estado)), yp = fin ? Y(fin.peso) : ym;
  const juntos = Math.abs(ym - yp) < 13;
  if (juntos) { const c0 = (ym + yp) / 2, s = yp <= ym ? 1 : -1; yp = c0 - 6.5 * s; ym = c0 + 6.5 * s; }
  return `<svg class="grafico" id="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Proyección de peso: ${fin ? `${fmt(fin.peso, 1)} kg` : 'finalizada'} al ${fechaCorta(meta)}; meta ${fmt(pesoMeta(estado), 1)} kg">
    ${grid.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#233044" stroke-width="1"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    ${meses.map((f) => `<text x="${X(f)}" y="${H - 6}" text-anchor="${X(f) < L + 8 ? 'start' : 'middle'}">${MESES[Number(f.slice(5, 7)) - 1]}</text>`).join('')}
    <path d="M${X(inicio)} ${Y(estado.perfil.pesoInicial)}L${X(meta)} ${Y(pesoMeta(estado))}" stroke="#a3b1c2" stroke-dasharray="4 5" stroke-width="1.5"/>
    <path d="${vis.map((p, i) => `${i ? 'L' : 'M'}${X(p.f).toFixed(1)} ${Y(p.peso).toFixed(1)}`).join('')}" stroke="#a3e635"/>
    ${reales.map((f) => `<circle cx="${X(f)}" cy="${Y(estado.logs[f].peso)}" r="4" fill="#38bdf8" stroke="#141b24" stroke-width="2"/>`).join('')}
    ${fin ? `<text class="fin" x="${W - R + 5}" y="${yp + 4}">${fmt(fin.peso, 1)}</text>` : ''}<text x="${W - R + 5}" y="${ym + 4}">${fmt(pesoMeta(estado), 1)}</text>
    <line id="cursor" y1="${T}" y2="${H - B}" stroke="#f1f5f9" stroke-width="1" visibility="hidden"/></svg>
    <p class="lectura num" id="lectura">Desliza sobre la curva para ver cada día.</p>
    <div class="leyenda"><span><i style="border-color:#a3e635"></i>Proyección</span><span><i style="border-top-style:dashed;border-color:#a3b1c2"></i>Línea meta</span><span><i class="punto"></i>Peso real</span></div>`;
}
let prCache = [];
function leerGrafico(ev) {
  const svg = ev.target.closest?.('#grafico');
  if (!svg || !escala) return;
  const b = svg.getBoundingClientRect(), { L, R, W, f0, dias, X } = escala;
  const x = (ev.clientX - b.left) / b.width * W;
  const f = sumarDias(f0, Math.round(Math.min(1, Math.max(0, (x - L) / (W - L - R))) * dias));
  const cur = $('#cursor'); cur.setAttribute('x1', X(f)); cur.setAttribute('x2', X(f)); cur.setAttribute('visibility', 'visible');
  const p = prCache.find((q) => q.f === f), real = estado.logs[f]?.peso;
  $('#lectura').textContent = [fechaCorta(f), real && `real ${fmt(real, 1)} kg`, p && `proyección ${fmt(p.peso, 1)} kg`, f >= estado.config.inicio && `meta ${fmt(pesoIdeal(estado, f), 1)} kg`].filter(Boolean).join(' · ');
}

/* ───────────── 11. Render ───────────── */
function pintarBadge() {
  const { inicio, meta } = estado.config, f = hoy(), b = $('#badge'), total = difDias(inicio, meta);
  b.classList.toggle('prueba', f < inicio);
  b.textContent = f < inicio ? `PERIODO DE PRUEBA • Inicio oficial ${fechaCorta(inicio)}`
    : f < meta ? `DÍA ${difDias(inicio, f) + 1}/${total}` : f === meta ? '¡DÍA DE LA BODA!' : 'PLAN COMPLETADO';
}
function render() {
  // Conserva el foco (teclado / TalkBack) y lo que se esté escribiendo al redibujar.
  const act = document.activeElement, vista = $('#vista'), dentro = vista.contains(act);
  const sel = dentro && act.dataset.accion ? `[data-accion="${act.dataset.accion}"]${['modo', 'n', 'comida', 'id', 'i', 'f', 'k'].filter((k) => act.dataset[k]).map((k) => `[data-${k}="${act.dataset[k]}"]`).join('')}` : dentro && act.id ? `#${act.id}` : null;
  const borrador = $('#peso-hoy')?.value;
  fechaVista = hoy();
  pintarBadge();
  if (tab === 'plan') prCache = proyeccion(estado);
  vista.innerHTML = VISTAS[tab]();
  document.querySelectorAll('.nav button').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (borrador && $('#peso-hoy')) $('#peso-hoy').value = borrador;
  if (sel) $(sel, vista)?.focus({ preventScroll: true });
}
let relojToast;
function toast(msg, etiqueta, fn, ms = 5000) {
  const t = $('#toast');
  clearTimeout(relojToast);
  t.textContent = '';
  t.append(Object.assign(document.createElement('span'), { textContent: msg }));
  if (etiqueta) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: etiqueta });
    b.onclick = () => { t.textContent = ''; fn(); };
    t.append(b);
  }
  if (ms) relojToast = setTimeout(() => { t.textContent = ''; }, ms);
}

/* ───────────── 12. Hojas (diálogos) ───────────── */
const hoja = $('#hoja');
function abrirHoja(titulo, cuerpo, extraTop = '') {
  hoja.innerHTML = `<div class="hoja-top"><div class="fila"><h2 id="hoja-titulo" tabindex="-1" autofocus>${titulo}</h2><button type="button" class="btn txt" data-accion="cerrar">Cerrar</button></div>${extraTop}</div>${cuerpo}`;
  if (!hoja.open) hoja.showModal();
  hoja.scrollTop = 0;
}
const campoHTML = (f, valor, ph = '') => `<label class="campo">${f.label}<input name="${f.g}.${f.k}" inputmode="${f.dec ? 'decimal' : 'numeric'}" autocomplete="off" value="${valor === '' ? '' : String(valor).replace('.', ',')}" placeholder="${ph}"></label>`;
const camposHTML = (lista) => `<div class="campos">${lista.map((f) => campoHTML(f, grupo(estado, f.g)[f.k])).join('')}</div>`;
const opcion = (v, txt, actual) => `<option value="${v}" ${v === actual ? 'selected' : ''}>${txt}</option>`;
const sexoHTML = () => `<label class="campo todo">Sexo (define las fórmulas)<select name="sexo">${opcion('m', 'Masculino', estado.perfil.sexo)}${opcion('f', 'Femenino', estado.perfil.sexo)}</select></label>`;

function previaHTML(est) {
  const m = metasDia(est);
  return `<span><b class="num">${fmt(m.kcal)}</b>kcal hoy${m.enPiso ? ' (piso)' : ''}</span><span><b class="num">${fmt(proteinaMeta(est))} g</b>proteína</span><span><b class="num">${fmt(proyeccion(est).at(-1).peso, 1)} kg</b>estimado ${fechaCorta(est.config.meta)}</span>`;
}
function abrirOnboarding() {
  abrirHoja('Bienvenido a MC103', `<p class="suave" style="margin-bottom:12px">Revisa tus datos. Todo se guarda solo en este teléfono y puedes cambiarlo en Ajustes.</p>
    <form data-form="datos" data-onboarding="1" novalidate>${camposHTML(CAMPOS_CUERPO)}<div class="campos">${sexoHTML()}</div>
    <fieldset><legend>Medidas iniciales</legend>${camposHTML(CAMPOS_MEDIDAS)}</fieldset>
    <p class="error" role="alert"></p><button class="btn pri ancho">Comenzar</button></form>`, `<div class="previa" id="previa">${previaHTML(estado)}</div>`);
}
function abrirAjustes() {
  const k = estado.config, sem = estado.rutinas.semana;
  abrirHoja('Ajustes', `<form data-form="datos" novalidate>
    <fieldset><legend>Tus datos</legend>${camposHTML(CAMPOS_CUERPO)}<div class="campos mt">${sexoHTML()}<label class="campo todo">Experiencia<input name="experiencia" maxlength="120" value="${esc(estado.perfil.experiencia)}"></label></div>
      ${pesajes(estado).length ? `<p class="suave mt">Ya tienes pesajes: TMB y calorías usan su promedio. El peso inicial define tu peso meta.</p>` : ''}</fieldset>
    <fieldset><legend>Fechas</legend><div class="campos"><label class="campo">Inicio oficial<input type="date" name="inicio" value="${k.inicio}"></label><label class="campo">Fecha meta (boda)<input type="date" name="meta" value="${k.meta}"></label></div></fieldset>
    <fieldset><legend>Medidas iniciales</legend>${camposHTML(CAMPOS_MEDIDAS)}</fieldset>
    <fieldset><legend>Motor y límites</legend>${camposHTML(CAMPOS_CONFIG)}</fieldset>
    <fieldset><legend>Semana tipo</legend><div class="campos">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label class="campo">${DIAS[d]}<select name="dia${d}">${opcion('fuerza', 'Fuerza', sem[d])}${opcion('cardio', 'Cardio', sem[d])}${opcion('descanso', 'Descanso', sem[d])}</select></label>`).join('')}</div></fieldset>
    <p class="error" role="alert"></p><button class="btn pri ancho">Guardar cambios</button></form>
    <section class="seccion"><h2>Respaldo</h2><p class="suave">Si borras los datos de Chrome, se pierde todo. Exporta un archivo de vez en cuando. No incluye fotos.</p>
      <div class="botones mt"><button type="button" class="btn" data-accion="exportar">Exportar</button><button type="button" class="btn" data-accion="importar">Importar</button><button type="button" class="btn aviso-btn" data-accion="borrar-todo">Borrar todo</button></div>
      <input type="file" id="archivo" accept="application/json,.json" hidden></section>`, `<div class="previa" id="previa">${previaHTML(estado)}</div>`);
}
/* Lee el formulario de datos → { est } válido o { error, campo }. */
function leerDatos(form) {
  const est = structuredClone(estado);
  for (const f of TODOS) {
    const inp = form.elements[`${f.g}.${f.k}`];
    if (!inp) continue;
    const v = leerNum(inp.value, f.dec);
    if (!valido(f, v)) return { campo: inp, error: `${f.label}: ingresa un número ${f.dec ? '' : 'entero '}entre ${fmt(f.min)} y ${fmt(f.max, Number.isInteger(f.max) ? 0 : 1)}.` };
    grupo(est, f.g)[f.k] = v;
  }
  const e = form.elements;
  est.perfil.sexo = e.sexo.value;
  if (e.experiencia) est.perfil.experiencia = e.experiencia.value.trim();
  if (e.inicio) {
    if (!esFecha(e.inicio.value)) return { campo: e.inicio, error: 'Elige la fecha de inicio.' };
    if (!esFecha(e.meta.value) || e.meta.value <= e.inicio.value) return { campo: e.meta, error: 'La fecha meta debe ser posterior al inicio.' };
    if (difDias(e.inicio.value, e.meta.value) > 730) return { campo: e.meta, error: 'El plan puede durar máximo 2 años.' };
    Object.assign(est.config, { inicio: e.inicio.value, meta: e.meta.value });
    est.rutinas.semana = est.rutinas.semana.map((_, d) => e[`dia${d}`].value);
  }
  const minimo = 18.5 * (est.perfil.altura / 100) ** 2;
  if (est.perfil.metaKg > 0 && pesoMeta(est) < minimo) return { campo: e['perfil.metaKg'], error: `Esa meta queda bajo un peso saludable para tu altura (mínimo ${fmt(Math.ceil(minimo))} kg).` };
  return { est };
}
function mostrarError(form, r) {
  form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
  $('.error', form).textContent = r?.error ?? '';
  if (r?.campo) { r.campo.setAttribute('aria-invalid', 'true'); r.campo.focus(); }
}
function abrirMedir() {
  const m = medidasActuales(estado);
  abrirHoja('Registrar medidas', `<p class="suave" style="margin-bottom:12px">Completa solo las que mediste hoy. En gris ves la última.</p><form data-form="medidas" novalidate><div class="campos">${CAMPOS_MEDIDAS.map((f) => campoHTML(f, estado.logs[hoy()]?.medidas?.[f.k] ?? '', fmt(m[f.k], 1))).join('')}</div><p class="error" role="alert"></p><button class="btn pri ancho">Guardar medidas</button></form>`);
}
function abrirComida(id) {
  const m = COMIDAS.find((x) => x.id === id), prop = estado.comidas.propias;
  const lista = (xs) => `<ul class="lista">${xs.map((a) => `<li><span>${esc(a.nombre)}<small class="num">${macros(a)}</small></span><button type="button" class="btn" data-accion="sumar" data-comida="${id}" data-id="${esc(a.id)}" aria-label="Agregar ${esc(a.nombre)}">+</button></li>`).join('')}</ul>`;
  const num = (n, l, req) => `<label class="campo">${l}<input name="${n}" inputmode="decimal" autocomplete="off" ${req ? 'required' : ''}></label>`;
  abrirHoja(`Agregar a ${m.nombre}`, `${prop.length ? `<section><h3>Mis alimentos</h3>${lista(prop)}</section>` : ''}
    <section><h3>${FUENTES.mcd}</h3>${lista([...COMBOS, ...ALIMENTOS])}</section>
    <section class="seccion"><h3 style="margin-bottom:10px">Otro alimento</h3><form data-form="alimento" data-comida="${id}" novalidate><div class="campos"><label class="campo todo">Nombre<input name="nombre" maxlength="80" autocomplete="off"></label>${num('kcal', 'Calorías (kcal)', 1)}${num('p', 'Proteína (g)', 1)}${num('c', 'Carbohidratos (g)')}${num('g', 'Grasas (g)')}${num('sodio', 'Sodio (mg)')}</div>
    <label class="marcar"><input type="checkbox" name="fijar" checked>Guardar en Mis alimentos</label><p class="error" role="alert"></p><button class="btn pri ancho">Agregar</button></form></section>`);
}

/* ───────────── 13. Acciones ───────────── */
function sumarMcd(n) {
  const l = lunesDe(hoy());
  estado.comidas.mcd[l] = Math.max(0, mcdSemana() + n);
  guardar('comidas'); render();
}
function agregar(comida, a) {
  const { id, fuente, nombre, kcal, p, c: carb, g, sodio } = a;
  comidaDe(hoy())[comida].push({ id, fuente, nombre, kcal, p, c: carb, g, sodio });
  hoja.close(); render();
  if (!guardar('comidas')) return;
  if (fuente === 'mcd') toast(`Agregado: ${a.corto ?? nombre}`, 'Sumar break', () => sumarMcd(1), 7000);
  else toast(`Agregado: ${nombre}`);
}
const ACCIONES = {
  tab(d) { tab = d.tab; history.replaceState(null, '', `#${tab}`); render(); scrollTo(0, 0); },
  ajustes: abrirAjustes,
  cerrar: () => hoja.close(),
  medir: abrirMedir,
  modo(d) { const l = logDe(hoy()); l.mision = { modo: d.modo, hecho: d.modo !== 'descanso' && !!l.mision?.hecho }; guardar('logs'); render(); },
  hecho() { const l = logDe(hoy()); l.mision = { modo: modoDe(estado, hoy()), hecho: !l.mision?.hecho }; guardar('logs'); render(); },
  agua(d) { const l = logDe(hoy()), n = Number(d.n); l.agua = l.agua === n ? n - 1 : n; guardar('logs'); render(); },
  mcd: (d) => sumarMcd(Number(d.n)),
  'abrir-comida': (d) => abrirComida(d.comida),
  sumar(d) { const a = catalogo().find((x) => x.id === d.id); if (a) agregar(d.comida, a); },
  'quitar-comida'(d) {
    const l = comidaDe(hoy())[d.comida], i = Number(d.i), [x] = l.splice(i, 1);
    guardar('comidas'); render();
    toast(`Quitado: ${x.nombre}`, 'Deshacer', () => { l.splice(i, 0, x); guardar('comidas'); render(); });
  },
  'borrar-propio'(d) {
    const l = estado.comidas.propias, i = Number(d.i), [x] = l.splice(i, 1);
    guardar('comidas'); render();
    toast(`Borrado: ${x.nombre}`, 'Deshacer', () => { l.splice(i, 0, x); guardar('comidas'); render(); });
  },
  'borrar-log'(d) {
    const l = estado.logs[d.f], x = l[d.k];
    delete l[d.k]; guardar('logs'); render();
    toast('Registro borrado', 'Deshacer', () => { l[d.k] = x; guardar('logs'); render(); });
  },
  exportar() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'MC103', version: 1, ...estado }, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `mc103-respaldo-${hoy()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  importar: () => $('#archivo').click(),
  async 'borrar-todo'() {
    if (!confirm('¿Borrar todos los datos de MC103 en este teléfono? No se puede deshacer.')) return;
    PARTES.forEach((p) => { localStorage.removeItem(clave(p)); localStorage.removeItem(`${clave(p)}.dañado`); });
    try { await fotosDB.vaciar(); } catch { /* sin fotos */ }
    location.reload();
  }
};
const FORMS = {
  peso(form) {
    const v = leerNum(form.elements.peso.value, 1);
    if (!valido(CAMPOS_CUERPO[0], v)) return mostrarError(form, { campo: form.elements.peso, error: 'Ingresa tu peso en kg, por ejemplo 114,6.' });
    logDe(hoy()).peso = v;
    // Si nunca confirmó su peso inicial, el primer pesaje real pasa a ser el punto de partida.
    if (!estado.perfil.pesoConfirmado) Object.assign(estado.perfil, { pesoInicial: v, pesoConfirmado: true });
    form.elements.peso.value = ''; form.elements.peso.blur();
    if (guardar('logs', 'perfil')) toast(`Peso guardado: ${fmt(v, 1)} kg. Metas recalculadas.`);
    render();
  },
  datos(form) {
    const r = leerDatos(form);
    mostrarError(form, r);
    if (r.error) return;
    if (form.dataset.onboarding || r.est.perfil.pesoInicial !== estado.perfil.pesoInicial) r.est.perfil.pesoConfirmado = true;
    estado = r.est; estado.perfil.onboarding = true;
    if (guardar()) toast('Datos guardados. Metas recalculadas.');
    hoja.close(); render();
  },
  medidas(form) {
    const n = {};
    for (const f of CAMPOS_MEDIDAS) {
      const i = form.elements[`medidas.${f.k}`];
      if (!i.value.trim()) continue;
      const v = leerNum(i.value, 1);
      if (!valido(f, v)) return mostrarError(form, { campo: i, error: `${f.label}: ingresa un número entre ${f.min} y ${f.max}.` });
      n[f.k] = v;
    }
    if (!Object.keys(n).length) return mostrarError(form, { error: 'Completa al menos una medida.' });
    logDe(hoy()).medidas = n;
    if (guardar('logs')) toast('Medidas guardadas.');
    hoja.close(); render();
  },
  alimento(form) {
    const e = form.elements, a = { id: `u${Date.now()}`, fuente: 'propio', nombre: e.nombre.value.trim() };
    if (!a.nombre) return mostrarError(form, { campo: e.nombre, error: 'Escribe un nombre.' });
    for (const k of ['kcal', 'p', 'c', 'g', 'sodio']) {
      const vacio = !e[k].value.trim();
      if (vacio && !e[k].required) { a[k] = null; continue; }
      a[k] = leerNum(e[k].value, k === 'kcal' || k === 'sodio' ? 0 : 1);
      if (!(a[k] >= 0 && a[k] <= 20000)) return mostrarError(form, { campo: e[k], error: 'Revisa este valor: debe ser un número.' });
    }
    if (e.fijar.checked) estado.comidas.propias.push(a);
    agregar(form.dataset.comida, a);
  }
};
async function importar(archivo) {
  try {
    const d = JSON.parse(await archivo.text());
    if (d?.app !== 'MC103') throw new Error('formato');
    if (!confirm('Esto reemplaza los datos actuales de este teléfono por los del respaldo. ¿Continuar?')) return;
    estado = sanear(d);
    if (guardar()) toast('Respaldo restaurado.');
    hoja.close(); render();
  } catch { hoja.close(); toast('Ese archivo no es un respaldo de MC103.'); }
}

/* ───────────── 14. Eventos y arranque ───────────── */
document.addEventListener('click', (ev) => {
  if (ev.target === hoja) return hoja.close();             // toque en el fondo
  const b = ev.target.closest('[data-accion]');
  if (b) ACCIONES[b.dataset.accion]?.(b.dataset);
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); FORMS[ev.target.dataset.form]?.(ev.target); });
document.addEventListener('input', (ev) => {
  const form = ev.target.closest('form[data-form=datos]');
  if (!form) return;
  const r = leerDatos(form);
  if (r.est) $('#previa').innerHTML = previaHTML(r.est);
});
document.addEventListener('change', (ev) => { if (ev.target.id === 'archivo' && ev.target.files[0]) { importar(ev.target.files[0]); ev.target.value = ''; } });
document.addEventListener('pointermove', leerGrafico);
document.addEventListener('pointerdown', leerGrafico);
hoja.addEventListener('close', () => {
  hoja.innerHTML = '';
  if (!estado.perfil.onboarding) { estado.perfil.onboarding = true; guardar('perfil'); render(); }
});
// Cambio de día con la app abierta, y cambios hechos en otra pestaña.
const revisarDia = () => { if (!document.hidden && fechaVista !== hoy()) render(); };
document.addEventListener('visibilitychange', revisarDia);
setInterval(revisarDia, 30000);
addEventListener('storage', (ev) => { if (!ev.key || ev.key.startsWith('mc103.')) { estado = cargar(); render(); } });

render();
if (!estado.perfil.onboarding) abrirOnboarding();
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator) {
  const habia = !!navigator.serviceWorker.controller;
  let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargando) { recargando = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const avisar = (w) => toast('Hay una versión nueva.', 'Actualizar', () => w.postMessage('ACTIVAR'), 0);
    if (reg.waiting && habia) avisar(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) avisar(w); });
    });
  }).catch(() => { /* sin SW la app funciona igual, solo que con conexión */ });
}

/* API de consola para depurar y para los próximos bloques. */
window.MC103 = { get estado() { return estado; }, tmb, grasaNavy, metasPara, metasDia, ritmo, proyeccion, pesoPromedio, proteinaMeta, fotosDB };
