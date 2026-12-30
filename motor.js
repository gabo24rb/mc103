/* MC103 · Motor: fechas, validación, persistencia, cálculo, fases y cumplimiento. Sin interfaz. */
import { CATEGORIAS, COMIDAS, SECCIONES } from './data-foods.js';
import { DISCOS, MODOS, SEMANA_BASE, FASES, EJ, SESIONES, EXIGENTES, enCasa, equipoDe } from './data-workouts.js';

export const NOTA_MAX = 200;

/* ───────────── 1. Fechas (siempre 'AAAA-MM-DD' en hora local) ───────────── */
export const aFecha = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hoy = () => aFecha(new Date());
export const utc = (f) => { const [a, m, d] = f.split('-').map(Number); return Date.UTC(a, m - 1, d); };
export const sumarDias = (f, n) => new Date(utc(f) + n * 864e5).toISOString().slice(0, 10);
export const difDias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const diaSemana = (f) => new Date(utc(f)).getUTCDay();
export const lunesDe = (f) => sumarDias(f, -((diaSemana(f) + 6) % 7));
export const mayor = (a, b) => (a > b ? a : b);
export const esFecha = (f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(utc(f)) && sumarDias(f, 0) === f;
export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const fechaCorta = (f) => `${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1]}`;

/* ───────────── 2. Formato ───────────── */
export const fmt = (n, dec = 0) => new Intl.NumberFormat('es-CL', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }).format(Number(n) || 0);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/* Acepta "115,4" y "115.4"; en campos enteros también "1.850". */
export function leerNum(txt, dec) {
  let s = String(txt).trim().replace(/\s/g, '');
  if (!dec && /^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
  s = s.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

/* ───────────── 3. Campos editables (Ajustes, Onboarding y validación) ───────────── */
export const c = (g, k, label, min, max, dec = 0, extra = {}) => ({ g, k, label, min, max, dec, ...extra });
export const CAMPOS_CUERPO = [
  c('perfil', 'pesoInicial', 'Peso inicial (kg)', 40, 300, 1),
  c('perfil', 'metaKg', 'Kilos a bajar', 0, 100, 1),
  c('perfil', 'edad', 'Edad', 18, 90),
  c('perfil', 'altura', 'Altura (cm)', 130, 230, 1)
];
export const CAMPOS_MEDIDAS = [
  ['pecho', 'Pecho'], ['cintura', 'Cintura'], ['bajo_ombligo', 'Bajo ombligo'], ['cadera', 'Cadera'],
  ['biceps_reposo', 'Bíceps en reposo'], ['muslo', 'Muslo'], ['gemelo', 'Gemelo'], ['cuello', 'Cuello']
].map(([k, l]) => c('medidas', k, `${l} (cm)`, 15, 250, 1));
export const CAMPOS_CONFIG = [
  c('config', 'factorFuerza', 'Factor día Fuerza', 1, 2.5, 2),
  c('config', 'factorCardio', 'Factor día Cardio', 1, 2.5, 2),
  c('config', 'factorDescanso', 'Factor día Descanso', 1, 2.5, 2),
  c('config', 'piso', 'Piso calórico (kcal)', 1500, 4000),
  c('config', 'protKg', 'Proteína (g/kg meta)', 1, 3, 2),
  c('config', 'ventana', 'Días del promedio de peso', 1, 30),
  c('config', 'aguaMl', 'Meta de agua (ml)', 500, 6000),
  c('config', 'vasoMl', 'Vaso o botella (ml)', 100, 2000),
  c('config', 'mcdMax', "Máx. McDonald's/semana", 0, 14),
  c('config', 'suenoH', 'Meta de sueño (horas)', 5, 12, 1)
];
export const TODOS = [...CAMPOS_CUERPO, ...CAMPOS_MEDIDAS, ...CAMPOS_CONFIG];
export const valido = (f, v) => Number.isFinite(v) && v >= f.min && v <= f.max && (f.dec > 0 || Number.isInteger(v));

/* ───────────── 4. Estado y persistencia ───────────── */
export const PARTES = ['perfil', 'config', 'logs', 'comidas', 'rutinas'];
export const clave = (p) => `mc103.${p}`;
export const porDefecto = () => ({
  perfil: {
    sexo: 'm', edad: 23, altura: 182, experiencia: 'Base muscular fuerte (años previos de gym)',
    pesoInicial: 115, metaKg: 20, pesoConfirmado: false, onboarding: false,
    medidas: { pecho: 126, cintura: 119, bajo_ombligo: 116, cadera: 125, biceps_reposo: 33, muslo: 70, gemelo: 50, cuello: 46 }
  },
  config: {
    inicio: '2027-01-01', meta: '2027-04-10', factorFuerza: 1.5, factorCardio: 1.4, factorDescanso: 1.25,
    piso: 1850, protKg: 2, ventana: 7, aguaMl: 3500, vasoMl: 500, mcdMax: 4, suenoH: 7.5,
    habitos: { ocultos: [], propios: [] },    // propios: [{ id, nombre, m, desde }]
    fotos: { cada: 'quincena', ultima: null }, // recordatorio; las imágenes viven solo en IndexedDB
    recordatorios: [['peso', '07:30', -1, 1, true], ['creatina', '09:00', -1, 1, true], ['agua', '16:00', -1, 1, false], ['entreno', '18:00', -1, 1, true], ['comidas', '21:00', -1, 1, true], ['dormir', '23:00', -1, 1, false], ['medidas', '09:00', 0, 1, true], ['foto', '09:15', 0, 2, false], ['respaldo', '20:00', 0, 2, true]].map(([id, h, d, cada, on]) => ({ id, h, d, cada, on })), // d: día 0–6 o −1 diario; cada: semanas
    respaldo: null,                           // última vez que se exportó
    logros: {}                                // { medalla: fecha en que se encendió }
  },
  logs: {},                                   // { fecha: { peso, medidas, mision: { modo, hecho, hora }, agua, sueno, habitos, animo, extra: [{ tipo, min, int, kcal }] } }
  comidas: {
    dias: {}, mcd: {},                        // dias: { fecha: { comida: [registros] } }; mcd: { lunes: cantidad }
    propias: [], cache: [], ajustes: {},      // alimentos y platos propios; resultados externos; correcciones a valores estimados
    favoritos: [], recientes: [],
    compras: []                               // [{ id, nombre, cant, sec, ok }]
  },
  rutinas: {
    semana: [...SEMANA_BASE],
    registros: {},                            // { fecha: { ejercicio: { tope, s: [{ kg, reps, ok }] } } }
    pesos: {}, cambios: {},                   // peso inicial por ejercicio; { fecha: { original: reemplazo } }
    notas: {},                                // { ejercicio: texto fijo, por ejemplo la altura del asiento }
    barras: {},                               // { ejercicio: kg de la barra vacía }
    discos: [...DISCOS],                      // discos que hay en el gimnasio
    preferidos: {},                           // { original: reemplazo } elegido para siempre
    sumados: {}                               // { fecha: [ejercicio] } agregados por gusto ese día
  }
});

export const esObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
export const numONulo = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
export const FUENTES_OK = ['mcd', 'base', 'propio', 'off'];
export const texto = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);
/* Sirve para registros ya sumados (valores totales) y para alimentos guardados (valores por 100 g o por unidad). */
export function sanearAlimento(a) {
  if (!esObj(a) || numONulo(a.kcal) === null) return null;
  const n = { id: String(a.id ?? '').slice(0, 60), fuente: FUENTES_OK.includes(a.fuente) ? a.fuente : 'propio', nombre: texto(a.nombre, 120) ?? 'Alimento',
    kcal: a.kcal, p: numONulo(a.p) ?? 0, c: numONulo(a.c), g: numONulo(a.g), sodio: numONulo(a.sodio) };
  for (const [k, max] of [['cant', 40], ['hora', 5], ['marca', 80]]) if (texto(a[k], max)) n[k] = texto(a[k], max);
  if (a.por === 'g' || a.por === 'u') n.por = a.por;
  if (a.ml === true) n.ml = true;
  if (CATEGORIAS.some(([id]) => id === a.cat)) n.cat = a.cat;
  if (Array.isArray(a.u)) n.u = a.u.filter((x) => Array.isArray(x) && texto(x[0], 40) && x[1] > 0 && x[1] < 10000).map((x) => [texto(x[0], 40), Number(x[1])]);
  if (Array.isArray(a.partes)) n.partes = a.partes.filter((x) => texto(x, 160)).map((x) => texto(x, 160));
  return n;
}
/* Reconstruye un estado confiable desde datos guardados o importados: lo inválido vuelve al valor por defecto. */
export function sanear(crudo) {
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
  // Día del primer pesaje oficial; los anteriores no cuentan para la tendencia.
  if (esFecha(perfil.oficial)) e.perfil.oficial = perfil.oficial;
  if (esFecha(config.inicio) && esFecha(config.meta) && config.inicio < config.meta) Object.assign(e.config, { inicio: config.inicio, meta: config.meta });

  if (esObj(config.habitos)) {
    const { ocultos, propios } = config.habitos;
    if (Array.isArray(ocultos)) e.config.habitos.ocultos = ocultos.filter((x) => typeof x === 'string');
    if (Array.isArray(propios)) e.config.habitos.propios = propios.filter((h) => esObj(h) && texto(h.id, 40) && texto(h.nombre, 60))
      .map((h) => ({ id: texto(h.id, 40), nombre: texto(h.nombre, 60), m: MOMENTOS.some(([x]) => x === h.m) ? h.m : 'tarde', desde: esFecha(h.desde) ? h.desde : '2026-01-01' }));
  }
  if (esObj(config.fotos)) {
    if (['semana', 'quincena', 'no'].includes(config.fotos.cada)) e.config.fotos.cada = config.fotos.cada;
    if (esFecha(config.fotos.ultima)) e.config.fotos.ultima = config.fotos.ultima;
  }
  if (Array.isArray(config.recordatorios)) {
    const hora = (r) => esObj(r) && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.h) && Number.isInteger(r.d) && r.d >= -1 && r.d <= 6, uno = (r) => ({ h: r.h, d: r.d, cada: r.cada === 2 ? 2 : 1, on: r.on === true });
    e.config.recordatorios = [...e.config.recordatorios.map((b) => { const r = config.recordatorios.find((x) => x?.id === b.id); return hora(r) ? { id: b.id, ...uno(r) } : b; }),
      ...config.recordatorios.filter((r) => hora(r) && /^r\d{1,20}$/.test(r.id) && texto(r.n, 60)).map((r) => ({ id: r.id, n: texto(r.n, 60), ...uno(r) }))];
  }
  if (esFecha(config.respaldo)) e.config.respaldo = config.respaldo;
  if (esObj(config.logros)) e.config.logros = Object.fromEntries(Object.entries(config.logros).filter(([, f]) => esFecha(f)));
  const campoPeso = CAMPOS_CUERPO[0];
  for (const [f, l] of Object.entries(o('logs'))) {
    if (!esFecha(f) || !esObj(l)) continue;
    const n = {};
    if (valido(campoPeso, l.peso)) n.peso = l.peso;
    if (Number.isInteger(l.agua) && l.agua >= 0) n.agua = l.agua;
    if (esObj(l.mision)) n.mision = { modo: Object.hasOwn(MODOS, l.mision.modo) ? l.mision.modo : null, hecho: l.mision.hecho === true, ...(texto(l.mision.hora, 5) && { hora: texto(l.mision.hora, 5) }) };
    if (typeof l.sueno === 'number' && l.sueno > 0 && l.sueno <= 24) n.sueno = l.sueno;
    if (esObj(l.habitos)) n.habitos = Object.fromEntries(Object.entries(l.habitos).filter(([, v]) => v === true));
    if (esObj(l.animo)) n.animo = Object.fromEntries(ANIMO.map(([k]) => [k, l.animo[k]]).filter(([, v]) => [1, 2, 3].includes(v)));
    if (Array.isArray(l.extra)) n.extra = l.extra.filter((x) => Object.hasOwn(EXTRAS, x?.tipo) && x.min > 0 && x.min <= 1440 && [1, 2, 3].includes(x.int) && numONulo(x.kcal) !== null && x.kcal <= 5000).map(({ tipo, min, int, kcal }) => ({ tipo, min, int, kcal }));
    if (esObj(l.medidas)) n.medidas = Object.fromEntries(CAMPOS_MEDIDAS.filter((m) => valido(m, l.medidas[m.k])).map((m) => [m.k, l.medidas[m.k]]));
    e.logs[f] = n;
  }
  const com = o('comidas');
  for (const [f, d] of Object.entries(esObj(com.dias) ? com.dias : {})) {
    if (!esFecha(f) || !esObj(d)) continue;
    e.comidas.dias[f] = Object.fromEntries(COMIDAS.map(({ id }) => [id, (Array.isArray(d[id]) ? d[id] : []).map(sanearAlimento).filter(Boolean)]));
  }
  for (const k of ['propias', 'cache', 'recientes']) e.comidas[k] = (Array.isArray(com[k]) ? com[k] : []).map(sanearAlimento).filter(Boolean);
  if (Array.isArray(com.favoritos)) e.comidas.favoritos = com.favoritos.filter((x) => typeof x === 'string');
  if (Array.isArray(com.compras)) e.comidas.compras = com.compras.filter((x) => esObj(x) && texto(x.id, 60) && texto(x.nombre, 80))
    .map((x) => ({ id: texto(x.id, 60), nombre: texto(x.nombre, 80), cant: texto(x.cant, 40) ?? '', sec: SECCIONES.some(([s]) => s === x.sec) ? x.sec : 'otros', ok: x.ok === true }));
  for (const [id, a] of Object.entries(esObj(com.ajustes) ? com.ajustes : {})) {
    const v = sanearAlimento(a);
    if (v) e.comidas.ajustes[id] = { kcal: v.kcal, p: v.p, c: v.c, g: v.g, sodio: v.sodio };
  }
  for (const [f, n] of Object.entries(esObj(com.mcd) ? com.mcd : {})) if (esFecha(f) && Number.isInteger(n) && n >= 0) e.comidas.mcd[f] = n;
  const sem = o('rutinas').semana;
  if (Array.isArray(sem) && sem.length === 7 && sem.every((t) => ['fuerza', 'cardio', 'descanso'].includes(t))) e.rutinas.semana = [...sem];
  const rut = o('rutinas');
  for (const [f, d] of Object.entries(esObj(rut.registros) ? rut.registros : {})) {
    if (!esFecha(f) || !esObj(d)) continue;
    e.rutinas.registros[f] = {};
    for (const [id, r] of Object.entries(d)) if (Object.hasOwn(EJ, id) && Array.isArray(r?.s)) {
      e.rutinas.registros[f][id] = { tope: numONulo(r.tope) ?? 12, s: r.s.map((x) => ({ kg: numONulo(x?.kg), reps: numONulo(x?.reps), ok: x?.ok === true, ...(Number.isInteger(x?.rir) && x.rir >= 0 && x.rir <= 4 ? { rir: x.rir } : {}) })) };
    }
  }
  for (const [id, kg] of Object.entries(esObj(rut.pesos) ? rut.pesos : {})) if (Object.hasOwn(EJ, id) && numONulo(kg) !== null) e.rutinas.pesos[id] = kg;
  for (const [f, d] of Object.entries(esObj(rut.cambios) ? rut.cambios : {})) {
    if (esFecha(f) && esObj(d)) e.rutinas.cambios[f] = Object.fromEntries(Object.entries(d).filter(([x, y]) => Object.hasOwn(EJ, x) && Object.hasOwn(EJ, y)));
  }
  for (const [id, t] of Object.entries(esObj(rut.notas) ? rut.notas : {})) if (Object.hasOwn(EJ, id) && typeof t === 'string' && t.trim()) e.rutinas.notas[id] = t.trim().slice(0, NOTA_MAX);
  for (const [id, kg] of Object.entries(esObj(rut.barras) ? rut.barras : {})) if (Object.hasOwn(EJ, id) && numONulo(kg) !== null && kg >= 0 && kg <= 60) e.rutinas.barras[id] = kg;
  if (Array.isArray(rut.discos)) { const l = DISCOS.filter((d) => rut.discos.includes(d)); if (l.length) e.rutinas.discos = l; }
  for (const [x, y] of Object.entries(esObj(rut.preferidos) ? rut.preferidos : {})) if (Object.hasOwn(EJ, x) && typeof y === 'string' && Object.hasOwn(EJ, y)) e.rutinas.preferidos[x] = y;
  for (const [f, l] of Object.entries(esObj(rut.sumados) ? rut.sumados : {})) {
    if (esFecha(f) && Array.isArray(l)) e.rutinas.sumados[f] = [...new Set(l.filter((x) => typeof x === 'string' && Object.hasOwn(EJ, x)))];
  }
  return e;
}
export function grupo(est, g) { return g === 'medidas' ? est.perfil.medidas : est[g]; }

