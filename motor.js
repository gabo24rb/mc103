/* MC103 · Motor: fechas, validación, persistencia, cálculo, fases y cumplimiento. Sin interfaz. */
import { COMIDAS } from './data-foods.js';
import { MODOS, SEMANA_BASE, FASES, EJ, SESIONES } from './data-workouts.js';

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
    piso: 1850, protKg: 2, ventana: 7, aguaMl: 3500, vasoMl: 500, mcdMax: 4, suenoH: 7.5
  },
  logs: {},                                   // { fecha: { peso, medidas, mision: { modo, hecho, hora }, agua, sueno } }
  comidas: {
    dias: {}, mcd: {},                        // dias: { fecha: { comida: [registros] } }; mcd: { lunes: cantidad }
    propias: [], cache: [], ajustes: {},      // alimentos y platos propios; resultados externos; correcciones a valores estimados
    favoritos: [], recientes: []
  },
  rutinas: {
    semana: [...SEMANA_BASE],
    registros: {},                            // { fecha: { ejercicio: { tope, s: [{ kg, reps, ok }] } } }
    pesos: {}, cambios: {}                    // peso inicial por ejercicio; { fecha: { original: reemplazo } }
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
  if (esFecha(config.inicio) && esFecha(config.meta) && config.inicio < config.meta) Object.assign(e.config, { inicio: config.inicio, meta: config.meta });

  const campoPeso = CAMPOS_CUERPO[0];
  for (const [f, l] of Object.entries(o('logs'))) {
    if (!esFecha(f) || !esObj(l)) continue;
    const n = {};
    if (valido(campoPeso, l.peso)) n.peso = l.peso;
    if (Number.isInteger(l.agua) && l.agua >= 0) n.agua = l.agua;
    if (esObj(l.mision)) n.mision = { modo: Object.hasOwn(MODOS, l.mision.modo) ? l.mision.modo : null, hecho: l.mision.hecho === true, ...(texto(l.mision.hora, 5) && { hora: texto(l.mision.hora, 5) }) };
    if (typeof l.sueno === 'number' && l.sueno > 0 && l.sueno <= 24) n.sueno = l.sueno;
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
      e.rutinas.registros[f][id] = { tope: numONulo(r.tope) ?? 12, s: r.s.map((x) => ({ kg: numONulo(x?.kg), reps: numONulo(x?.reps), ok: x?.ok === true })) };
    }
  }
  for (const [id, kg] of Object.entries(esObj(rut.pesos) ? rut.pesos : {})) if (Object.hasOwn(EJ, id) && numONulo(kg) !== null) e.rutinas.pesos[id] = kg;
  for (const [f, d] of Object.entries(esObj(rut.cambios) ? rut.cambios : {})) {
    if (esFecha(f) && esObj(d)) e.rutinas.cambios[f] = Object.fromEntries(Object.entries(d).filter(([x, y]) => Object.hasOwn(EJ, x) && Object.hasOwn(EJ, y)));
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
export const pesajes = (est) => Object.keys(est.logs).filter((f) => est.logs[f].peso).sort();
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
export const metasDia = (est, f = hoy()) => metasPara(est, f, MODOS[modoDe(est, f)].tipo);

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
/* Lista plana de ejercicios con su esquema: [{ id, par, series, reps, desc }]. */
export function ejerciciosDe(idSesion, fase, casa = false) {
  const s = SESIONES[idSesion];
  if (s.cardioSolo) return [];
  const base = FASES[fase - 1];
  const una = (id, par, series, desc) => {
    const x = EJ[id], b = x.t === 'c' ? base.c : base.a;
    const reps = x.r ?? (x.t === 'k' ? [10, 12] : casa && fase === 2 ? [12, 15] : casa && fase === 3 ? [15, 20] : b.reps);
    return { id, par, series: series ?? (x.t === 'k' ? 3 : b.series), reps, desc: desc ?? (x.t === 'k' ? 45 : b.desc) };
  };
  if (casa || fase < 3) return s[casa ? 'casa' : `f${fase}`].map((id) => una(id, null));
  return s.f3.flatMap((p, i) => {
    const rondas = EJ[p[0]].t === 'c' ? 4 : 3, L = 'ABCDEF'[i];
    return p.map((id, j) => una(id, `${L}${j + 1}`, rondas, j ? base.c.desc : 0));
  });
}
/* Minutos estimados: 45 s por serie más descansos y 45 s de cambio de máquina. */
export const minutosFuerza = (l) => Math.round(l.reduce((s, x) => s + x.series * (45 + x.desc) + 45, 0) / 60);

/* Sobrecarga progresiva: si la última vez completó todas las series al tope, sube un paso. */
export function sugerencia(est, id, f) {
  const x = EJ[id], reg = est.rutinas.registros;
  const u = Object.keys(reg).filter((d) => d < f && reg[d][id]?.s.some((s) => s.ok)).sort().pop();
  if (!u) return { kg: est.rutinas.pesos[id] ?? x.kg, txt: null };
  const { s, tope } = reg[u][id], ult = s.filter((q) => q.ok), kg = Math.max(...ult.map((q) => q.kg ?? 0));
  const pleno = ult.length === s.length && ult.every((q) => (q.reps ?? 0) >= tope);
  const antes = `El ${fechaCorta(u)}: ${ult.map((q) => `${kg ? `${fmt(q.kg, q.kg % 1 ? 1 : 0)}×` : ''}${q.reps}`).join(', ')}.`;
  if (!pleno) return { kg, txt: `${antes} Repite ${kg ? `${fmt(kg, kg % 1 ? 1 : 0)} kg` : 'igual'} y busca una repetición más.` };
  if (!kg) return { kg, txt: `${antes} Completaste el tope: hazlo más lento o suma una pausa.` };
  const nuevo = x.ayuda ? Math.max(0, kg - x.paso) : kg + x.paso;
  return { kg: nuevo, sube: true, txt: `${antes} ¡Completaste el tope! Prueba ${fmt(nuevo, nuevo % 1 ? 1 : 0)} kg${x.ayuda ? ' de ayuda' : ''}.` };
}

/* ───────────── 8. Cumplimiento diario ───────────── */
export const itemsDia = (est, f) => COMIDAS.flatMap((m) => est.comidas.dias[f]?.[m.id] ?? []);
export function cumplimiento(est, f) {
  const l = est.logs[f] ?? {}, k = est.config, it = itemsDia(est, f), t = totales(it), kcal = metasDia(est, f).kcal, prot = proteinaMeta(est);
  const agua = (l.agua ?? 0) * k.vasoMl, descanso = modoDe(est, f) === 'descanso', hecho = !!l.mision?.hecho;
  const x = [
    // Comer muy poco tampoco cuenta: el rango favorable es 75–105% de la meta.
    { k: 'kcal', n: 'Calorías', v: fmt(t.kcal), pct: t.kcal / kcal, ok: t.kcal >= kcal * 0.75 && t.kcal <= kcal * 1.05, exceso: t.kcal > kcal * 1.05, hay: it.length > 0 },
    { k: 'prot', n: 'Proteína', v: `${fmt(t.p)} g`, pct: t.p / prot, ok: t.p >= prot * 0.9, hay: it.length > 0 },
    { k: 'agua', n: 'Agua', v: `${fmt(agua / 1000, 1)} L`, pct: agua / k.aguaMl, ok: agua >= k.aguaMl, hay: agua > 0 },
    { k: 'entreno', n: 'Entreno', v: descanso ? 'Libre' : hecho ? '✓' : '—', pct: descanso || hecho ? 1 : 0, ok: descanso || hecho, hay: hecho || (descanso && !!l.mision) },
    { k: 'sueno', n: 'Sueño', v: l.sueno ? `${fmt(l.sueno, l.sueno % 1 ? 1 : 0)} h` : '—', pct: (l.sueno ?? 0) / k.suenoH, ok: (l.sueno ?? 0) >= k.suenoH, hay: !!l.sueno }
  ];
  const n = x.filter((i) => i.ok).length, hay = x.some((i) => i.hay), h = hoy();
  return { x, n, hay, tono: f > h ? 'beige' : n >= 4 ? 'verde' : f === h ? 'amarillo' : !hay ? 'beige' : n >= 2 ? 'amarillo' : 'rojo' };
}