export function cargar() {
  const crudo = {};
  for (const p of PARTES) {
    let txt = null;
    try { txt = localStorage.getItem(clave(p)); crudo[p] = txt && JSON.parse(txt); }
    catch { try { localStorage.setItem(`${clave(p)}.dañado`, txt); } catch { /* sin almacenamiento */ } }
  }
  return sanear(crudo);
}
/* Escribe las partes indicadas; devuelve false si el teléfono no deja guardar. */
export function guardarEstado(estado, partes) {
  try {
    for (const p of partes.length ? partes : PARTES) localStorage.setItem(clave(p), JSON.stringify(estado[p]));
    return true;
  } catch { return false; }
}

/* ───────────── 5. Fotos privadas (IndexedDB) ───────────── */
export const fotosDB = {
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
export const KCAL_KG = 7700;
export const FACTOR = { fuerza: 'factorFuerza', cardio: 'factorCardio', descanso: 'factorDescanso' };

/* Mifflin-St Jeor. */
export const tmb = ({ sexo, altura, edad }, peso) => 10 * peso + 6.25 * altura - 5 * edad + (sexo === 'f' ? -161 : 5);
/* US Navy en cm. Devuelve null si las medidas no permiten calcular. */
export function grasaNavy({ sexo, altura }, cintura, cuello, cadera) {
  const dif = sexo === 'f' ? cintura + cadera - cuello : cintura - cuello;
  if (!(dif > 0)) return null;
  const den = sexo === 'f'
    ? 1.29579 - 0.35004 * Math.log10(dif) + 0.221 * Math.log10(altura)
    : 1.0324 - 0.19077 * Math.log10(dif) + 0.15456 * Math.log10(altura);
  const v = 495 / den - 450;
  return v > 0 && v < 75 ? v : null;
}
const conPeso = (est) => Object.keys(est.logs).filter((f) => est.logs[f].peso).sort();
/* Los pesajes que cuentan: desde el primero oficial, si ya se marcó. */
export const pesajes = (est) => conPeso(est).filter((f) => !est.perfil.oficial || f >= est.perfil.oficial);
export const pesajesPrevios = (est) => (est.perfil.oficial ? conPeso(est).filter((f) => f < est.perfil.oficial) : []);
export function pesoActual(est, f = hoy()) {
  const u = pesajes(est).filter((x) => x <= f).pop();
  return u ? est.logs[u].peso : est.perfil.pesoInicial;
}
/* Promedio de los pesajes dentro de la ventana; si no hay, el último peso conocido. */
export function pesoPromedio(est, f = hoy()) {
  const desde = sumarDias(f, 1 - est.config.ventana);
  const v = pesajes(est).filter((x) => x >= desde && x <= f).map((x) => est.logs[x].peso);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : pesoActual(est, f);
}
/* ── Peso con tendencia ──
   Recta ponderada de los últimos 28 días (pesa más lo reciente), evaluada en el último pesaje. Suaviza los saltos de agua y sal
   sin quedarse atrás cuando bajas parejo. Con pocos datos la pendiente se frena (FRENO) y el resultado se acerca al promedio. */
const FRENO = 20;
export function tendenciaEn(est, f, ps = pesajes(est)) {
  const l = ps.filter((x) => x <= f), u = l.at(-1);
  if (!u) return null;
  const pts = l.map((x) => [-difDias(x, u), est.logs[x].peso]).filter(([d]) => d > -28).map(([d, v]) => ({ d, v, w: Math.exp(d / 10) }));
  const W = pts.reduce((s, p) => s + p.w, 0), md = pts.reduce((s, p) => s + p.w * p.d, 0) / W, mv = pts.reduce((s, p) => s + p.w * p.v, 0) / W;
  const m = pts.reduce((s, p) => s + p.w * (p.d - md) * (p.v - mv), 0) / (pts.reduce((s, p) => s + p.w * (p.d - md) ** 2, 0) + FRENO);
  return mv - m * md;
}
export const serieTendencia = (est) => { const ps = pesajes(est); return ps.map((f) => ({ f, v: tendenciaEn(est, f, ps) })); };
/* Cambio de la tendencia en los últimos n días; null si aún no hay datos de esa fecha. */
export function cambioTendencia(est, n, f = hoy()) {
  const ps = pesajes(est), antes = sumarDias(f, -n);
  return ps[0] && ps[0] <= antes && ps.some((x) => x > antes && x <= f) ? tendenciaEn(est, f, ps) - tendenciaEn(est, antes, ps) : null;
}
/* La meta total en tramos de unos 2,5 kg: [{ v: peso, f: día en que la tendencia llegó, o null }]. */
export function tramosPeso(est) {
  const { pesoInicial: ini, metaKg } = est.perfil;
  if (!(metaKg > 0)) return [];
  const n = Math.min(10, Math.max(2, Math.round(metaKg / 2.5))), s = serieTendencia(est);
  return Array.from({ length: n }, (_, i) => { const v = Math.round((ini - metaKg * (i + 1) / n) * 10) / 10; return { v, f: s.find((p) => p.v <= v + 1e-9)?.f ?? null }; });
}
export const pesoMeta = (est) => est.perfil.pesoInicial - est.perfil.metaKg;
export const proteinaMeta = (est) => Math.round(pesoMeta(est) * est.config.protKg);
/* Antes del inicio oficial se cuenta desde el inicio (99 días); después, desde hoy. */
export const diasRestantes = (est, f) => Math.max(0, difDias(mayor(f, est.config.inicio), est.config.meta));

export function metasPara(est, f, tipo, peso = pesoPromedio(est, f)) {
  const dias = diasRestantes(est, f);
  const basal = tmb(est.perfil, peso);
  const tdee = basal * est.config[FACTOR[tipo]];
  const deficitReq = dias ? Math.max(0, peso - pesoMeta(est)) * KCAL_KG / dias : 0;
  const teorico = tdee - deficitReq;
  const enPiso = deficitReq > 0 && teorico < est.config.piso;
  const kcal = enPiso ? est.config.piso : teorico;
  return { peso, dias, tmb: basal, tdee, deficitReq, teorico, enPiso, kcal, deficit: tdee - kcal };
}
export const modoPorDefecto = (est, f) => ({ fuerza: 'gym', cardio: 'cardio', descanso: 'descanso' })[est.rutinas.semana[diaSemana(f)]];
export const tipoDia = (est, f) => est.rutinas.semana[diaSemana(f)];
export const modoDe = (est, f) => est.logs[f]?.mision?.modo || modoPorDefecto(est, f);
/* Actividad fuera del plan. met: intensidad suave, media y alta; min: atajos en minutos. */
export const EXTRAS = {
  padel: { n: 'Partido de pádel', corto: 'Pádel', ico: '🎾', met: [4, 5, 6], min: [60, 90, 120] },
  caminata: { n: 'Caminata extra', corto: 'Caminata', ico: '🚶', met: [3, 3.8, 5], min: [20, 30, 45, 60] },
  turno: { n: 'Turno muy movido', corto: 'Turno', ico: '💼', met: [1.6, 2, 2.5], min: [120, 240, 360, 480] }
};
/* Gasto neto: descuenta 1 MET, porque el reposo ya está contado en la meta del día. */
export const kcalExtra = (est, f, tipo, min, int) => Math.round((EXTRAS[tipo].met[int - 1] - 1) * pesoPromedio(est, f) * min / 300) * 5;
export const extraDia = (est, f) => (est.logs[f]?.extra ?? []).reduce((n, x) => n + x.kcal, 0);
/* base = meta sin actividad extra; kcal = meta del día con el bonus sumado (el déficit no cambia). */
export function metasDia(est, f = hoy()) {
  const m = metasPara(est, f, MODOS[modoDe(est, f)].tipo), extra = extraDia(est, f);
  return { ...m, extra, base: m.kcal, kcal: m.kcal + extra, tdee: m.tdee + extra };
}

/* ── Gasto real ──
   Lo que comiste en promedio menos la energía que explica tu cambio de peso, en los últimos 28 días.
   Se combina con la fórmula según cuánta certeza dan los pesajes: con pocos datos manda la fórmula y con más, tus registros.
   No cuentan los días con muy poca comida anotada, porque suelen estar incompletos, ni la comida posterior al último pesaje. */
export const GASTO = { dias: 14, pesajes: 6, comidas: 10, cobertura: 0.6 };
export function gastoReal(est, f = hoy()) {
  const ps = pesajes(est).filter((x) => x > sumarDias(f, -28) && x <= f), a = ps[0], z = ps.at(-1), dias = a ? difDias(a, z) : 0, minimo = est.config.piso * 0.6;
  const lista = Array.from({ length: dias }, (_, i) => sumarDias(a, i)), com = lista.map((x) => totales(itemsDia(est, x)).kcal), buenas = com.filter((k) => k >= minimo), cortos = com.filter((k) => k > 0 && k < minimo).length;
  const base = { listo: false, dias, pesajes: ps.length, comidas: buenas.length, cortos };
  if (dias < GASTO.dias || ps.length < GASTO.pesajes || buenas.length < GASTO.comidas || buenas.length / dias < GASTO.cobertura) return base;
  const come = buenas.reduce((s, k) => s + k, 0) / buenas.length, formula = lista.reduce((s, x) => s + metasDia(est, x).tdee, 0) / dias;
  const pts = ps.map((x) => [difDias(a, x), est.logs[x].peso]), mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length, sxx = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const m = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx, ruido = Math.max(0.5, Math.sqrt(pts.reduce((s, p) => s + (p[1] - my - m * (p[0] - mx)) ** 2, 0) / (pts.length - 2)));
  const medido = come - m * KCAL_KG, vm = (ruido * KCAL_KG) ** 2 / sxx, vf = 400 ** 2, w = vf / (vf + vm);
  return { ...base, listo: true, come, formula, medido, peso: w, kgSem: m * 7, gasto: medido * w + formula * (1 - w), margen: Math.max(100, Math.round(1.5 * Math.sqrt(vm * vf / (vm + vf)) / 50) * 50) };
}
/* Peso estimado en una fecha comiendo kcal al día; el gasto baja unas 14 kcal por kilo perdido. */
export function pesoComiendo(peso, gasto, kcal, dias) {
  for (let i = 0; i < dias; i++) { const d = (gasto - kcal) / KCAL_KG; peso -= d; gasto -= 14 * d; }
  return peso;
}

/* g/semana requeridos y g/semana estimados con el piso, según la semana tipo. */
export function ritmo(est, f = hoy()) {
  const dias = est.rutinas.semana.map((t) => metasPara(est, f, t));
  const gramos = (k) => dias.reduce((s, d) => s + d[k], 0) / KCAL_KG * 1000;
  return { requerido: gramos('deficitReq'), estimado: gramos('deficit') };
}
/* Simula día a día (TMB baja con el peso) hasta la fecha meta. */
export function proyeccion(est, f = hoy()) {
  let peso = pesoPromedio(est, f);
  let dia = mayor(f, est.config.inicio);
  const puntos = [{ f: dia, peso }];
  while (dia < est.config.meta) {
    const m = metasPara(est, dia, est.rutinas.semana[diaSemana(dia)], peso);
    puntos.at(-1).kcal = m.kcal;
    peso -= m.deficit / KCAL_KG;
    dia = sumarDias(dia, 1);
    puntos.push({ f: dia, peso });
  }
  return puntos;
}
/* Peso de la línea recta meta en una fecha. */
export function pesoIdeal(est, f) {
  const t = difDias(est.config.inicio, f) / difDias(est.config.inicio, est.config.meta);
  return est.perfil.pesoInicial - est.perfil.metaKg * Math.min(1, Math.max(0, t));
}
/* Última medida registrada de cada zona; si no hay registro, la inicial. */
export function medidasActuales(est) {
  return Object.keys(est.logs).sort().reduce((m, f) => ({ ...m, ...est.logs[f].medidas }), { ...est.perfil.medidas });
}
/* Las medidas se piden una vez por semana: vuelven a aparecer 7 días después de la última y quedan hasta anotarlas. */
export function ultimaMedida(est, f = hoy()) {
  return Object.keys(est.logs).filter((d) => d <= f && est.logs[d].medidas && Object.keys(est.logs[d].medidas).length).sort().pop() ?? null;
}
export const medidasPendientes = (est, f = hoy()) => difDias(ultimaMedida(est, f) ?? fases(est)[0].desde, f) >= 7;
export function grasas(est) {
  const m = medidasActuales(est);
  return { m, cintura: grasaNavy(est.perfil, m.cintura, m.cuello, m.cadera), ombligo: grasaNavy(est.perfil, m.bajo_ombligo, m.cuello, m.cadera) };
}
export function totales(items) {
  const t = { kcal: 0, p: 0, c: 0, g: 0, sodio: 0 };
  for (const i of items) for (const k in t) t[k] += i[k] ?? 0;
  return t;
}


/* ───────────── 7. Fases, semanas y sesiones ───────────── */
/* Fases en proporción 28 / 35 / 36 días sobre un plan de 99; la fase 1 incluye la semana de prueba. */
export function fases(est) {
  const { inicio, meta } = est.config, total = difDias(inicio, meta);
  const f1 = sumarDias(inicio, Math.round(total * 28 / 99) - 1), f2 = sumarDias(inicio, Math.round(total * 63 / 99) - 1);
  const rangos = [[sumarDias(inicio, -4), f1], [sumarDias(f1, 1), f2], [sumarDias(f2, 1), meta]];
  return FASES.map((x, i) => ({ ...x, desde: rangos[i][0], hasta: rangos[i][1] }));
}
export const faseDe = (est, f) => { const l = fases(est); return l.find((x) => f <= x.hasta) ?? l[2]; };

/* S1…Sn: terminan en domingo; la primera absorbe los días sueltos del inicio. */
export function semanas(est) {
  const { inicio, meta } = est.config, l = [];
  let d = inicio;
  while (d <= meta) {
    let h = sumarDias(lunesDe(d), 6);
    if (!l.length && difDias(d, h) < 6) h = sumarDias(h, 7);
    if (h > meta) h = meta;
    l.push({ n: l.length + 1, desde: d, hasta: h });
    d = sumarDias(h, 1);
  }
  return l;
}
const FUERZA = Object.entries(SESIONES).filter(([, s]) => !s.cardioSolo).map(([id]) => id);
const deDia = (n) => Object.keys(SESIONES).find((id) => SESIONES[id].dia === n);
export function sesionDe(est, f, modo = modoDe(est, f)) {
  if (modo === 'descanso') return null;
  const n = diaSemana(f), propia = deDia(n);
  if (modo === 'cardio') return SESIONES[propia].cardioSolo ? propia : 'cardio-mie';
  if (!SESIONES[propia].cardioSolo) return propia;
  // Fuerza en un día de cardio: se adelanta la próxima sesión de la semana.
  for (let i = 1; i < 7; i++) { const x = deDia((n + i) % 7); if (FUERZA.includes(x)) return x; }
  return FUERZA[0];
}
/* Series, repeticiones y descanso sugeridos para un ejercicio en una fase. */
export function esquemaEj(id, fase, casa = !!EJ[id].casa, par = null, series = undefined, desc = undefined) {
  const x = EJ[id], base = FASES[fase - 1], b = x.t === 'c' ? base.c : base.a;
  const reps = x.r ?? (x.t === 'k' ? [10, 12] : casa && fase === 2 ? [12, 15] : casa && fase === 3 ? [15, 20] : b.reps);
  return { id, par, series: series ?? (x.t === 'k' ? 3 : b.series), reps, desc: desc ?? (x.t === 'k' ? 45 : b.desc) };
}
/* Lista plana de ejercicios con su esquema: [{ id, par, series, reps, desc }]. */
export function ejerciciosDe(idSesion, fase, casa = false) {
  const s = SESIONES[idSesion];
  if (s.cardioSolo) return [];
  const base = FASES[fase - 1], una = (id, par, series, desc) => esquemaEj(id, fase, casa, par, series, desc);
  if (casa || fase < 3) return s[casa ? 'casa' : `f${fase}`].map((id) => una(id, null));
  return s.f3.flatMap((p, i) => {
    const rondas = EJ[p[0]].t === 'c' ? 4 : 3, L = 'ABCDEF'[i];
    return p.map((id, j) => una(id, `${L}${j + 1}`, rondas, j ? base.c.desc : 0));
  });
}
/* ── Tres opciones por ejercicio ──
   Cada lugar de la sesión tiene el original y dos alternativas de la misma zona, idealmente con otro implemento.
   Ningún ejercicio se repite entre los tríos de un mismo día. */
const ZONAS = [['cuad', /cuádriceps/i], ['aductor', /aductor/i], ['femoral', /femoral/i], ['gluteo', /glúteo/i], ['gemelo', /gemelo/i], ['pecho', /pecho/i], ['dorsal', /dorsal/i], ['espalda', /^espalda/i], ['lateral', /hombro lateral/i], ['posterior', /posterior/i], ['hombro', /hombro/i], ['trapecio', /trapecio/i], ['biceps', /bíceps/i], ['triceps', /tríceps/i], ['core', /core|oblicuo/i]];
const zonaDe = (m) => ZONAS.find(([, re]) => re.test(m))[0];
const CERCA = { aductor: ['gluteo'], gluteo: ['aductor', 'femoral'], femoral: ['gluteo'], dorsal: ['espalda'], espalda: ['dorsal'], hombro: ['lateral'], lateral: ['hombro'] };
const memoTrios = new Map();
/* Número fijo entre 0 y 1 según el texto: varía las opciones entre días, pero siempre da lo mismo para la misma sesión. */
const azar = (t) => { let h = 7; for (const c of t) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return (Math.imul(h ^ (h >>> 15), 2654435761) >>> 0) / 4294967296; };
export function opcionesDe(l) {
  const k = l.map((x) => x.id).join();
  if (memoTrios.has(k)) return memoTrios.get(k);
  const casa = l.some((x) => EJ[x.id].casa), usados = new Set(l.map((x) => x.id)), r = Object.fromEntries(l.map((x) => [x.id, [x.id]]));
  const nota = (id, orig) => {
    const a = EJ[id], b = EJ[orig], za = zonaDe(a.m), zb = zonaDe(b.m), eq = r[orig].map((q) => equipoDe(q).k);
    if (za !== zb && !CERCA[zb]?.includes(za)) return -1;
    return (za === zb ? 6 : 0) + (a.m === b.m ? 2 : 0) + (b.alt.includes(id) ? 1 : 0) + azar(id + k) * 2.5 - (EXIGENTES.has(id) ? 4 : 0) + (a.t === b.t ? 1 : 0) + (eq.includes(equipoDe(id).k) ? 0 : 3) + (!casa && r[orig].length === 2 && a.kg === 0 ? -0.5 : 0);
  };
  for (let v = 0; v < 2; v++) for (const { id: orig } of l) {
    let mejor = null, max = 0;
    for (const id of Object.keys(EJ)) {
      if (usados.has(id) || (EJ[orig].t === 'k') !== (EJ[id].t === 'k') || (casa ? !enCasa(id) : EJ[id].casa)) continue;
      const n = nota(id, orig);
      if (n > max) { max = n; mejor = id; }
    }
    if (mejor) { usados.add(mejor); r[orig].push(mejor); }
  }
  memoTrios.set(k, r);
  return r;
}
/* Ejercicio que se usa en un lugar de la sesión: el elegido ese día, el preferido o el original. */
export function elegido(est, f, orig, l = []) {
  const dia = est.rutinas.cambios[f]?.[orig], pref = f >= hoy() || est.rutinas.registros[f]?.[est.rutinas.preferidos[orig]] ? est.rutinas.preferidos[orig] : null;
  return dia ?? (pref && !l.some((x) => x.id === pref) ? pref : orig);
}
/* La sesión tal como se hará: cada ejercicio con el reemplazo elegido y sus repeticiones propias. */
export function sesionElegida(est, f) {
  const sid = sesionDe(est, f), l = sid ? ejerciciosDe(sid, faseDe(est, f).n, modoDe(est, f) === 'casa') : [];
  return l.map((x) => { const id = elegido(est, f, x.id, l); return { ...x, id, orig: x.id, reps: repsDe(x, id) }; });
}
/* Un reemplazo puede medirse distinto (segundos o reps) que el ejercicio original. */
export const repsDe = (slot, id) => (id === slot.id ? slot.reps : EJ[id].r ?? (EJ[id].t === 'k' ? [10, 12] : EJ[slot.id].r || EJ[slot.id].t === 'k' ? [10, 12] : slot.reps));
/* Minutos estimados: 45 s por serie más descansos y 45 s de cambio de máquina. */
export const minutosFuerza = (l) => Math.round(l.reduce((s, x) => s + x.series * (45 + x.desc) + 45, 0) / 60);

/* Sobrecarga progresiva: si la última vez completó todas las series al tope, sube un paso. */
/* Qué ejercicios se cargan con discos y cómo: kg de la barra vacía y lados donde se cargan. */
export function cargaDe(est, id) {
  const k = equipoDe(id).k, conDiscos = ['barra', 'smith'].includes(k) || /^(prensa|hack|remo_t|gem_prensa)/.test(id);
  if (!conDiscos || !EJ[id].kg) return null;
  return { barra: est.rutinas.barras[id] ?? (k !== 'barra' || id === 'remo_t' ? 0 : EJ[id].kg <= 20 ? 10 : 20), lados: id === 'remo_t' ? 1 : 2, fija: k !== 'barra' || id === 'remo_t' };
}
/* Menor cantidad de discos por lado para llegar al total. Si no se puede exacto, entrega los totales posibles más cercanos. */
export function calcularDiscos(total, barra, discos, lados = 2) {
  if (!(total >= barra)) return { exacto: false, por: [], menor: null, mayor: barra };
  const U = 4, meta = Math.round((total - barra) / lados * U * 1e6) / 1e6, tope = Math.ceil(meta) + 25 * U, d = discos.map((x) => Math.round(x * U)), n = Array(tope + 1).fill(Infinity), ult = Array(tope + 1).fill(0);
  n[0] = 0;
  for (let i = 1; i <= tope; i++) for (const x of d) if (x <= i && n[i - x] + 1 < n[i]) { n[i] = n[i - x] + 1; ult[i] = x; }
  const armar = (i) => { const l = []; for (; i > 0; i -= ult[i]) l.push(ult[i] / U); return l.sort((a, b) => b - a); }, kg = (i) => barra + i / U * lados;
  if (Number.isInteger(meta) && n[meta] < Infinity) return { exacto: true, por: armar(meta), menor: total, mayor: total };
  let a = Math.floor(meta), b = Math.ceil(meta);
  while (a > 0 && n[a] === Infinity) a--;
  while (b <= tope && n[b] === Infinity) b++;
  return { exacto: false, por: [], menor: kg(a), mayor: b <= tope ? kg(b) : null };
}
export function sugerencia(est, id, f) {
  const x = EJ[id], reg = est.rutinas.registros;
  const u = Object.keys(reg).filter((d) => d < f && reg[d][id]?.s.some((s) => s.ok)).sort().pop();
  if (!u) return { kg: est.rutinas.pesos[id] ?? x.kg, txt: null };
  const { s, tope } = reg[u][id], ult = s.filter((q) => q.ok), kg = Math.max(...ult.map((q) => q.kg ?? 0));
  const pleno = ult.length === s.length && ult.every((q) => (q.reps ?? 0) >= tope);
  const rir = ult.map((q) => q.rir).filter((q) => q !== undefined), sobra = rir.length ? Math.min(...rir) : null;
  const antes = `El ${fechaCorta(u)}: ${ult.map((q) => `${kg ? `${fmt(q.kg, q.kg % 1 ? 1 : 0)}×` : ''}${q.reps}`).join(', ')}.`;
  if (!pleno && sobra >= 3) return { kg, txt: `${antes} Te quedaban ${sobra} repeticiones o más: haz más por serie antes de subir el peso.` };
  if (!pleno) return { kg, txt: `${antes} Repite ${kg ? `${fmt(kg, kg % 1 ? 1 : 0)} kg` : 'igual'} y busca una repetición más.` };
  if (!kg) return { kg, txt: `${antes} Completaste el tope: hazlo más lento o suma una pausa.` };
  const nuevo = x.ayuda ? Math.max(0, kg - x.paso) : kg + x.paso;
  return { kg: nuevo, sube: true, txt: `${antes} ¡Completaste el tope! Prueba ${fmt(nuevo, nuevo % 1 ? 1 : 0)} kg${x.ayuda ? ' de ayuda' : ''}.${sobra === 0 ? ` Fue al límite, así que si no te sale, repite ${fmt(kg, kg % 1 ? 1 : 0)} kg.` : ''}` };
}

/* ── Récords ──
   La mejor serie es la de más kilos y, con los mismos kilos, la de más repeticiones o segundos.
   En ejercicios con ayuda es al revés: menos kilos de ayuda es mejor. Solo cuentan series marcadas como hechas. */
export const mejorQue = (id, a, b) => { const d = ((a.kg ?? 0) - (b.kg ?? 0)) * (EJ[id].ayuda ? -1 : 1); return d > 0 || (d === 0 && a.reps > b.reps); };
export function historial(est, id) {
  const reg = est.rutinas.registros;
  return Object.keys(reg).filter((f) => reg[f][id]).sort().map((f) => {
    const s = reg[f][id].s.filter((q) => q.ok && q.reps > 0).map((q) => ({ kg: q.kg ?? 0, reps: q.reps, ...(q.rir === undefined ? {} : { rir: q.rir }) }));
    return s.length ? { f, s, mejor: s.reduce((m, q) => (mejorQue(id, q, m) ? q : m)) } : null;
  }).filter(Boolean);
}
/* La primera sesión es el punto de partida; desde ahí, cada mejora es un récord. */
export function record(est, id) {
  const h = historial(est, id);
  if (!h.length) return null;
  let mejor = h[0].mejor, f = h[0].f;
  const hitos = [];
  for (const x of h.slice(1)) if (mejorQue(id, x.mejor, mejor)) { hitos.push({ f: x.f, antes: mejor, serie: x.mejor }); mejor = x.mejor; f = x.f; }
  return { id, h, mejor, f, hitos, inicio: h[0].mejor };
}
export const records = (est) => [...new Set(Object.values(est.rutinas.registros).flatMap((d) => Object.keys(d)))].map((id) => record(est, id)).filter(Boolean);
export const serieTxt = (id, s) => { const x = EJ[id], r = `${fmt(s.reps)}${x.seg ? ' s' : ''}`; return s.kg || x.ayuda ? `${fmt(s.kg, s.kg % 1 ? 1 : 0)} kg${x.ayuda ? ' de ayuda' : ''} × ${r}` : `${r}${x.seg ? '' : s.reps === 1 ? ' repetición' : ' repeticiones'}`; };

/* ───────────── 8. Cumplimiento diario ───────────── */
export const itemsDia = (est, f) => COMIDAS.flatMap((m) => est.comidas.dias[f]?.[m.id] ?? []);
export function cumplimiento(est, f) {
  const l = est.logs[f] ?? {}, k = est.config, it = itemsDia(est, f), t = totales(it), { kcal, base } = metasDia(est, f), prot = proteinaMeta(est);
  const agua = (l.agua ?? 0) * k.vasoMl, descanso = modoDe(est, f) === 'descanso', hecho = !!l.mision?.hecho;
  const x = [
    // Comer muy poco tampoco cuenta: el rango favorable es 75–105% de la meta.
    { k: 'kcal', n: 'Calorías', v: fmt(t.kcal), pct: t.kcal / kcal, ok: t.kcal >= base * 0.75 && t.kcal <= kcal * 1.05, exceso: t.kcal > kcal * 1.05, hay: it.length > 0 },
    { k: 'prot', n: 'Proteína', v: `${fmt(t.p)} g`, pct: t.p / prot, ok: t.p >= prot * 0.9, hay: it.length > 0 },
    { k: 'agua', n: 'Agua', v: `${fmt(agua / 1000, 1)} L`, pct: agua / k.aguaMl, ok: agua >= k.aguaMl, hay: agua > 0 },
    { k: 'entreno', n: 'Entreno', v: descanso ? 'Libre' : hecho ? '✓' : '—', pct: descanso || hecho ? 1 : 0, ok: descanso || hecho, hay: hecho || (descanso && !!l.mision) },
    { k: 'sueno', n: 'Sueño', v: l.sueno ? `${fmt(l.sueno, l.sueno % 1 ? 1 : 0)} h` : '—', pct: (l.sueno ?? 0) / k.suenoH, ok: (l.sueno ?? 0) >= Math.min(7, k.suenoH), hay: !!l.sueno }
  ];
  const n = x.filter((i) => i.ok).length, hay = x.some((i) => i.hay), h = hoy();
  return { x, n, hay, tono: f > h ? 'beige' : n >= 4 ? 'verde' : f === h ? 'amarillo' : !hay ? 'beige' : n >= 2 ? 'amarillo' : 'rojo' };
}

/* ───────────── 9. Hábitos, checklist y racha ───────────── */
export const MOMENTOS = [['manana', 'Mañana', '🌅'], ['tarde', 'Tarde', '☀️'], ['noche', 'Noche', '🌙']];
export const ANIMO = [['energia', 'Energía', ['Baja', 'Media', 'Alta']], ['hambre', 'Hambre', ['Poca', 'Normal', 'Mucha']], ['animo', 'Ánimo', ['Bajo', 'Bien', 'Genial']]];
/* auto = se cumple solo con lo que registras; opcional = no baja tu porcentaje;
   alta = día desde el que cuenta, para no bajar el avance de los días anteriores. */
export const HABITOS = [
  { id: 'peso', m: 'manana', nombre: 'Pesarse en ayunas', auto: true },
  { id: 'medidas', m: 'manana', nombre: 'Medidas corporales de la semana', auto: true, opcional: true, semanal: true },
  { id: 'agua1', m: 'manana', nombre: 'Primera botella de agua', auto: true },
  { id: 'creatina', m: 'manana', nombre: 'Creatina diaria', sub: '3 a 5 g con agua, a la hora que te acomode', alta: '2026-12-29' },
  { id: 'mcd', m: 'manana', nombre: "Decidir si hoy toca break McDonald's" },
  { id: 'rutina', m: 'manana', nombre: 'Revisar la rutina del día' },
  { id: 'almuerzo', m: 'tarde', nombre: 'Almuerzo registrado', auto: true },
  { id: 'agua2', m: 'tarde', nombre: 'Mitad de la meta de agua', auto: true },
  { id: 'entreno', m: 'tarde', nombre: 'Entreno Gymathius o cardio', auto: true },
  { id: 'padel', m: 'tarde', nombre: 'Partido de pádel', opcional: true },
  { id: 'once', m: 'tarde', nombre: 'Once registrada', auto: true },
  { id: 'sinliq', m: 'tarde', nombre: 'Solo agua o bebidas sin azúcar' },
  { id: 'prot', m: 'noche', nombre: 'Proteína objetivo cumplida', auto: true },
  { id: 'kcal', m: 'noche', nombre: 'Calorías dentro del margen', auto: true },
  { id: 'movilidad', m: 'noche', nombre: 'Movilidad o estiramiento, 5–10 min' },
  { id: 'sueno', m: 'noche', nombre: 'Dormir 7–8 horas', auto: true },
  { id: 'bolso', m: 'noche', nombre: 'Botella y bolso listos para mañana' }
];
/* Los hábitos de la app más los propios. Si alguien ya creó el suyo de creatina, no se duplica. */
export function habitosDe(k) {
  const mia = k.habitos.propios.some((h) => /creatina/i.test(h.nombre));
  return [...HABITOS.filter((h) => h.id !== 'creatina' || !mia), ...k.habitos.propios];
}
export function checklist(est, f) {
  const l = est.logs[f] ?? {}, k = est.config, { x } = cumplimiento(est, f), dia = est.comidas.dias[f] ?? {}, ml = (l.agua ?? 0) * k.vasoMl, t = totales(itemsDia(est, f));
  const litros = (n) => `${fmt(n / 1000, n % 100 ? 2 : 1)} L`, kcalDe = (id) => (dia[id]?.length ? `${fmt(totales(dia[id]).kcal)} kcal` : 'Sin registro');
  const auto = {
    peso: [!!l.peso, false, l.peso ? `${fmt(l.peso, 1)} kg` : 'Sin registro'],
    medidas: [!!l.medidas, false, l.medidas ? 'Listas por esta semana' : 'Una vez a la semana, no baja tu porcentaje'],
    agua1: [ml >= 500, ml > 0, `${litros(ml)} de 0,5 L`],
    almuerzo: [!!dia.almuerzo?.length, false, kcalDe('almuerzo')],
    agua2: [ml >= k.aguaMl / 2, ml > 0, `${litros(ml)} de ${litros(k.aguaMl / 2)}`],
    entreno: [x[3].ok, movimiento(est, f).pct > 0, modoDe(est, f) === 'descanso' ? 'Descanso total' : SESIONES[sesionDe(est, f)].nombre],
    once: [!!dia.once?.length, false, kcalDe('once')],
    prot: [x[1].ok, x[1].hay, `${fmt(t.p)} de ${fmt(proteinaMeta(est))} g`],
    kcal: [x[0].ok, x[0].hay && !x[0].exceso, `${fmt(t.kcal)} de ${fmt(metasDia(est, f).kcal)} kcal`],
    sueno: [x[4].ok, x[4].hay, l.sueno ? `${fmt(l.sueno, l.sueno % 1 ? 1 : 0)} h registradas` : 'La noche anterior']
  };
  const { ocultos } = k.habitos;
  const lista = habitosDe(k).filter((h) => (!h.semanal || l.medidas || l.habitos?.medidas || (f === hoy() && medidasPendientes(est, f))) && (h.desde ?? h.alta ?? f) <= f && !ocultos.includes(h.id)).map((h) => {
    // Todo se puede marcar a mano, aunque no se haya anotado el dato.
    if (h.auto && !auto[h.id][0] && l.habitos?.[h.id]) return { ...h, ok: true, manual: true, curso: false, sub: `Marcado a mano · ${auto[h.id][2]}` };
    const [ok, curso, sub] = h.auto ? auto[h.id] : [!!l.habitos?.[h.id], false, h.opcional ? 'Opcional, no baja tu porcentaje' : h.sub ?? ''];
    return { ...h, ok, manual: !h.auto, curso, sub };
  });
  const base = lista.filter((h) => !h.opcional), n = base.filter((h) => h.ok).length;
  return { lista, n, total: base.length, pct: base.length ? n / base.length : 0 };
}
/* Días seguidos con 80% o más. El día de hoy suma si ya llegó, y no corta la racha si aún no. */
export const META_RACHA = 0.8;
export function racha(est) {
  let f = hoy(), n = 0;
  if (!conDatos(est, f)) f = sumarDias(f, -1);
  while (conDatos(est, f)) { n++; f = sumarDias(f, -1); }
  return n;
}

/* ───────────── 10. Movimiento, volumen muscular, macros y semáforo ───────────── */
const seriesHechas = (est, f) => Object.values(est.rutinas.registros[f] ?? {}).reduce((n, r) => n + r.s.filter((s) => s.ok).length, 0);
const planDe = (est, f) => { const s = sesionDe(est, f); return s ? ejerciciosDe(s, faseDe(est, f).n, modoDe(est, f) === 'casa') : []; };
/* Avance del entreno: las series pesan 80% y el cardio 20%; marcar la misión lo completa. */
export function movimiento(est, f) {
  const l = est.logs[f] ?? {}, modo = modoDe(est, f), cardio = !!l.habitos?.cardio, hecho = !!l.mision?.hecho;
  if (modo === 'descanso') return { pct: 1, txt: 'Descanso', hechas: 0, plan: 0, cardio, hecho };
  const plan = planDe(est, f).reduce((n, x) => n + x.series, 0), hechas = seriesHechas(est, f);
  if (hecho) return { pct: 1, txt: 'Completado', hechas, plan, cardio: true, hecho };
  if (!plan) return { pct: cardio ? 1 : 0, txt: cardio ? 'Cardio hecho' : 'Cardio pendiente', hechas, plan, cardio, hecho };
  return { pct: Math.min(1, hechas / plan) * 0.8 + (cardio ? 0.2 : 0), txt: `${hechas}/${plan} series`, hechas, plan, cardio, hecho };
}
export const SECTORES = [['Pierna', /cuádriceps|glúteo|femoral|gemelo|aductor/i], ['Espalda', /dorsal|espalda|trapecio/i], ['Pecho', /pecho/i], ['Hombros', /hombro/i], ['Brazos', /bíceps|tríceps/i], ['Core', /core|oblicuo/i]];
export const sector = (id) => SECTORES.find(([, re]) => re.test(EJ[id].m))[0];
/* Series registradas y planificadas por sector en la semana que parte en `lunes`. */
/* ── Resumen semanal ──
   Los promedios usan días ya terminados y con dato; hoy todavía está en curso. Entrenos, series, McDonald's y récords sí incluyen hoy.
   En comida no cuentan los días con muy poco anotado, igual que en el gasto real. */
export function resumenSemana(est, lunes, h = hoy()) {
  const k = est.config, l = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i)).filter((f) => f <= h), cerrados = l.filter((f) => f < h);
  const prom = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
  const con = cerrados.filter((f) => itemsDia(est, f).length), dias = con.map((f) => ({ f, ...totales(itemsDia(est, f)) })).filter((d) => d.kcal >= k.piso * 0.6);
  const entreno = (f) => modoDe(est, f) !== 'descanso' && (!!est.logs[f]?.mision?.hecho || Object.values(est.rutinas.registros[f] ?? {}).some((r) => r.s.some((s) => s.ok)));
  const ps = pesajes(est), pesos = ps.filter((f) => l.includes(f)), fin = pesos.at(-1), antes = sumarDias(lunes, -1);
  const agua = cerrados.map((f) => est.logs[f]?.agua ?? 0).filter(Boolean), sueno = l.map((f) => est.logs[f]?.sueno ?? 0).filter(Boolean), v = volumen(est, lunes);
  return {
    lunes, cerrados: cerrados.length, comida: dias.length, cortos: con.length - dias.length,
    kcal: prom(dias.map((d) => d.kcal)), meta: prom(dias.map((d) => metasDia(est, d.f).kcal)), base: prom(dias.map((d) => metasDia(est, d.f).base)),
    prot: prom(dias.map((d) => d.p)), protMeta: proteinaMeta(est), agua: agua.length ? prom(agua) * k.vasoMl / 1000 : null, sueno: prom(sueno),
    entrenos: l.filter(entreno).length, series: v.reduce((n, x) => n + x.hechas, 0), mcd: est.comidas.mcd[lunes] ?? 0,
    pesajes: pesos.length, tendencia: fin ? tendenciaEn(est, fin, ps) : null, cambio: fin && ps[0] <= antes ? tendenciaEn(est, fin, ps) - tendenciaEn(est, antes, ps) : null,
    records: records(est).filter((x) => x.hitos.some((y) => y.f >= lunes && y.f <= l.at(-1))).map((x) => ({ id: x.id, serie: x.hitos.filter((y) => y.f <= l.at(-1)).at(-1).serie })),
    hay: l.some((f) => conDatos(est, f))
  };
}
/* Un solo foco para la semana que viene. Comer de menos va primero; nunca propone recortar por debajo del piso. */
export function focoSemana(est, s) {
  const k = est.config;
  if (s.comida >= 3 && s.kcal < s.base * 0.75) return ['Come un poco más', `Promediaste ${fmt(s.kcal)} kcal, muy por debajo de tu meta. Así pierdes músculo y energía: acércate a ${fmt(s.base)}.`];
  if (s.sueno !== null && s.sueno < 6.5) return ['Duerme un poco más', `Promediaste ${fmt(s.sueno, 1)} horas. Dormir mejor baja el hambre y ayuda a recuperar.`];
  if (s.comida >= 3 && s.prot < s.protMeta * 0.85) return ['Sube la proteína', `Te faltaron unos ${fmt(s.protMeta - s.prot)} g al día. Un batido o una porción más de pollo casi lo cubre.`];
  if (s.entrenos < 3) return ['Suma un entreno', 'Si hay poco tiempo, el Plan B de casa también cuenta.'];
  if (s.comida >= 3 && s.kcal > s.meta * 1.05) return ['Ajusta las porciones', `Estuviste unas ${fmt(s.kcal - s.meta)} kcal al día sobre tu meta. Parte por bebidas, salsas y picoteo.`];
  if (s.mcd > k.mcdMax) return ["Menos McDonald's", `Fueron ${s.mcd} y tu máximo es ${k.mcdMax}. Vuelve a tu plan normal, sin compensar.`];
  if (s.agua !== null && s.agua < k.aguaMl / 1000 * 0.8) return ['Toma más agua', `Promediaste ${fmt(s.agua, 1)} L de ${fmt(k.aguaMl / 1000, 1)}.`];
  if (s.pesajes < 3) return ['Pésate 3 veces', 'Con 3 pesajes o más tu tendencia es más confiable.'];
  if (s.comida < 4) return ['Anota más comidas', 'Con 4 días o más por semana tu promedio y tu gasto real son más confiables.'];
  return ['Repite esta semana', 'Vas bien. Lo mejor que puedes hacer es mantenerlo.'];
}
export function volumen(est, lunes) {
  const v = Object.fromEntries(SECTORES.map(([n]) => [n, { n, hechas: 0, plan: 0 }]));
  for (let i = 0; i < 7; i++) {
    const f = sumarDias(lunes, i);
    for (const x of planDe(est, f)) v[sector(x.id)].plan += x.series;
    for (const [id, r] of Object.entries(est.rutinas.registros[f] ?? {})) v[sector(id)].hechas += r.s.filter((s) => s.ok).length;
  }
  return Object.values(v);
}
/* Objetivo de macros: proteína fija, 30% de las kcal en grasas y el resto en carbohidratos. */
export function metasMacros(est, f) {
  const kcal = metasDia(est, f).kcal, p = proteinaMeta(est), g = kcal * 0.3 / 9;
  return { p, g: Math.round(g), c: Math.max(0, Math.round((kcal - p * 4 - g * 9) / 4)) };
}
/* kcal y proteína por 100 g; null si solo se conoce el valor por porción. */
function por100(a) {
  if (a.por === 'g') return a;
  const g = a.u?.[0]?.[1];
  return g ? { kcal: a.kcal * 100 / g, p: a.p * 100 / g } : null;
}
const cuotaProt = (a) => (a.kcal > 0 ? a.p * 4 / a.kcal : 0);
export function semaforo(a) {
  const d = por100(a), q = cuotaProt(a);
  if (d ? d.kcal <= 60 : a.kcal <= 40) return 'verde';
  if (q >= 0.32 && (!d || d.kcal <= 250 || q >= 0.7)) return 'verde';
  return (d ? d.kcal >= 300 : a.kcal >= 300 && q < 0.3) ? 'rojo' : 'amarillo';
}
export const altaProteina = (a) => { const d = por100(a); return cuotaProt(a) >= 0.32 && (d ? d.p >= 8 : a.p >= 20); };
export const bajaKcal = (a) => { const d = por100(a); return d ? d.kcal <= 100 : a.kcal <= 150; };

/* ───────────── 11. Tendencia real, ajuste suave, fotos y medallas ───────────── */
export const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLarga = (f) => `${Number(f.slice(8))} de ${MESES_L[Number(f.slice(5, 7)) - 1]} de ${f.slice(0, 4)}`;

/* Recta de mínimos cuadrados sobre los pesajes de 14 días; si no alcanzan, de 28. */
export const TENDENCIA = { pesajes: 4, dias: 7 };
export function tendencia(est, f = hoy()) {
  const de = (n) => pesajes(est).filter((x) => x > sumarDias(f, -n) && x <= f);
  const sirve = (l) => l.length >= TENDENCIA.pesajes && difDias(l[0], l.at(-1)) >= TENDENCIA.dias;
  const ventana = [14, 28].find((n) => sirve(de(n)));
  if (!ventana) { const l = de(14); return { lista: false, n: l.length, dias: l.length ? difDias(l[0], l.at(-1)) : 0 }; }
  const pts = de(ventana).map((x) => [difDias(f, x), est.logs[x].peso]), n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  const m = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const peso = my - m * mx, falta = peso - pesoMeta(est), r = { lista: true, n, ventana, kgSem: m * 7, peso };
  if (falta <= 0) return { ...r, estado: 'lograda' };
  const dias = m < 0 ? Math.ceil(falta / -m) : Infinity;
  // Menos de 70 g por semana, o más de 2 años, no da una fecha útil.
  if (m * 7 > -0.07 || dias > 730) return { ...r, estado: 'estable' };
  const fecha = sumarDias(f, dias);
  return { ...r, estado: 'fecha', fecha, dif: difDias(est.config.meta, fecha), enMeta: f < est.config.meta ? peso + m * difDias(f, est.config.meta) : null };
}

/* Exceso del día repartido con suavidad: máximo 150 kcal menos por día, nunca bajo el piso y sin intentar compensarlo todo. */
export function ajusteSuave(est, f = hoy()) {
  const meta = metasDia(est, f).kcal, exceso = Math.round(totales(itemsDia(est, f)).kcal - meta);
  if (exceso <= meta * 0.05) return { exceso, dias: [], total: 0 };
  const n = exceso > 600 ? 4 : 3, cuota = Math.min(150, exceso / n), caminata = kcalExtra(est, f, 'caminata', 20, 1);
  const dias = Array.from({ length: n }, (_, i) => {
    const d = sumarDias(f, i + 1), base = metasPara(est, d, tipoDia(est, d)).kcal;
    const baja = Math.floor(Math.max(0, Math.min(cuota, base - est.config.piso)) / 10) * 10;
    return { f: d, kcal: base - baja, baja, camina: cuota - baja >= 20 };
  });
  return { exceso, dias, total: Math.min(exceso, dias.reduce((s, d) => s + d.baja + (d.camina ? caminata : 0), 0)) };
}

/* Próximo domingo en que toca foto; null si el recordatorio está apagado. */
export function proximaFoto(est, f = hoy()) {
  const { cada, ultima } = est.config.fotos;
  if (cada === 'no') return null;
  return sumarDias(lunesDe(ultima ? sumarDias(ultima, cada === 'semana' ? 4 : 11) : f), 6);
}

/* Un día cuenta si tiene cualquier registro: comida, peso, agua, hábitos, series o lo que sea. */
const conDatos = (est, f) => itemsDia(est, f).length > 0 || seriesHechas(est, f) > 0 || Object.entries(est.logs[f] ?? {}).some(([k, v]) => (k === 'mision' ? v.hecho : typeof v === 'object' && v ? Object.keys(v).length > 0 : !!v));
export function mejorRacha(est) {
  let mejor = 0, n = 0, previo = null;
  for (const f of [...new Set([...Object.keys(est.logs), ...Object.keys(est.comidas.dias), ...Object.keys(est.rutinas.registros)])].filter((x) => x <= hoy()).sort()) {
    n = conDatos(est, f) ? (previo === sumarDias(f, -1) ? n + 1 : 1) : 0;
    previo = f; mejor = Math.max(mejor, n);
  }
  return mejor;
}
/* Medallas calculadas siempre desde los registros: [{ id, ico, n, d, v, meta, u, ok }]. */
export function medallas(est) {
  const h = hoy(), reg = [...new Set([...Object.keys(est.logs), ...Object.keys(est.comidas.dias), ...Object.keys(est.rutinas.registros)])].filter((f) => f <= h && conDatos(est, f)).sort();
  const max = est.config.mcdMax, cuenta = (l, k) => l.reduce((o, f) => { o[k(f)] = (o[k(f)] ?? 0) + 1; return o; }, {});
  // Semana bajo control: ya terminó, tiene algún registro y no pasó el máximo.
  const conComida = cuenta(reg, lunesDe), enControl = ([l]) => (est.comidas.mcd[l] ?? 0) <= max;
  const cerrada = Object.entries(conComida).some((x) => sumarDias(x[0], 6) < h && enControl(x));
  const pesos = pesajes(est).filter((f) => f <= h).map((f) => est.logs[f].peso), baja = pesos.length ? Math.max(0, est.perfil.pesoInicial - Math.min(...pesos)) : 0;
  // Mes cerrado: mes calendario terminado con registros en 80% de sus días.
  const largo = (m) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate(), meses = cuenta(reg, (f) => f.slice(0, 7)), pide = (m) => Math.ceil(largo(m) * 0.8);
  const mes = h.slice(0, 7), mesOk = Object.entries(meses).some(([m, n]) => m < mes && n >= pide(m));
  const x = (id, ico, n, d, v, meta, u, ok = v >= meta) => ({ id, ico, n, d, v: ok ? meta : Math.min(v, meta), meta, u, ok });
  return [
    x('semana', '🌱', 'Primera semana', '7 días con registros', reg.length, 7, 'días'),
    x('entrenos', '💪', '10 entrenos', 'Marca 10 entrenamientos completos', Object.keys(est.logs).filter((f) => est.logs[f].mision?.hecho).length, 10, 'entrenos'),
    x('mcd', '🍔', `${max}/${max} McDonald's bajo control`, `Cierra una semana con máximo ${max} breaks`, (est.comidas.mcd[lunesDe(h)] ?? 0) > max ? 0 : conComida[lunesDe(h)] ? difDias(lunesDe(h), h) + 1 : 0, 7, 'días', cerrada),
    x('racha', '🔥', 'Racha 7 días', 'Anota algo 7 días seguidos', mejorRacha(est), 7, 'días'),
    x('kilos', '⚖️', 'Primeros −5 kg', 'Baja 5 kg desde tu peso inicial', Math.round(baja * 10) / 10, 5, 'kg'),
    x('mes', '🗓️', 'Mes cerrado', 'Termina un mes con registros en 80% de sus días', meses[mes] ?? 0, pide(mes), 'días', mesOk)
  ];
}
