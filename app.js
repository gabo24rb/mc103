/* MC103 · Interfaz: vistas, acciones, buscador y arranque. Los datos viven solo en este dispositivo. */
import { ALIMENTOS, CATEGORIAS, COMBOS, COMIDAS, EJEMPLOS } from './data-foods.js';
import { CALENTAMIENTO, CARDIO_CASA, EJ, ESTIRAMIENTO, MODOS, REGLAS, SESIONES } from './data-workouts.js';
import {
  CAMPOS_CONFIG, CAMPOS_CUERPO, CAMPOS_MEDIDAS, DIAS, MESES, PARTES, TODOS, cargar, clave, cumplimiento, diaSemana, difDias,
  ejerciciosDe, esFecha, esc, faseDe, fases, fechaCorta, fmt, fotosDB, grasaNavy, grasas, grupo, guardarEstado, hoy, itemsDia,
  leerNum, lunesDe, mayor, medidasActuales, metasDia, metasPara, minutosFuerza, modoDe, pesajes, pesoActual, pesoIdeal, pesoMeta,
  pesoPromedio, proteinaMeta, proyeccion, ritmo, sanear, semanas, sesionDe, sugerencia, sumarDias, tipoDia, tmb, totales, valido
} from './motor.js';
import { barra, cajita, chip, datos, esfera, grafico, leerGrafico, pildoras, punto } from './esquemas.js';

/* ───────────── 1. Estado de la app ───────────── */
let estado = cargar();
const SUBS = {
  hoy: [['resumen', 'Resumen'], ['checklist', 'Checklist']],
  rutina: [['hoy', 'Hoy'], ['semana', 'Semana'], ['fases', 'Fases'], ['planb', 'Plan B']],
  comida: [['registro', 'Registro'], ['buscar', 'Buscar'], ['mcd', "McDonald's"], ['guia', 'Guía']],
  plan: [['mensual', 'Mensual'], ['semanal', 'Semanal'], ['diario', 'Diario']],
  progreso: [['diario', 'Diario'], ['semanal', 'Semanal'], ['mensual', 'Mensual'], ['medidas', 'Medidas']]
};
const TITULOS = { hoy: 'Hoy', rutina: 'Rutina', comida: 'Comida', plan: 'Plan', progreso: 'Progreso' };
const comidaPorHora = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? 'desayuno' : h >= 11 && h < 17 ? 'almuerzo' : 'once'; };
const ui = {
  tab: 'hoy', sub: Object.fromEntries(Object.entries(SUBS).map(([k, v]) => [k, v[0][0]])),
  comida: comidaPorHora(), abiertos: new Set([`com-${comidaPorHora()}`]), fase: null, diaRutina: null, sesionB: null,
  semana: null, lunes: null, dia: null, progLunes: null, mes: null, q: '', off: { msg: '', res: [] }
};
{
  const [t, s] = location.hash.slice(1).split('/');
  if (SUBS[t]) { ui.tab = t; if (SUBS[t].some(([id]) => id === s)) ui.sub[t] = s; }
}
let fechaVista = hoy();

const $ = (s, r = document) => r.querySelector(s);
function guardar(...partes) {
  const ok = guardarEstado(estado, partes);
  if (!ok) { hoja.close(); toast('No se pudo guardar: revisa el espacio o el modo incógnito.'); }
  return ok;
}
const logDe = (f) => (estado.logs[f] ??= {});
const comidaDe = (f) => (estado.comidas.dias[f] ??= Object.fromEntries(COMIDAS.map((m) => [m.id, []])));
const itemsDe = (f, m) => estado.comidas.dias[f]?.[m] ?? [];
const mcdSemana = () => estado.comidas.mcd[lunesDe(hoy())] ?? 0;
const horaAhora = () => new Date().toTimeString().slice(0, 5);
const kg = (n) => fmt(n, n % 1 ? 1 : 0);
const pct = (v) => (v === null ? '—' : `${fmt(v, 1)}%`);
const gsem = (g) => `${fmt(Math.abs(Math.round(g / 10) * 10))} g/semana`;
const macros = (a) => [`${fmt(a.kcal)} kcal`, `${fmt(a.p, a.p % 1 ? 1 : 0)}g P`, a.c != null && `${fmt(a.c, a.c % 1 ? 1 : 0)}g C`, a.g != null && `${fmt(a.g, a.g % 1 ? 1 : 0)}g G`].filter(Boolean).join(' · ');
const abierto = (k) => (ui.abiertos.has(k) ? ' open' : '');

/* ───────────── 2. Alimentos: catálogo, porciones y macros ───────────── */
const conAjuste = (a) => (estado.comidas.ajustes[a.id] ? { ...a, ...estado.comidas.ajustes[a.id], ajustado: true } : a);
/* Lo guardado por la versión anterior no trae `por`: sus valores son por porción. */
const normal = (a) => ({ ...a, por: a.por ?? 'u', u: a.u ?? [] });
const catalogo = () => [...estado.comidas.propias.map(normal), ...COMBOS, ...ALIMENTOS.map(conAjuste), ...estado.comidas.cache.map(normal)];
const buscarId = (id) => catalogo().find((a) => a.id === id);
const sinTilde = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* modo 'g' (gramos) o índice de medida casera ('0', '1'…); 'u' = unidad de productos por porción. */
function calcular(a, modo, n) {
  const gu = a.u?.[0]?.[1], g = modo === 'g' ? n : modo === 'u' ? null : n * (a.u?.[modo]?.[1] ?? 0);
  const k = a.por === 'g' ? g / 100 : modo === 'u' ? n : g / gu;
  const r = (v, d = 1) => (v == null ? null : Math.round(v * k * d) / d);
  const uni = a.ml ? 'ml' : 'g', fr = n === 0.5 ? '½' : kg(n);
  const cant = modo === 'g' ? `${kg(n)} ${uni}` : modo === 'u' ? `${fr} ${n > 1 ? 'porciones' : 'porción'}` : `${fr} ${a.u[modo][0]} (${kg(g)} ${uni})`;
  return { id: a.id, fuente: a.fuente, nombre: a.marca ? `${a.nombre} (${a.marca})` : a.nombre, kcal: r(a.kcal), p: r(a.p, 10) ?? 0, c: r(a.c, 10), g: r(a.g, 10), sodio: r(a.sodio), cant };
}
const porcionBase = (a) => (a.por === 'u' ? calcular(a, 'u', 1) : a.u?.length ? calcular(a, 0, 1) : calcular(a, 'g', 100));
const sumarItems = (its) => { const t = totales(its); return { kcal: Math.round(t.kcal), p: Math.round(t.p * 10) / 10, c: Math.round(t.c * 10) / 10, g: Math.round(t.g * 10) / 10, sodio: Math.round(t.sodio) }; };
function itemEjemplo(x) {
  const its = x.items.map(([id, g]) => calcular(conAjuste(ALIMENTOS.find((a) => a.id === id)), 'g', g));
  return { id: x.id, fuente: 'base', nombre: x.nombre, cant: '1 plato', ...sumarItems(its), partes: its.map((i) => `${i.nombre} ${i.cant}`) };
}

/* ───────────── 3. Piezas compartidas ───────────── */
const ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/></svg>';
const etiquetas = (a) => [a.estado && chip(a.estado, a.estado === 'Crudo' ? 'rojo' : 'verde'), a.ajustado ? chip('Editado', 'verde') : a.est && chip('Estimado', 'amarillo'), a.partes && chip('Plato'), a.fuente === 'off' && chip('Open Food Facts')].filter(Boolean).join(' ');
function filaAlimento(a) {
  const fav = estado.comidas.favoritos.includes(a.id), base = a.por === 'g' ? `por 100 ${a.ml ? 'ml' : 'g'}` : 'por porción';
  return `<li><button type="button" class="alimento" data-accion="porcion" data-id="${esc(a.id)}">${esc(a.nombre)}${a.marca ? ` <span class="suave">${esc(a.marca)}</span>` : ''}<small class="num">${macros(a)} ${base}</small>${etiquetas(a)}</button>
    <button type="button" class="estrella" data-accion="favorito" data-id="${esc(a.id)}" aria-pressed="${fav}" aria-label="Favorito: ${esc(a.nombre)}">${ESTRELLA}</button></li>`;
}
const selectorComida = () => `<div><p class="suave" style="margin-bottom:6px">Sumar a</p>${pildoras(COMIDAS.map((m) => [m.id, m.nombre]), ui.comida, 'sel-comida', 'arena')}</div>`;
function tonoKcal(t, m) { return t > m * 1.05 ? 'rojo' : t >= m * 0.75 ? 'verde' : 'amarillo'; }
function esferasMacros(tam = 104) {
  const t = totales(itemsDia(estado, hoy())), m = Math.round(metasDia(estado).kcal), p = proteinaMeta(estado), rk = m - t.kcal, rp = Math.round(p - t.p);
  return `<div class="trio">${esfera({ pct: t.kcal / m, valor: fmt(Math.abs(rk)), etiqueta: rk < 0 ? 'kcal de más' : 'kcal quedan', sub: `de ${fmt(m)}`, tono: tonoKcal(t.kcal, m), tam })}
    ${esfera({ pct: t.p / p, valor: rp > 0 ? `${fmt(rp)} g` : '✓', etiqueta: rp > 0 ? 'proteína falta' : 'proteína', sub: `de ${fmt(p)} g`, tono: rp > p * 0.1 ? 'amarillo' : 'verde', tam })}</div>`;
}
function avisoPiso() {
  const f = hoy(), m = metasDia(estado, f), k = estado.config;
  if (f >= k.meta) return '<p class="nota amarillo"><b>Llegaste a la fecha meta.</b> Las calorías pasan a mantención. Define una nueva fecha en Ajustes si quieres seguir.</p>';
  if (!m.enPiso) return '';
  const r = ritmo(estado, f), fin = proyeccion(estado, f).at(-1).peso;
  return `<p class="nota amarillo"><b>Piso de seguridad: ${fmt(m.kcal)} kcal.</b> La meta pediría ${fmt(m.teorico)} (${gsem(r.requerido)}). Con el piso ${r.estimado > 0 ? 'bajarías' : 'subirías'} unos <b>${gsem(r.estimado)}</b> y llegarías con cerca de <b>${fmt(fin, 1)} kg</b>.</p>`;
}
const leyendaTonos = (l) => `<p class="leyenda-tonos">${l.map(([t, n]) => `<span class="${t}"><i></i>${n}</span>`).join('')}</p>`;
const formPeso = () => {
  const reg = estado.logs[hoy()]?.peso;
  return `<form data-form="peso" novalidate><label for="peso-hoy" class="fila"><h2>Peso de hoy</h2><span class="suave num">${reg ? `Registrado: ${fmt(reg, 1)} kg` : 'En ayunas'}</span></label>
    <div class="linea"><input id="peso-hoy" name="peso" inputmode="decimal" autocomplete="off" placeholder="${fmt(pesoActual(estado), 1)} kg"><button class="btn pri">${reg ? 'Actualizar' : 'Guardar'}</button></div><p class="error" role="alert"></p></form>`;
};
const nombreSesion = (f) => { const s = sesionDe(estado, f); return s ? SESIONES[s] : { nombre: 'Descanso total', foco: 'Sin sesión' }; };

/* ───────────── 4. Rutina: tarjetas de ejercicio y cronómetro ───────────── */
const crono = { id: null, total: 0, resto: 0, fin: 0, corre: false };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.ceil(s % 60) % 60).padStart(2, '0')}`;
const restoCrono = () => (crono.corre ? Math.max(0, Math.ceil((crono.fin - Date.now()) / 1000)) : crono.resto);
function esferaCrono(id, total) {
  const mio = crono.id === id, t = mio ? crono.total : total, r = mio ? restoCrono() : total;
  return esfera({ pct: r / t, valor: mmss(r), etiqueta: mio && crono.corre ? 'corriendo' : !r ? 'terminado' : mio && r < t ? 'en pausa' : 'listo', tono: r ? 'amarillo' : 'verde', tam: 104 });
}
const bloqueCrono = (id, total) => `<div class="crono"><div data-crono="${id}" data-total="${total}">${esferaCrono(id, total)}</div><div class="botones">
  <button type="button" class="btn amarillo chico" data-accion="crono" data-id="${id}" data-t="${total}" data-que="toggle">${crono.id === id && crono.corre ? 'Pausa' : 'Iniciar'}</button>
  <button type="button" class="btn chico" data-accion="crono" data-id="${id}" data-t="${total}" data-que="cero">Reiniciar</button>
  <button type="button" class="btn chico" data-accion="crono" data-id="${id}" data-t="${total}" data-que="mas">+15 s</button></div></div>`;
let relojCrono;
function pintarCrono() {
  document.querySelectorAll('[data-crono]').forEach((el) => {
    el.innerHTML = esferaCrono(el.dataset.crono, Number(el.dataset.total));
    const b = el.parentElement.querySelector('[data-que=toggle]');
    b.textContent = crono.id === el.dataset.crono && crono.corre ? 'Pausa' : 'Iniciar';
  });
}
function latido() {
  if (crono.corre && restoCrono() === 0) {
    Object.assign(crono, { corre: false, resto: 0 });
    clearInterval(relojCrono);
    navigator.vibrate?.([180, 90, 180]);
    toast('Tiempo cumplido. ¡A la siguiente!');
  }
  pintarCrono();
}
function partirCrono(id, total, segundos = total) {
  Object.assign(crono, { id, total, fin: Date.now() + segundos * 1000, corre: true });
  clearInterval(relojCrono);
  relojCrono = setInterval(latido, 250);
  pintarCrono();
}
const reemplazo = (id) => estado.rutinas.cambios[hoy()]?.[id] ?? id;
const repsTxt = (x, [a, b]) => `${a}–${b}${x.seg ? ' s' : ''}${x.lado ? ' por lado' : ''}`;

function tarjetaEj(slot, i, indice) {
  const id = reemplazo(slot.id), x = EJ[id], f = hoy(), reg = estado.rutinas.registros[f]?.[id], sug = sugerencia(estado, id, f);
  // Un reemplazo puede medirse distinto (segundos o reps) que el ejercicio original.
  const reps = id === slot.id ? slot.reps : x.r ?? (x.t === 'k' ? [10, 12] : slot.reps);
  const hechas = reg?.s.filter((s) => s.ok).length ?? 0, k = `ej-${slot.id}`;
  return `<details class="tarjeta acordeon ej" data-k="${k}"${abierto(k)}><summary><span>${slot.par ? `<span class="par">${slot.par}</span>` : ''}${chip(x.m, x.t === 'c' ? 'rojo' : x.t === 'k' ? 'verde' : 'beige')}<br>${indice}. ${x.n}
      <small class="num">${slot.series} × ${repsTxt(x, reps)} · ${slot.desc ? `descanso ${slot.desc} s` : 'sin descanso, pasa al par'}</small></span>${chip(`${hechas}/${slot.series}`, hechas >= slot.series ? 'verde' : hechas ? 'amarillo' : 'beige')}</summary>
    <div class="cuerpo">
      ${sug.txt ? `<p class="nota ${sug.sube ? 'verde' : 'beige'}" style="margin-bottom:12px">${sug.txt}</p>` : ''}
      <label class="campo" style="margin-bottom:12px">${x.ayuda ? 'Ayuda inicial (kg)' : 'Peso inicial (kg)'}<input data-peso="${id}" inputmode="decimal" autocomplete="off" value="${String(estado.rutinas.pesos[id] ?? x.kg).replace('.', ',')}"></label>
      <div class="series"><div class="serie cab"><span>Serie</span><span>${x.ayuda ? 'kg de ayuda' : 'kg'}</span><span>${x.seg ? 'segundos' : 'reps'}</span><span>Hecha</span></div>
      ${Array.from({ length: slot.series }, (_, n) => { const s = reg?.s[n], q = datos({ ej: id, n, series: slot.series, tope: reps[1], desc: slot.desc });
        return `<div class="serie"><b>${n + 1}</b><input${q} data-c="kg" inputmode="decimal" autocomplete="off" aria-label="Kilos, serie ${n + 1}" value="${s?.kg != null ? String(s.kg).replace('.', ',') : ''}" placeholder="${kg(sug.kg)}"><input${q} data-c="reps" inputmode="numeric" autocomplete="off" aria-label="${x.seg ? 'Segundos' : 'Repeticiones'}, serie ${n + 1}" value="${s?.reps ?? ''}" placeholder="${reps[0]}"><button type="button" class="btn" data-accion="serie"${q} aria-pressed="${!!s?.ok}" aria-label="Serie ${n + 1} hecha">✓</button></div>`; }).join('')}</div>
      ${slot.desc ? `<div class="sep">${bloqueCrono(slot.id, slot.desc)}</div>` : ''}
      <div class="sep"><h3>¿Cómo se hace?</h3><ul class="como">${x.tips.map((t) => `<li>${t}</li>`).join('')}<li class="mal"><b>Error común:</b> ${x.err}</li></ul></div>
      <button type="button" class="btn ancho mt" data-accion="cambiar" data-id="${slot.id}">Cambiar ejercicio</button>
    </div></details>`;
}
function esquemaBloques(sid, lista, casa) {
  const s = SESIONES[sid];
  const b = s.cardioSolo ? s.bloques : [['Calentar', 5], ['Fuerza', minutosFuerza(lista)], ['Cardio', s.cardio.min], ['Estirar', 5]];
  const total = b.reduce((n, x) => n + x[1], 0), tonos = ['amarillo', s.cardioSolo ? 'verde' : 'rojo', 'verde', 'beige'];
  return `<section class="tarjeta"><ol class="bloques">${b.map(([n, m], i) => `<li class="${tonos[i]}"><b class="num">${m}'</b>${n}</li>`).join('')}</ol>
    <p class="suave c mt num">Sesión de ${total} min${s.cardioSolo || casa ? '' : ` + ${REGLAS.trasladoMin} de traslado = ${total + REGLAS.trasladoMin} de ${REGLAS.topeMin} min`}</p></section>`;
}
const pasoLibre = (id, n, d, min) => { const k = `paso-${id}`; return `<details class="tarjeta acordeon" data-k="${k}"${abierto(k)}><summary><span>${n}<small class="suave num" style="display:block;font-weight:500">${min} min</small></span></summary><div class="cuerpo"><p style="margin-bottom:12px">${d}</p>${bloqueCrono(id, min * 60)}</div></details>`; };
function sesionInteractiva(sid, casa) {
  const s = SESIONES[sid], fase = faseDe(estado, hoy()), l = ejerciciosDe(sid, fase.n, casa);
  if (s.cardioSolo) return `${esquemaBloques(sid, l, casa)}${s.pasos.map((p) => pasoLibre(p.id, p.n, p.d, p.min)).join('')}
    ${s.chequeo ? `<section class="tarjeta"><h2>Chequeo semanal</h2><p class="suave">Mismo día, en ayunas y con la cinta sin apretar.</p><div class="botones mt"><button type="button" class="btn pri" data-accion="ir" data-tab="hoy" data-sub="checklist">Pesarme</button><button type="button" class="btn pri" data-accion="medir">Medirme</button></div></section>` : ''}`;
  return `${esquemaBloques(sid, l, casa)}<p class="nota amarillo"><b>Calentamiento.</b> ${CALENTAMIENTO}</p>
    ${!casa && fase.n === 3 ? '<p class="nota beige"><b>Superseries:</b> haz una serie de A1, pasa directo a A2 y ahí descansas. Repite hasta completar las rondas.</p>' : ''}
    ${l.map((x, i) => tarjetaEj(x, i, i + 1)).join('')}
    ${pasoLibre('cardio', casa ? 'Cardio en casa o calle' : 'Cardio final', casa ? CARDIO_CASA : s.cardio.f[fase.n - 1], s.cardio.min)}
    <p class="nota beige"><b>Estiramiento.</b> ${ESTIRAMIENTO}</p>`;
}
const botonHecho = () => { const h = !!estado.logs[hoy()]?.mision?.hecho; return `<button type="button" class="btn ancho pri" data-accion="hecho" aria-pressed="${h}">${h ? '✓ Entrenamiento completado' : 'Marcar entrenamiento completado'}</button>`; };
const selectorModo = () => pildoras(['gym', 'casa', 'cardio'].map((m) => [m, { gym: 'Gymathius', casa: 'Plan B', cardio: 'Cardio' }[m]]), modoDe(estado, hoy()), 'modo');
const listaPlan = (l) => `<ul class="lista">${l.map((s) => `<li><span>${s.par ? `<span class="par">${s.par}</span>` : ''}${EJ[s.id].n}<small>${EJ[s.id].m}</small></span><span class="suave num">${s.series} × ${repsTxt(EJ[s.id], s.reps)}</span></li>`).join('')}</ul>`;
function resumenSesion(sid, fase) {
  const s = SESIONES[sid];
  if (s.cardioSolo) return `<h2>${s.nombre}</h2><p class="suave">${s.foco}</p><ul class="lista">${s.pasos.map((p) => `<li><span>${p.n}</span><span class="suave num">${p.min} min</span></li>`).join('')}</ul>`;
  const l = ejerciciosDe(sid, fase), t = minutosFuerza(l) + 10 + s.cardio.min;
  return `<h2>${s.nombre}</h2><p class="suave">${s.foco}</p>${listaPlan(l)}<p class="mt"><b>Cardio ${s.cardio.min} min:</b> ${s.cardio.f[fase - 1]}</p><p class="suave num">Sesión de ${t} min.</p>`;
}

/* ───────────── 5. Vistas ───────────── */
const semanaDe = (lunes) => Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
const L7 = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const navega = (accion, texto, atras, adelante) => `<div class="navega"><button type="button" class="btn" style="padding:0" data-accion="${accion}" data-n="-1" aria-label="Anterior"${atras ? '' : ' disabled'}>‹</button><b>${texto}</b><button type="button" class="btn" style="padding:0" data-accion="${accion}" data-n="1" aria-label="Siguiente"${adelante ? '' : ' disabled'}>›</button></div>`;
const inicioVista = () => { const l = Object.keys({ ...estado.logs, ...estado.comidas.dias }).sort()[0] ?? hoy(), p = fases(estado)[0].desde; return l < p ? l : p; };
/* kcal y tipo de un día pasado, de hoy o proyectado. */
function planDia(f, pr) {
  if (f <= hoy()) return metasDia(estado, f).kcal;
  return pr.find((p) => p.f === f)?.kcal ?? metasPara(estado, f, tipoDia(estado, f)).kcal;
}
const promPeso = (desde, hasta) => { const v = pesajes(estado).filter((f) => f >= desde && f <= hasta).map((f) => estado.logs[f].peso); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

const VISTAS = {
  /* ── Hoy ── */
  'hoy/resumen'() {
    const f = hoy(), k = estado.config, dias = difDias(f, k.meta), act = pesoActual(estado), ini = estado.perfil.pesoInicial, meta = estado.perfil.metaKg, bajado = ini - act, falta = act - pesoMeta(estado);
    const t = totales(itemsDia(estado, f)), m = Math.round(metasDia(estado).kcal), p = proteinaMeta(estado), n = mcdSemana(), agua = (estado.logs[f]?.agua ?? 0) * k.vasoMl, s = nombreSesion(f), hecho = !!estado.logs[f]?.mision?.hecho, g = grasas(estado);
    return `<section class="orbita" aria-label="Resumen del día"><svg viewBox="0 0 362 372" preserveAspectRatio="none" aria-hidden="true"><path d="M54 54L308 318M308 54L54 318"/></svg>
      ${esfera({ pct: meta ? bajado / meta : 0, valor: dias > 0 ? dias : dias ? '✓' : '¡Hoy!', etiqueta: dias > 0 ? `${dias === 1 ? 'día' : 'días'} para la boda` : dias ? 'La boda ya pasó' : 'Es la boda', sub: `${fmt(act, 1)} → ${fmt(pesoMeta(estado), 1)} kg<br>${meta ? `${fmt(Math.max(0, bajado / meta * 100))}% de avance` : 'mantención'}`, tono: f < k.inicio ? 'amarillo' : 'verde', tam: 186, d: { accion: 'ir', tab: 'plan', sub: 'mensual' }, aria: `${dias} días para la boda. Peso ${fmt(act, 1)} kg, meta ${fmt(pesoMeta(estado), 1)} kg` }).replace('class="esfera', 'class="grande esfera')}
      ${[['o1', { pct: t.kcal / m, valor: fmt(t.kcal), etiqueta: 'Calorías', sub: `de ${fmt(m)}`, tono: tonoKcal(t.kcal, m), d: { accion: 'ir', tab: 'comida', sub: 'registro' } }],
        ['o2', { pct: t.p / p, valor: `${fmt(t.p)} g`, etiqueta: 'Proteína', sub: `de ${fmt(p)} g`, tono: t.p >= p * 0.9 ? 'verde' : 'amarillo', d: { accion: 'ir', tab: 'comida', sub: 'guia' } }],
        ['o3', { pct: agua / k.aguaMl, valor: `${fmt(agua / 1000, 1)} L`, etiqueta: 'Agua', sub: `de ${fmt(k.aguaMl / 1000, 1)} L`, tono: 'verde', d: { accion: 'ir', tab: 'hoy', sub: 'checklist' } }],
        ['o4', { pct: k.mcdMax ? n / k.mcdMax : 0, valor: `${n}/${k.mcdMax}`, etiqueta: "McDonald's", sub: 'esta semana', tono: 'rojo', d: { accion: 'ir', tab: 'comida', sub: 'mcd' } }]]
        .map(([c, o]) => esfera({ ...o, tam: 108 }).replace('class="esfera', `class="${c} esfera`)).join('')}</section>
    <section class="tarjeta fila"><div><p class="suave">Misión de hoy</p><h2>${s.nombre}</h2><p class="suave">${s.foco}</p></div><button type="button" class="btn pri" data-accion="ir" data-tab="rutina" data-sub="hoy">${hecho ? '✓ Hecha' : 'Ver'}</button></section>
    <section class="tarjeta fila num"><div><p class="suave">${falta > 0 ? 'Faltan' : 'Peso'}</p><b style="font-size:20px">${falta > 0 ? `${fmt(falta, 1)} kg` : '¡Logrado!'}</b></div><div><p class="suave">Cintura / ombligo</p><b>${kg(g.m.cintura)} / ${kg(g.m.bajo_ombligo)} cm</b></div><div><p class="suave">Grasa</p><b>${pct(g.cintura)}</b></div></section>
    ${avisoPiso()}
    ${cajita('¿Por qué importa bajar flancos así?', 'No se puede elegir de dónde sale la grasa. El déficit la reduce en todo el cuerpo, la fuerza protege tu músculo y el core anti-rotación mantiene la cintura firme sin ensancharla.')}`;
  },
  'hoy/checklist'() {
    const f = hoy(), k = estado.config, l = estado.logs[f] ?? {}, n = l.agua ?? 0, total = Math.ceil(k.aguaMl / k.vasoMl), s = nombreSesion(f), desc = modoDe(estado, f) === 'descanso';
    return `<section class="tarjeta">${formPeso()}</section>
    <section class="tarjeta"><div class="fila"><h2>Entrenamiento</h2>${chip(s.nombre, l.mision?.hecho ? 'verde' : 'amarillo')}</div><div class="mt">${selectorModo()}</div>
      <div class="mt">${desc ? '<p class="nota beige">Hoy es descanso total. Elige una opción si cambias de idea.</p>' : botonHecho()}</div>${desc ? '' : '<button type="button" class="btn txt ancho chico" data-accion="modo" data-id="descanso">Hoy descanso total</button>'}</section>
    <section class="tarjeta"><div class="fila"><h2>Agua</h2><span class="num"><b>${fmt(n * k.vasoMl / 1000, 1)}</b> <span class="suave">de ${fmt(k.aguaMl / 1000, 1)} L</span></span></div>
      <div class="siete mt">${Array.from({ length: total }, (_, i) => punto({ txt: i < n ? '✓' : i + 1, tono: i < n ? 'verde' : 'beige', sel: false, d: { accion: 'agua', n: i + 1 }, aria: `${fmt((i + 1) * k.vasoMl)} ml` })).join('')}</div><p class="suave mt">Cada esfera son ${fmt(k.vasoMl)} ml. Toca la última marcada para quitarla.</p></section>
    <section class="tarjeta"><form data-form="sueno" novalidate><label for="sueno" class="fila"><h2>Sueño de anoche</h2><span class="suave num">Meta ${kg(k.suenoH)} h</span></label><div class="linea"><input id="sueno" name="sueno" inputmode="decimal" autocomplete="off" placeholder="Horas, ej. 7,5" value="${l.sueno ? String(l.sueno).replace('.', ',') : ''}"><button class="btn pri">Guardar</button></div><p class="error" role="alert"></p></form></section>
    <section class="tarjeta"><h2>Comidas</h2><ul class="lista">${COMIDAS.map((m) => { const it = itemsDe(f, m.id), t = totales(it); return `<li><span>${m.nombre}<small class="num">${it.length ? `${fmt(t.kcal)} kcal · ${fmt(t.p)}g P` : m.opcional ? 'Opcional' : 'Sin registro'}</small></span><button type="button" class="btn chico" data-accion="agregar-a" data-id="${m.id}">+ Agregar</button></li>`; }).join('')}</ul></section>
    ${cajita('¿Por qué importa pesarse seguido?', `El peso sube y baja 1 o 2 kg por agua y sal. Por eso tus metas usan el promedio de ${k.ventana} días y no un solo pesaje.`)}`;
  },

  /* ── Rutina ── */
  'rutina/hoy'() {
    const f = hoy(), sid = sesionDe(estado, f), fase = faseDe(estado, f), modo = modoDe(estado, f);
    if (!sid) return `${selectorModo()}<section class="tarjeta c"><h2>Descanso total</h2><p class="suave mt">Camina un poco, duerme bien y cumple tu proteína. Elige arriba si quieres entrenar.</p></section>`;
    return `${selectorModo()}<div><h1 style="font-size:22px">${SESIONES[sid].nombre}</h1><p class="suave">${SESIONES[sid].foco}</p><p style="margin-top:6px">${chip(`Fase ${fase.n}: ${fase.nombre}`, 'amarillo')}</p></div>
    ${sesionInteractiva(sid, modo === 'casa')}${botonHecho()}`;
  },
  'rutina/semana'() {
    const l = semanaDe(lunesDe(hoy())), f = l.includes(ui.diaRutina) ? ui.diaRutina : hoy(), sid = sesionDe(estado, f), hechas = l.filter((d) => estado.logs[d]?.mision?.hecho).length;
    return `<section class="tarjeta"><div class="fila" style="margin-bottom:12px"><h2>Esta semana</h2>${chip(`${hechas}/7 hechas`, 'verde')}</div>
      <div class="siete tira">${l.map((d, i) => { const h = estado.logs[d]?.mision?.hecho; return punto({ txt: h ? '✓' : L7[i], bajo: Number(d.slice(8)), tono: h ? 'verde' : d === hoy() ? 'amarillo' : 'beige', hoy: d === hoy(), sel: d === f, d: { accion: 'dia-rutina', f: d }, aria: `${DIAS[diaSemana(d)]}, ${h ? 'hecho' : d === hoy() ? 'hoy' : 'pendiente'}` }); }).join('')}</div>
      <div class="mt">${leyendaTonos([['verde', 'Hecho'], ['amarillo', 'Hoy'], ['beige', 'Pendiente']])}</div></section>
    <section class="tarjeta"><p class="suave">${DIAS[diaSemana(f)]} ${fechaCorta(f)} · Fase ${faseDe(estado, f).n}</p>${sid ? resumenSesion(sid, faseDe(estado, f).n) : '<h2>Descanso total</h2>'}</section>
    <section class="tarjeta"><h2>Músculos por día</h2><ul class="lista">${l.map((d) => { const s = nombreSesion(d); return `<li><span>${DIAS[diaSemana(d)]}<small>${s.foco}</small></span>${chip(s.nombre.split(' +')[0], estado.logs[d]?.mision?.hecho ? 'verde' : 'beige')}</li>`; }).join('')}</ul></section>`;
  },
  'rutina/fases'() {
    const l = fases(estado), act = faseDe(estado, hoy()).n, x = l[(ui.fase ?? act) - 1], sid = ui.sesionF ?? 'pierna-a';
    return `<section class="tarjeta"><div class="trio">${l.map((q) => { const p = (difDias(q.desde, hoy()) + 1) / (difDias(q.desde, q.hasta) + 1);
        return esfera({ pct: p, valor: `F${q.n}`, etiqueta: q.n === act ? 'ahora' : p >= 1 ? 'lista' : 'después', tono: q.n === x.n ? 'amarillo' : p >= 1 ? 'verde' : 'beige', tam: 96, d: { accion: 'fase', n: q.n }, aria: `Fase ${q.n}: ${q.nombre}` }); }).join('')}</div></section>
    <section class="tarjeta"><p class="suave">${fechaCorta(x.desde)} – ${fechaCorta(x.hasta)}</p><h2>Fase ${x.n}: ${x.nombre}</h2><p>${x.foco}</p><p class="suave mt">${x.detalle}</p>
      <table class="mt"><thead><tr><th>Tipo</th><th>Series</th><th>Reps</th><th>Descanso</th></tr></thead><tbody>${[['Compuestos', x.c], ['Accesorios', x.a]].map(([n, q]) => `<tr><td>${n}</td><td>${q.series}</td><td>${q.reps.join('–')}</td><td>${q.desc} s</td></tr>`).join('')}</tbody></table></section>
    ${pildoras(Object.entries(SESIONES).filter(([, s]) => !s.cardioSolo).map(([id, s]) => [id, s.nombre.split(' +')[0]]), sid, 'sesion-fase', 'envuelve arena')}
    <section class="tarjeta">${resumenSesion(sid, x.n)}</section>`;
  },
  'rutina/planb'() {
    const deHoy = sesionDe(estado, hoy(), 'casa'), sid = ui.sesionB ?? deHoy, activo = modoDe(estado, hoy()) === 'casa';
    return `<p class="nota verde"><b>Plan B en casa.</b> Los mismos músculos con pesas, kettlebell de 16 kg y trotadora o calle.</p>
    ${pildoras(Object.entries(SESIONES).filter(([, s]) => !s.cardioSolo).map(([id, s]) => [id, s.nombre.split(' +')[0]]), sid, 'sesion-b', 'envuelve arena')}
    ${activo ? '' : '<button type="button" class="btn pri ancho" data-accion="modo" data-id="casa">Usar Plan B hoy</button>'}
    <div><h1 style="font-size:20px">${SESIONES[sid].nombre} en casa</h1><p class="suave">${SESIONES[sid].foco}. Lo que registres queda en el día de hoy.</p></div>
    ${sesionInteractiva(sid, true)}${activo ? botonHecho() : ''}`;
  },

  /* ── Comida ── */
  'comida/registro'() {
    const fav = estado.comidas.favoritos.map(buscarId).filter(Boolean), rec = estado.comidas.recientes;
    const rap = (x, accion, i) => `<button type="button" data-accion="${accion}" data-i="${i}"><span>${esc(x.nombre)}</span><small class="num">${x.cant} · ${fmt(x.kcal)} kcal</small></button>`;
    return `<section class="tarjeta">${esferasMacros(116)}</section>
    <section class="tarjeta">${selectorComida()}
      <h3 class="mt">Favoritos</h3>${fav.length ? `<div class="rapidos">${fav.map((a, i) => rap(rec.find((r) => r.id === a.id) ?? porcionBase(a), 'rapido-fav', i)).join('')}</div>` : '<p class="suave">Toca la estrella de un alimento en Buscar para tenerlo aquí.</p>'}
      ${rec.length ? `<h3 class="mt">Recientes</h3><div class="rapidos">${rec.map((r, i) => rap(r, 'rapido-rec', i)).join('')}</div>` : ''}</section>
    ${COMIDAS.map((m) => { const it = itemsDe(hoy(), m.id), t = totales(it), k = `com-${m.id}`;
      return `<details class="tarjeta acordeon" data-k="${k}"${abierto(k)}><summary><span>${m.nombre}${m.opcional ? ' <span class="suave">opcional</span>' : ''}<small class="suave num" style="display:block;font-weight:500">${it.length ? `${fmt(t.kcal)} kcal · ${fmt(t.p)}g proteína` : 'Sin registro'}</small></span></summary><div class="cuerpo">
        ${it.length ? `<ul class="lista">${it.map((a, i) => `<li><span>${esc(a.nombre)}<small class="num">${a.cant ? `${esc(a.cant)} · ` : ''}${macros(a)}</small></span><button type="button" class="btn txt" data-accion="quitar-comida" data-comida="${m.id}" data-i="${i}" aria-label="Quitar ${esc(a.nombre)}">✕</button></li>`).join('')}</ul>` : ''}
        <div class="botones mt"><button type="button" class="btn pri" data-accion="agregar-a" data-id="${m.id}">+ Agregar</button>${it.length > 1 ? `<button type="button" class="btn" data-accion="plato-de" data-id="${m.id}">Guardar como plato</button>` : ''}</div></div></details>`; }).join('')}
    <p class="suave c num">${(({ c, g, sodio }) => `Hoy: ${fmt(c)} g carbohidratos · ${fmt(g)} g grasas · ${fmt(sodio)} mg sodio`)(totales(itemsDia(estado, hoy())))}</p>`;
  },
  'comida/buscar'() {
    const escanea = 'BarcodeDetector' in window && navigator.mediaDevices;
    return `${selectorComida()}
    <section class="tarjeta"><form data-form="off-texto" novalidate><label class="campo" for="q">Busca en tu catálogo mientras escribes</label><input id="q" name="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Pollo, arroz, yogur…" value="${esc(ui.q)}"><button class="btn amarillo ancho">Buscar en Open Food Facts</button></form>
      <form data-form="off-codigo" class="sep" novalidate><label class="campo" for="codigo">Código de barras</label><div class="linea"><input id="codigo" name="codigo" inputmode="numeric" autocomplete="off" placeholder="7801234567890"><button class="btn amarillo">Buscar</button></div>${escanea ? '<button type="button" class="btn ancho" data-accion="escanear">Escanear con la cámara</button>' : ''}</form></section>
    <div class="botones"><button type="button" class="btn pri" data-accion="crear-comida">+ Crear comida</button><button type="button" class="btn pri" data-accion="armar-plato">Armar plato</button></div>
    <div id="off">${htmlOff()}</div><div id="locales" style="display:grid;gap:14px">${htmlLocales()}</div>`;
  },
  'comida/mcd'() {
    const n = mcdSemana(), max = estado.config.mcdMax, doble = COMBOS[0], solo = COMBOS[2], m = metasDia(estado).kcal;
    return `<section class="tarjeta c"><h2>Breaks de esta semana: <span class="num">${n}/${max}</span></h2><div class="cuatro mt">${Array.from({ length: Math.max(n, max) }, (_, i) => punto({ txt: i < n ? '✓' : i + 1, tono: i < n ? 'rojo' : 'beige', d: { accion: 'mcd', n: i < n ? -1 : 1 }, aria: i < n ? 'Quitar un break' : 'Sumar un break' })).join('')}</div>
      <p class="suave mt">${n > max ? `Te pasaste por ${n - max}. ` : n === max && max ? 'Límite alcanzado. ' : ''}Toca una esfera para sumar o quitar. Se reinicia el lunes ${fechaCorta(sumarDias(lunesDe(hoy()), 7))}.</p>
      ${n >= max ? '<button type="button" class="btn chico mt" data-accion="mcd" data-n="1">Sumar otro igual</button>' : ''}</section>
    ${selectorComida()}
    <div class="dos">${[...COMBOS.slice(0, 2), ...ALIMENTOS.filter((a) => a.fuente === 'mcd')].map((a) => `<button type="button" class="ficha" data-accion="sumar" data-id="${a.id}">${a.corto}<small class="num">${fmt(a.kcal)} kcal · ${a.p}g P</small></button>`).join('')}</div>
    <section class="tarjeta"><h2>El truco de las papas</h2><div class="versus mt">${esfera({ pct: doble.kcal / m, valor: fmt(doble.kcal), etiqueta: 'kcal', sub: `${doble.p}g P`, tono: 'rojo', tam: 128 })}<b>vs.</b>${esfera({ pct: solo.kcal / m, valor: fmt(solo.kcal), etiqueta: 'kcal', sub: `${solo.p}g P`, tono: 'verde', tam: 128 })}<span>Combo completo</span><span></span><span>Doble Cuarto + Fanta Zero</span></div>
      <p class="nota verde mt c"><b class="num">Ahorras ${fmt(doble.kcal - solo.kcal)} kcal</b> y pierdes solo ${doble.p - solo.p} g de proteína.</p><p class="suave mt">El anillo muestra qué parte de tus ${fmt(m)} kcal de hoy ocupa.</p>
      <button type="button" class="btn pri ancho mt" data-accion="sumar" data-id="${solo.id}">Sumar versión sin papas</button></section>`;
  },
  'comida/guia'() {
    return `${selectorComida()}${COMIDAS.slice(0, 2).map((m) => `<h2>${m.nombre}s altos en proteína</h2>${EJEMPLOS.filter((x) => x.comida === m.id).map((x) => { const i = itemEjemplo(x);
      return `<section class="tarjeta"><div class="fila"><div><h3>${x.nombre}</h3><p class="suave">${i.partes.map(esc).join(', ')}</p></div>${esfera({ pct: i.p / proteinaMeta(estado), valor: `${fmt(i.p)}g`, etiqueta: 'proteína', tam: 84 })}</div><div class="fila mt"><span class="num"><b>${fmt(i.kcal)}</b> kcal</span><button type="button" class="btn pri" data-accion="ejemplo" data-id="${x.id}">+ Sumar</button></div></section>`; }).join('')}`).join('')}
    ${cajita('¿Por qué importa la proteína?', `En déficit el cuerpo puede usar músculo como energía. Cerca de ${fmt(proteinaMeta(estado))} g al día, junto con la fuerza, ayudan a conservarlo y dan más saciedad.`)}
    ${cajita('¿Crudo o cocido?', 'La carne pierde agua al cocinarse: 100 g cocidos aportan más proteína que 100 g crudos. Elige la versión según cuándo la pesaste.')}
    ${cajita('¿Cómo armar una once que llene?', 'Parte por la proteína (pollo, atún, huevo o yogur), suma un pan medido y termina con verdura. Deja la palta y el queso en porciones pequeñas.')}`;
  },

  /* ── Plan ── */
  'plan/mensual'() {
    const k = estado.config, f = hoy(), l = fases(estado), pr = proyeccion(estado, f), base = mayor(f, k.inicio), prom = pesoPromedio(estado, f), r = ritmo(estado, f), filas = ['fuerza', 'cardio', 'descanso'].map((t) => [t, metasPara(estado, base, t, prom)]), x = filas[0][1];
    const nodos = [{ t: 'Prueba', m: MESES[Number(l[0].desde.slice(5, 7)) - 1], d: l[0].desde, h: sumarDias(k.inicio, -1), foco: 'Calibrar peso, medidas y cargas' },
      ...l.map((q, i) => ({ t: `Fase ${q.n}`, m: i ? MESES[Number(sumarDias(q.desde, 5).slice(5, 7)) - 1] : MESES[Number(k.inicio.slice(5, 7)) - 1], d: i ? q.desde : k.inicio, h: q.hasta, foco: q.foco })),
      { t: 'Boda', m: fechaCorta(k.meta), d: k.meta, h: k.meta, foco: '¡Llegaste! Mantén lo ganado', boda: true }];
    return `<section class="tarjeta"><h2>Tu ruta</h2><ol class="ruta mt">${nodos.map((q, i) => { const p = Math.min(1, Math.max(0, (difDias(q.d, f) + 1) / (difDias(q.d, q.h) + 1))), ahora = f >= q.d && f <= q.h;
      return `${i ? `<li class="une" aria-hidden="true"><svg viewBox="0 0 300 34" preserveAspectRatio="none"><path d="${i % 2 ? 'M48 0C48 34 252 0 252 34' : 'M252 0C252 34 48 0 48 34'}"/></svg></li>` : ''}<li>${esfera({ pct: p, valor: q.m, etiqueta: q.t, tono: q.boda ? 'rojo' : ahora ? 'amarillo' : p >= 1 ? 'verde' : 'beige', tam: 96 })}<div><p class="suave num">${q.boda ? 'Gran día' : `${fechaCorta(q.d)} – ${fechaCorta(q.h)}`}</p><b class="num">Meta ${fmt(pesoIdeal(estado, q.h), 1)} kg</b><p class="suave">${q.foco}</p></div></li>`; }).join('')}</ol></section>
    ${avisoPiso()}
    <details class="tarjeta acordeon" data-k="calc"${abierto('calc')}><summary>Cómo se calcula</summary><div class="cuerpo"><table><thead><tr><th>Día</th><th>Gasto</th><th>Teórico</th><th>Meta</th></tr></thead><tbody>${filas.map(([t, m]) => `<tr><td>${t[0].toUpperCase() + t.slice(1)}</td><td>${fmt(m.tdee)}</td><td>${fmt(m.teorico)}</td><td><b>${fmt(m.kcal)}</b></td></tr>`).join('')}</tbody></table>
      <ul class="lista num">${[['Peso usado (promedio)', `${fmt(x.peso, 1)} kg`], ['Metabolismo basal', `${fmt(x.tmb)} kcal`], ['Días restantes', x.dias], ['Déficit requerido', `${fmt(x.deficitReq)} kcal/día`], ['Ritmo requerido', gsem(r.requerido)], [r.estimado >= 0 ? 'Baja estimada' : 'Subida estimada', gsem(r.estimado)], ['Peso estimado al final', `${fmt(pr.at(-1).peso, 1)} kg`], ['Proteína', `${fmt(proteinaMeta(estado))} g/día`]].map(([a, b]) => `<li><span class="suave">${a}</span><b>${b}</b></li>`).join('')}</ul>
      <button type="button" class="btn ancho mt" data-accion="ajustes">Cambiar datos y factores</button></div></details>`;
  },
  'plan/semanal'() {
    const l = semanas(estado), f = hoy(), pr = proyeccion(estado, f), act = l.find((s) => f >= s.desde && f <= s.hasta) ?? (f < l[0].desde ? l[0] : l.at(-1)), s = l[(ui.semana ?? act.n) - 1] ?? act;
    const real = promPeso(s.desde, s.hasta), medio = pesoIdeal(estado, sumarDias(s.desde, Math.floor(difDias(s.desde, s.hasta) / 2))), dias = Array.from({ length: difDias(s.desde, s.hasta) + 1 }, (_, i) => sumarDias(s.desde, i));
    const kcal = dias.reduce((n, d) => n + planDia(d, pr), 0) / dias.length;
    const tono = (q) => { if (q.desde > f) return 'beige'; if (q.hasta >= f) return 'amarillo'; const v = promPeso(q.desde, q.hasta); return v === null ? 'beige' : v <= pesoIdeal(estado, q.hasta) + 1 ? 'verde' : 'rojo'; };
    return `<section class="tarjeta"><div class="catorce">${l.map((q) => punto({ txt: `S${q.n}`, bajo: `${fmt(pesoIdeal(estado, q.hasta), 1)}`, tono: tono(q), hoy: f >= q.desde && f <= q.hasta, sel: q.n === s.n, d: { accion: 'semana', n: q.n }, aria: `Semana ${q.n}, meta ${fmt(pesoIdeal(estado, q.hasta), 1)} kg` })).join('')}</div>
      <div class="mt">${leyendaTonos([['verde', 'En meta'], ['amarillo', 'Actual'], ['rojo', 'Sobre la meta'], ['beige', 'Futura o sin peso']])}</div></section>
    <section class="tarjeta"><div class="fila"><div><p class="suave">${fechaCorta(s.desde)} – ${fechaCorta(s.hasta)}</p><h2>Semana ${s.n}</h2></div>${chip(`Fase ${faseDe(estado, s.desde).n}: ${faseDe(estado, s.desde).nombre}`, 'amarillo')}</div>
      <div class="trio mt">${esfera({ pct: s.n / l.length, valor: fmt(pesoIdeal(estado, s.hasta), 1), etiqueta: 'kg meta', tono: 'verde', tam: 98 })}${esfera({ pct: 1, valor: fmt(kcal), etiqueta: 'kcal/día', tono: 'amarillo', tam: 98 })}${esfera({ pct: real === null ? 0 : 1, valor: real === null ? '—' : fmt(real, 1), etiqueta: 'kg real', sub: `esperado ${fmt(medio, 1)}`, tono: real === null ? 'beige' : real <= medio + 1 ? 'verde' : 'rojo', tam: 98 })}</div>
      <p class="suave mt">${real === null ? 'Aún no hay pesajes en esta semana.' : `Tu promedio está ${fmt(Math.abs(real - medio), 1)} kg ${real <= medio ? 'bajo' : 'sobre'} lo esperado.`}</p>
      <button type="button" class="btn ancho mt" data-accion="ver-dias" data-f="${s.desde}">Ver días</button></section>`;
  },
  'plan/diario'() {
    const lunes = ui.lunes ?? lunesDe(hoy()), l = semanaDe(lunes), f = l.includes(ui.dia) ? ui.dia : l.includes(hoy()) ? hoy() : l[0], pr = proyeccion(estado), s = nombreSesion(f), c = cumplimiento(estado, f), pasado = f <= hoy();
    return `<section class="tarjeta">${navega('nav-lunes', `${fechaCorta(l[0])} – ${fechaCorta(l[6])}`, lunes > lunesDe(inicioVista()), lunes < lunesDe(estado.config.meta))}
      <div class="siete tira mt">${l.map((d, i) => { const q = cumplimiento(estado, d); return punto({ txt: L7[i], bajo: Number(d.slice(8)), tono: q.tono, hoy: d === hoy(), sel: d === f, d: { accion: 'dia-plan', f: d }, aria: `${DIAS[diaSemana(d)]} ${fechaCorta(d)}` }); }).join('')}</div></section>
    <section class="tarjeta"><p class="suave">Fase ${faseDe(estado, f).n}</p><h2>${DIAS[diaSemana(f)]} ${fechaCorta(f)}</h2><div class="trio mt">${esfera({ pct: 1, valor: fmt(planDia(f, pr)), etiqueta: 'kcal', tono: 'amarillo', tam: 98 })}${esfera({ pct: 1, valor: `${fmt(proteinaMeta(estado))} g`, etiqueta: 'proteína', tono: 'verde', tam: 98 })}${esfera({ pct: c.n / 5, valor: pasado ? `${c.n}/5` : '—', etiqueta: pasado ? 'cumplido' : 'por venir', tono: c.tono, tam: 98 })}</div>
      <ul class="lista mt"><li><span>${s.nombre}<small>${s.foco}</small></span>${chip(estado.logs[f]?.mision?.hecho ? 'Hecho' : f < hoy() ? 'No hecho' : 'Pendiente', estado.logs[f]?.mision?.hecho ? 'verde' : f < hoy() ? 'rojo' : 'beige')}</li><li><span>Peso esperado</span><b class="num">${fmt(pesoIdeal(estado, f), 1)} kg</b></li>${estado.logs[f]?.peso ? `<li><span>Peso real</span><b class="num">${fmt(estado.logs[f].peso, 1)} kg</b></li>` : ''}</ul>
      ${pasado ? `<button type="button" class="btn ancho mt" data-accion="detalle-dia" data-f="${f}">Ver detalle del día</button>` : ''}</section>`;
  },

  /* ── Progreso ── */
  'progreso/diario'() {
    const f = ui.dia && ui.dia <= hoy() ? ui.dia : hoy(), c = cumplimiento(estado, f), l = estado.logs[f] ?? {}, k = estado.config, s = nombreSesion(f);
    const tono = (i) => (i.ok ? 'verde' : i.exceso ? 'rojo' : i.hay || f === hoy() ? 'amarillo' : 'beige');
    const linea = [{ n: 'Sueño', h: '', d: l.sueno ? `${kg(l.sueno)} horas` : 'Sin registro', t: tono(c.x[4]) },
      ...[...COMIDAS].sort((a, b) => ['desayuno', 'almuerzo', 'once'].indexOf(a.id) - ['desayuno', 'almuerzo', 'once'].indexOf(b.id)).map((m) => { const it = itemsDe(f, m.id), t = totales(it); return { n: m.nombre, h: it.find((i) => i.hora)?.hora ?? '', d: it.length ? `${fmt(t.kcal)} kcal · ${fmt(t.p)}g proteína` : m.opcional ? 'Opcional' : 'Sin registro', t: it.length ? 'verde' : 'beige' }; }),
      { n: s.nombre, h: l.mision?.hora ?? '', d: l.mision?.hecho ? 'Completado' : 'Pendiente', t: tono(c.x[3]) }, { n: 'Agua', h: '', d: `${c.x[2].v} de ${fmt(k.aguaMl / 1000, 1)} L`, t: tono(c.x[2]) }];
    return `${navega('nav-dia', f === hoy() ? 'Hoy' : `${DIAS[diaSemana(f)]} ${fechaCorta(f)}`, f > inicioVista(), f < hoy())}
    <section class="tarjeta"><h2 class="c num" style="margin-bottom:12px">${c.n} de 5 cumplidos</h2><div class="trio">${c.x.map((i) => esfera({ pct: i.pct, valor: i.v, etiqueta: i.n, tono: tono(i), tam: 92 })).join('')}</div></section>
    <section class="tarjeta"><h2>Línea del día</h2><ol class="tiempo mt">${linea.map((x) => `<li class="${x.t}"><span>${x.n}<small class="num">${x.d}</small></span><span class="suave num">${esc(x.h)}</span></li>`).join('')}</ol></section>
    ${cajita('¿Cuándo cuenta como cumplido?', 'Calorías entre 75% y 105% de la meta, porque comer muy poco tampoco ayuda. Proteína desde 90%. Agua, entreno y sueño, completos.')}`;
  },
  'progreso/semanal'() {
    const lunes = ui.progLunes ?? lunesDe(hoy()), l = semanaDe(lunes), prom = promPeso(l[0], l[6]), antes = promPeso(sumarDias(lunes, -7), sumarDias(lunes, -1)), cs = l.map((d) => cumplimiento(estado, d)), pts = pesajes(estado).filter((f) => f >= l[0] && f <= l[6]).map((f) => ({ f, v: estado.logs[f].peso }));
    return `${navega('nav-prog', `${fechaCorta(l[0])} – ${fechaCorta(l[6])}`, lunes > lunesDe(inicioVista()), lunes < lunesDe(hoy()))}
    <section class="tarjeta"><h2 style="margin-bottom:12px">Adherencia</h2><div class="siete tira">${l.map((d, i) => punto({ txt: d <= hoy() ? cs[i].n : '·', bajo: L7[i], tono: cs[i].tono, hoy: d === hoy(), d: { accion: d <= hoy() ? 'detalle-dia' : 'nada', f: d }, aria: `${DIAS[diaSemana(d)]}: ${cs[i].n} de 5` })).join('')}</div>
      <div class="mt">${leyendaTonos([['verde', '4 o 5'], ['amarillo', '2 o 3, o en curso'], ['rojo', '0 o 1'], ['beige', 'Sin registro']])}</div></section>
    <section class="tarjeta"><div class="fila"><h2>Peso de la semana</h2><span class="num"><b>${prom === null ? '—' : `${fmt(prom, 1)} kg`}</b></span></div>
      ${prom !== null && antes !== null ? `<p class="suave num">${fmt(Math.abs(prom - antes), 1)} kg ${prom <= antes ? 'menos' : 'más'} que la semana anterior</p>` : ''}
      ${pts.length ? grafico({ desde: l[0], hasta: l[6], ejeX: l.map((d, i) => [d, L7[i]]), aria: `Peso de la semana, promedio ${fmt(prom, 1)} kg`, capas: [{ nombre: 'Promedio', tono: 'beige', raya: true, fin: true, pts: l.map((f) => ({ f, v: prom })) }, { nombre: 'Peso', tono: 'verde', puntos: true, pts }] }) : `<p class="suave mt">Sin pesajes esta semana.</p>${lunes === lunesDe(hoy()) ? '<button type="button" class="btn pri mt" data-accion="ir" data-tab="hoy" data-sub="checklist">Registrar peso</button>' : ''}`}</section>`;
  },
  'progreso/mensual'() {
    const mes = ui.mes ?? hoy().slice(0, 7), [a, m] = mes.split('-').map(Number), n = new Date(Date.UTC(a, m, 0)).getUTCDate(), l = Array.from({ length: n }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`), hueco = (diaSemana(l[0]) + 6) % 7;
    const k = estado.config, ps = pesajes(estado), desde = ps[0] && ps[0] < k.inicio ? ps[0] : k.inicio, dias = Array.from({ length: difDias(k.inicio, k.meta) + 1 }, (_, i) => sumarDias(k.inicio, i)), pr = proyeccion(estado);
    const ejeX = []; for (let d = desde; d <= k.meta; d = sumarDias(d, 1)) if (d.endsWith('-01')) ejeX.push([d, MESES[Number(d.slice(5, 7)) - 1]]);
    return `${navega('nav-mes', `${MESES[m - 1]} ${a}`, mes > inicioVista().slice(0, 7), mes < hoy().slice(0, 7))}
    <section class="tarjeta"><div class="siete">${L7.map((d) => `<span class="cab">${d}</span>`).join('')}${'<span></span>'.repeat(hueco)}${l.map((d) => { const c = cumplimiento(estado, d); return punto({ txt: Number(d.slice(8)), tono: c.tono, hoy: d === hoy(), d: { accion: d <= hoy() ? 'detalle-dia' : 'nada', f: d }, aria: `${fechaCorta(d)}: ${d <= hoy() ? `${c.n} de 5` : 'por venir'}` }); }).join('')}</div>
      <div class="mt">${leyendaTonos([['verde', 'Cumplido'], ['amarillo', 'A medias'], ['rojo', 'Bajo'], ['beige', 'Sin registro']])}</div></section>
    <section class="tarjeta"><h2>Peso real y objetivo</h2>${grafico({ desde, hasta: k.meta, ejeX, aria: `Peso real y objetivo hasta el ${fechaCorta(k.meta)}. Meta ${fmt(pesoMeta(estado), 1)} kg`, capas: [
        { nombre: 'Objetivo', tono: 'beige', raya: true, fin: true, pts: dias.map((f) => ({ f, v: pesoIdeal(estado, f) })) }, { nombre: 'Proyección con tu meta diaria', tono: 'amarillo', fin: true, pts: pr.map((p) => ({ f: p.f, v: p.peso })) }, { nombre: 'Real', tono: 'verde', puntos: true, pts: ps.map((f) => ({ f, v: estado.logs[f].peso })) }] })}</section>
    ${ps.length ? `<details class="tarjeta acordeon" data-k="pesos"${abierto('pesos')}><summary>Historial de pesajes (${ps.length})</summary><ul class="lista num">${[...ps].reverse().map((f) => `<li><span>${fechaCorta(f)} ${f.slice(0, 4)}</span><span><b>${fmt(estado.logs[f].peso, 1)} kg</b> <button type="button" class="btn txt" data-accion="borrar-log" data-f="${f}" data-k="peso" aria-label="Borrar peso del ${fechaCorta(f)}">✕</button></span></li>`).join('')}</ul></details>` : ''}`;
  },
  'progreso/medidas'() {
    const g = grasas(estado), ms = Object.keys(estado.logs).filter((f) => Object.keys(estado.logs[f].medidas ?? {}).length).sort().reverse(), ini = estado.perfil.medidas, corto = (m) => m.label.replace(' (cm)', '');
    return `<section class="tarjeta"><h2 class="c" style="margin-bottom:12px">Grasa corporal estimada</h2><div class="trio">${esfera({ pct: (g.cintura ?? 0) / 50, valor: pct(g.cintura), etiqueta: 'con cintura', sub: `${kg(g.m.cintura)} cm`, tono: 'amarillo', tam: 124 })}${esfera({ pct: (g.ombligo ?? 0) / 50, valor: pct(g.ombligo), etiqueta: 'referencia', sub: `ombligo ${kg(g.m.bajo_ombligo)} cm`, tono: 'beige', tam: 124 })}</div></section>
    ${cajita('¿Cómo estima grasa la fórmula US Navy?', 'Compara tu cintura con tu cuello y tu altura: a mayor diferencia, más grasa estimada. Puede errar unos 3 o 4 puntos, así que mira la tendencia y mide siempre en el mismo lugar.')}
    <button type="button" class="btn pri ancho" data-accion="medir">Registrar nuevas medidas</button>
    <section class="tarjeta"><h2>Inicial y actual</h2>${leyendaTonos([['beige', 'Inicial'], ['verde', 'Actual']])}${CAMPOS_MEDIDAS.map((m) => { const i = ini[m.k], a = g.m[m.k], d = Math.round((a - i) * 10) / 10, sube = m.k === 'biceps_reposo', tono = !d ? 'beige' : (d > 0) === sube ? 'verde' : 'rojo', max = Math.max(i, a);
      return `<div class="zona"><div><div class="fila"><b>${corto(m)}</b><span class="suave num">${kg(i)} → ${kg(a)} cm</span></div>${barra(i, max, 'beige', `${corto(m)} inicial`)}${barra(a, max, tono === 'beige' ? 'verde' : tono, `${corto(m)} actual`)}</div><span class="delta num ${tono}">${d ? `${d > 0 ? '+' : '−'}${kg(Math.abs(d))}` : '='}</span></div>`; }).join('')}</section>
    ${ms.length ? `<details class="tarjeta acordeon" data-k="medidas"${abierto('medidas')}><summary>Historial de medidas (${ms.length})</summary><ul class="lista">${ms.map((f) => `<li><span>${fechaCorta(f)} ${f.slice(0, 4)}<small class="num">${CAMPOS_MEDIDAS.filter((m) => estado.logs[f].medidas[m.k]).map((m) => `${corto(m)} ${kg(estado.logs[f].medidas[m.k])}`).join(' · ')}</small></span><button type="button" class="btn txt" data-accion="borrar-log" data-f="${f}" data-k="medidas" aria-label="Borrar medidas del ${fechaCorta(f)}">✕</button></li>`).join('')}</ul></details>` : ''}`;
  }
};

/* ───────────── 6. Buscador local y Open Food Facts ───────────── */
function htmlLocales() {
  const q = sinTilde(ui.q.trim()), todos = catalogo();
  if (q) {
    const pal = q.split(/\s+/), r = todos.filter((a) => { const t = sinTilde(`${a.nombre} ${a.marca ?? ''} ${a.corto ?? ''} ${a.estado ?? ''}`); return pal.every((p) => t.includes(p)); }).slice(0, 40);
    return `<section class="tarjeta"><h2>En tu catálogo</h2>${r.length ? `<ul class="lista">${r.map(filaAlimento).join('')}</ul>` : '<p class="suave mt">Nada con ese nombre. Prueba en Open Food Facts o crea la comida.</p>'}</section>`;
  }
  const grupos = [['mias', 'Mis comidas y platos', estado.comidas.propias.map(normal)], ...CATEGORIAS.map(([id, n]) => [id, n, todos.filter((a) => a.cat === id)]), ['cache', 'Encontrados en Open Food Facts', estado.comidas.cache.map(normal)]];
  return grupos.filter(([, , l]) => l.length).map(([id, n, l]) => `<details class="tarjeta acordeon" data-k="cat-${id}"${abierto(`cat-${id}`)}><summary><span>${n} <span class="suave num">${l.length}</span></span></summary><ul class="lista">${l.map(filaAlimento).join('')}</ul></details>`).join('');
}
function htmlOff() {
  const { msg, res } = ui.off;
  if (!msg && !res.length) return '';
  return `<section class="tarjeta"><h2>Open Food Facts</h2>${msg ? `<p class="nota amarillo mt" role="status">${esc(msg)}</p>` : ''}
    ${res.length ? `<ul class="lista">${res.map((a) => `<li style="flex-wrap:wrap"><button type="button" class="alimento" data-accion="porcion" data-id="${esc(a.id)}">${esc(a.nombre)}${a.marca ? ` <span class="suave">${esc(a.marca)}</span>` : ''}<small class="num">${macros(a)} por 100 ${a.ml ? 'ml' : 'g'}</small></button><button type="button" class="btn chico" data-accion="guardar-off" data-id="${esc(a.id)}">Guardar en mis comidas</button></li>`).join('')}</ul>` : ''}
    <p class="suave mt">Fuente: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer" style="color:inherit">world.openfoodfacts.org</a>. Datos comunitarios, verifica con la etiqueta del envase.</p></section>`;
}
const OFF = 'https://world.openfoodfacts.org', CAMPOS_OFF = 'fields=code,product_name,brands,nutriments,serving_size', LIMITE = { texto: 10, codigo: 15 };
class Aviso extends Error {}
/* Respeta los límites del servicio (por minuto) incluso si se recarga la app. */
function cupo(tipo) {
  const k = `mc103.off.${tipo}`, ahora = Date.now();
  let l = [];
  try { l = JSON.parse(localStorage.getItem(k) ?? '[]').filter((t) => ahora - t < 60000 && t <= ahora); } catch { l = []; }
  if (l.length >= LIMITE[tipo]) throw new Aviso(`Llegaste al límite de búsquedas por minuto. Espera ${Math.ceil((60000 - ahora + l[0]) / 1000)} segundos.`);
  try { localStorage.setItem(k, JSON.stringify([...l, ahora])); } catch { /* sin almacenamiento el límite no persiste */ }
}
async function pedir(url, tipo) {
  if (!navigator.onLine) throw new Aviso('Estás sin conexión. Usa tu catálogo o "+ Crear comida".');
  cupo(tipo);
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (tipo === 'codigo' && r.status === 404) return { status: 0 };
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
function desdeOff(p) {
  const n = p?.nutriments ?? {}, num = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Math.round(Number(v) * 10) / 10);
  const kcal = num(n['energy-kcal_100g']) ?? (num(n.energy_100g) === null ? null : Math.round(n.energy_100g / 4.184));
  if (!p?.code || !p.product_name || kcal === null) return null;
  const s = /([\d.,]+)\s*(g|ml)\b/i.exec(p.serving_size ?? ''), sg = s ? Number(s[1].replace(',', '.')) : 0;
  return { id: `off-${String(p.code).slice(0, 40)}`, fuente: 'off', por: 'g', nombre: String(p.product_name).slice(0, 120), marca: String(p.brands ?? '').split(',')[0].slice(0, 80), kcal, p: num(n.proteins_100g) ?? 0, c: num(n.carbohydrates_100g), g: num(n.fat_100g),
    sodio: n.sodium_100g == null ? null : num(n.sodium_100g * 1000), u: sg > 0 && sg < 5000 ? [['porción', sg]] : [], ...(s && s[2].toLowerCase() === 'ml' && { ml: true }) };
}
const pintarOff = () => { const el = $('#off'); if (el) el.innerHTML = htmlOff(); };
async function consultarOff(tipo, valor) {
  ui.off = { msg: 'Buscando…', res: [] }; pintarOff();
  try {
    let res;
    if (tipo === 'codigo') {
      const d = await pedir(`${OFF}/api/v2/product/${encodeURIComponent(valor)}.json?${CAMPOS_OFF}`, tipo);
      if (!d.product || d.status === 0) throw new Aviso('Ese código no está en Open Food Facts. Puedes agregarlo con "+ Crear comida".');
      const a = desdeOff({ code: valor, ...d.product });
      if (!a) throw new Aviso(`${d.product.product_name || 'El producto'} no tiene información nutricional. Cópiala del envase con "+ Crear comida".`);
      res = [a];
    } else {
      const d = await pedir(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(valor)}&search_simple=1&action=process&json=1&page_size=12&${CAMPOS_OFF}`, tipo);
      res = (d.products ?? []).map(desdeOff).filter(Boolean);
      if (!res.length) throw new Aviso('Sin resultados con datos nutricionales. Prueba el código de barras o "+ Crear comida".');
    }
    const ids = new Set(res.map((a) => a.id));
    estado.comidas.cache = [...res, ...estado.comidas.cache.filter((a) => !ids.has(a.id))].slice(0, 200);
    ui.off = { msg: '', res };
    if (guardarEstado(estado, ['comidas'])) { const el = $('#locales'); if (el) el.innerHTML = htmlLocales(); }
  } catch (err) {
    ui.off = { msg: err instanceof Aviso ? err.message : `Open Food Facts no respondió. ${tipo === 'texto' ? 'Prueba con el código de barras' : 'Intenta de nuevo en un rato'} o usa "+ Crear comida".`, res: [] };
  }
  pintarOff();
}
let camara = null;
function apagarCamara() { camara?.getTracks().forEach((t) => t.stop()); camara = null; }
async function escanear() {
  try {
    const flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    abrirHoja('Escanear código', '<video playsinline muted></video><p class="suave c mt">Apunta al código de barras del envase.</p>');
    camara = flujo;
    const v = $('video', hoja), lector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    v.srcObject = flujo; await v.play();
    while (camara === flujo) {
      const [x] = await lector.detect(v);
      if (x && camara === flujo) { hoja.close(); if ($('#codigo')) $('#codigo').value = x.rawValue; return consultarOff('codigo', x.rawValue); }
      await new Promise((ok) => setTimeout(ok, 250));
    }
  } catch { hoja.close(); toast('No se pudo usar la cámara. Escribe el código a mano.'); }
}

/* ───────────── 7. Render ───────────── */
function pintarBadge() {
  const { inicio, meta } = estado.config, f = hoy(), b = $('#badge'), total = difDias(inicio, meta);
  b.classList.toggle('prueba', f < inicio);
  b.textContent = f < inicio ? `PERIODO DE PRUEBA • Inicio oficial ${fechaCorta(inicio)}` : f < meta ? `DÍA ${difDias(inicio, f) + 1}/${total}` : f === meta ? '¡DÍA DE LA BODA!' : 'PLAN COMPLETADO';
}
const LLAVES = ['accion', 'id', 'n', 'i', 'f', 'k', 'comida', 'ej', 'c', 'que', 'tab', 'sub'];
function render(arriba = false) {
  // Conserva foco y texto a medio escribir al redibujar.
  const act = document.activeElement, vista = $('#vista'), cont = vista.contains(act) ? vista : $('#sub').contains(act) ? $('#sub') : null;
  const attrs = cont && LLAVES.filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${CSS.escape(act.dataset[k])}"]`).join('');
  const sel = cont && (act.id ? `#${act.id}` : attrs), borrador = Object.fromEntries(['peso-hoy', 'sueno', 'codigo'].map((id) => [id, $(`#${id}`)?.value]));
  fechaVista = hoy();
  pintarBadge();
  const sub = ui.sub[ui.tab];
  $('#sub').innerHTML = `<h1 class="oculto">${TITULOS[ui.tab]}</h1>${pildoras(SUBS[ui.tab], sub, 'sub')}`;
  vista.innerHTML = VISTAS[`${ui.tab}/${sub}`]();
  for (const [id, v] of Object.entries(borrador)) if (v && $(`#${id}`)) $(`#${id}`).value = v;
  document.querySelectorAll('.nav button').forEach((b) => (b.dataset.tab === ui.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (sel) $(sel, cont)?.focus({ preventScroll: true });
  if (arriba) scrollTo(0, 0);
}
function ir(tab, sub) {
  ui.tab = tab; if (sub) ui.sub[tab] = sub;
  history.replaceState(null, '', `#${tab}/${ui.sub[tab]}`);
  render(true);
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
  relojToast = setTimeout(() => { t.textContent = ''; }, ms);
}

/* ───────────── 8. Hojas (diálogos) ───────────── */
const hoja = $('#hoja');
function abrirHoja(titulo, cuerpo, extraTop = '') {
  apagarCamara();
  hoja.innerHTML = `<div class="hoja-top"><div class="fila"><h2 id="hoja-titulo" tabindex="-1" autofocus>${titulo}</h2><button type="button" class="btn chico" data-accion="cerrar">Cerrar</button></div>${extraTop}</div>${cuerpo}`;
  if (!hoja.open) hoja.showModal();
  hoja.scrollTop = 0;
}
const coma = (v) => (v == null || v === '' ? '' : String(v).replace('.', ','));
const campoHTML = (f, v, ph = '') => `<label class="campo">${f.label}<input name="${f.g}.${f.k}" inputmode="${f.dec ? 'decimal' : 'numeric'}" autocomplete="off" value="${coma(v)}" placeholder="${ph}"></label>`;
const camposHTML = (l) => `<div class="campos">${l.map((f) => campoHTML(f, grupo(estado, f.g)[f.k])).join('')}</div>`;
const opcion = (v, t, act) => `<option value="${v}"${v === act ? ' selected' : ''}>${t}</option>`;
const sexoHTML = () => `<label class="campo todo">Sexo (define las fórmulas)<select name="sexo">${opcion('m', 'Masculino', estado.perfil.sexo)}${opcion('f', 'Femenino', estado.perfil.sexo)}</select></label>`;
const AVISO_LOCAL = '<p class="nota verde" style="margin-bottom:16px"><b>Tus datos quedan solo en este teléfono.</b> Nada se sube a internet. Si buscas en Open Food Facts, solo se envía el texto o código que buscas.</p>';
const previaHTML = (est) => { const m = metasDia(est); return `<span><b class="num">${fmt(m.kcal)}</b>kcal hoy${m.enPiso ? ' (piso)' : ''}</span><span><b class="num">${fmt(proteinaMeta(est))} g</b>proteína</span><span><b class="num">${fmt(proyeccion(est).at(-1).peso, 1)} kg</b>estimado ${fechaCorta(est.config.meta)}</span>`; };

function abrirOnboarding() {
  abrirHoja('Bienvenido a MC103', `${AVISO_LOCAL}<form data-form="datos" data-onboarding="1" novalidate>${camposHTML(CAMPOS_CUERPO)}<div class="campos">${sexoHTML()}</div><fieldset><legend>Medidas iniciales</legend>${camposHTML(CAMPOS_MEDIDAS)}</fieldset><p class="error" role="alert"></p><button class="btn pri ancho">Comenzar</button></form>`, `<div class="previa tres" id="previa">${previaHTML(estado)}</div>`);
}
function abrirAjustes() {
  const k = estado.config, sem = estado.rutinas.semana;
  abrirHoja('Ajustes', `${AVISO_LOCAL}
    <section style="margin-bottom:20px"><h3>Respaldo</h3><p class="suave">Si borras los datos de Chrome se pierde todo. Exporta un archivo de vez en cuando.</p><div class="botones mt"><button type="button" class="btn pri" data-accion="exportar">Exportar</button><button type="button" class="btn" data-accion="importar">Importar</button></div><input type="file" id="archivo" accept="application/json,.json" hidden></section>
    <form data-form="datos" novalidate><fieldset><legend>Tus datos</legend>${camposHTML(CAMPOS_CUERPO)}<div class="campos mt">${sexoHTML()}<label class="campo todo">Experiencia<input name="experiencia" maxlength="120" value="${esc(estado.perfil.experiencia)}"></label></div>${pesajes(estado).length ? '<p class="suave mt">Ya tienes pesajes: las calorías usan su promedio. El peso inicial define tu peso meta.</p>' : ''}</fieldset>
    <fieldset><legend>Fechas</legend><div class="campos"><label class="campo">Inicio oficial<input type="date" name="inicio" value="${k.inicio}"></label><label class="campo">Fecha meta (boda)<input type="date" name="meta" value="${k.meta}"></label></div></fieldset>
    <fieldset><legend>Medidas iniciales</legend>${camposHTML(CAMPOS_MEDIDAS)}</fieldset><fieldset><legend>Motor y límites</legend>${camposHTML(CAMPOS_CONFIG)}</fieldset>
    <fieldset><legend>Semana tipo</legend><div class="campos">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label class="campo">${DIAS[d]}<select name="dia${d}">${opcion('fuerza', 'Fuerza', sem[d])}${opcion('cardio', 'Cardio', sem[d])}${opcion('descanso', 'Descanso', sem[d])}</select></label>`).join('')}</div></fieldset>
    <p class="error" role="alert"></p><button class="btn pri ancho">Guardar cambios</button></form><button type="button" class="btn rojo ancho seccion" data-accion="borrar-todo">Borrar todos los datos</button>`, `<div class="previa tres" id="previa">${previaHTML(estado)}</div>`);
}
function leerDatos(form) {
  const est = structuredClone(estado), e = form.elements;
  for (const f of TODOS) {
    const inp = e[`${f.g}.${f.k}`];
    if (!inp) continue;
    const v = leerNum(inp.value, f.dec);
    if (!valido(f, v)) return { campo: inp, error: `${f.label}: ingresa un número ${f.dec ? '' : 'entero '}entre ${fmt(f.min)} y ${kg(f.max)}.` };
    grupo(est, f.g)[f.k] = v;
  }
  est.perfil.sexo = e.sexo.value;
  if (e.experiencia) est.perfil.experiencia = e.experiencia.value.trim();
  if (e.inicio) {
    if (!esFecha(e.inicio.value)) return { campo: e.inicio, error: 'Elige la fecha de inicio.' };
    if (!esFecha(e.meta.value) || difDias(e.inicio.value, e.meta.value) < 21) return { campo: e.meta, error: 'La fecha meta debe estar al menos 3 semanas después del inicio.' };
    if (difDias(e.inicio.value, e.meta.value) > 730) return { campo: e.meta, error: 'El plan puede durar máximo 2 años.' };
    Object.assign(est.config, { inicio: e.inicio.value, meta: e.meta.value });
    est.rutinas.semana = est.rutinas.semana.map((_, d) => e[`dia${d}`].value);
  }
  const min = 18.5 * (est.perfil.altura / 100) ** 2;
  if (est.perfil.metaKg > 0 && pesoMeta(est) < min) return { campo: e['perfil.metaKg'], error: `Esa meta queda bajo un peso saludable para tu altura (mínimo ${fmt(Math.ceil(min))} kg).` };
  return { est };
}
function mostrarError(form, r) {
  form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
  $('.error', form).textContent = r?.error ?? '';
  if (r?.campo) { r.campo.setAttribute('aria-invalid', 'true'); r.campo.focus(); }
}
function abrirMedir() {
  const m = medidasActuales(estado);
  abrirHoja('Registrar medidas', `<p class="suave" style="margin-bottom:12px">Completa solo las que mediste hoy. En gris ves la última.</p><form data-form="medidas" novalidate><div class="campos">${CAMPOS_MEDIDAS.map((f) => campoHTML(f, estado.logs[hoy()]?.medidas?.[f.k], kg(m[f.k]))).join('')}</div><p class="error" role="alert"></p><button class="btn pri ancho">Guardar medidas</button></form>`);
}

/* Porciones: por = { a, modo, n, destino }. */
let por = null, plato = null;
const vistaPrevia = () => { const v = por.n > 0 ? calcular(por.a, por.modo, por.n) : { kcal: 0, p: 0, c: 0, g: 0 }; return [['kcal', fmt(v.kcal)], ['proteína', `${coma(v.p)} g`], ['carbos', v.c == null ? '—' : `${coma(v.c)} g`], ['grasas', v.g == null ? '—' : `${coma(v.g)} g`]].map(([n, x]) => `<span><b class="num">${x}</b>${n}</span>`).join(''); };
function atajos(a) {
  const u = a.u ?? [], g = a.ml ? 'ml' : 'g', l = [];
  if (a.por === 'u') l.push(['u', 0.5, '½ porción'], ['u', 1, '1 porción'], ['u', 2, '2 porciones']);
  u.forEach(([n], i) => { if (!i) l.push([i, 0.5, `½ ${n}`]); l.push([i, 1, `1 ${n}`]); if (!i) l.push([i, 2, `2 × ${n}`]); });
  if (a.por === 'g' || u.length) [50, 100, 150, 200].forEach((n) => l.push(['g', n, `${n} ${g}`]));
  return l;
}
function abrirPorcion(id, destino = 'comida') {
  const a = buscarId(id) ?? ui.off.res.find((x) => x.id === id);
  if (!a) return;
  por = { a, destino, modo: a.por === 'u' ? 'u' : a.u?.length ? 0 : 'g', n: a.por === 'u' || a.u?.length ? 1 : 100 };
  pintarPorcion();
}
function pintarPorcion() {
  const { a, destino } = por, gramos = a.por === 'g' || a.u?.length, uni = gramos ? (a.ml ? 'Mililitros exactos' : 'Gramos exactos') : 'Cantidad de porciones', propio = estado.comidas.propias.some((x) => x.id === a.id);
  abrirHoja(esc(a.nombre), `<p style="margin-bottom:10px">${etiquetas(a)} <span class="suave num">${macros(a)} ${a.por === 'g' ? `por 100 ${a.ml ? 'ml' : 'g'}` : 'por porción'}</span></p>
    ${a.partes ? `<p class="suave" style="margin-bottom:10px">${a.partes.map(esc).join(', ')}</p>` : ''}
    <div class="botones">${atajos(a).map(([m, n, t]) => `<button type="button" class="btn chico" data-accion="atajo" data-modo="${m}" data-n="${n}" aria-pressed="${String(por.modo) === String(m) && por.n === n}">${esc(t)}</button>`).join('')}</div>
    <form data-form="porcion" class="mt" novalidate><label class="campo">${uni}<input id="exacto" name="exacto" inputmode="decimal" autocomplete="off" data-modo="${gramos ? 'g' : 'u'}" value="${por.modo === (gramos ? 'g' : 'u') ? coma(por.n) : gramos ? coma(Math.round(por.n * (a.u[por.modo]?.[1] ?? 0) * 10) / 10 || '') : ''}"></label>
    ${destino === 'comida' ? selectorComida() : ''}<p class="error" role="alert"></p><button class="btn pri ancho">${destino === 'comida' ? 'Sumar' : 'Agregar al plato'}</button></form>
    <div class="botones mt">${a.est || a.ajustado || propio ? `<button type="button" class="btn chico" data-accion="editar-valores" data-id="${esc(a.id)}">Editar valores</button>` : ''}${a.fuente === 'off' && !propio ? `<button type="button" class="btn chico" data-accion="guardar-off" data-id="${esc(a.id)}">Guardar en mis comidas</button>` : ''}${propio ? `<button type="button" class="btn chico rojo" data-accion="borrar-propio" data-id="${esc(a.id)}">Borrar</button>` : ''}</div>`,
    `<div class="previa" id="pv">${vistaPrevia()}</div>`);
}
/* Crear o editar. tipo: 'nuevo' | 'propio' (editar propio) | 'ajuste' (corregir un estimado del catálogo). */
function abrirAlimento(a = {}, tipo = 'nuevo') {
  const num = (n, l, v, req) => `<label class="campo">${l}<input name="${n}" inputmode="decimal" autocomplete="off" value="${coma(v)}"${req ? ' required' : ''}></label>`, aj = tipo === 'ajuste', g = a.por !== 'u';
  abrirHoja(aj ? `Editar ${esc(a.nombre)}` : tipo === 'propio' ? 'Editar comida' : 'Crear comida', `<form data-form="alimento" data-tipo="${tipo}" data-id="${esc(a.id ?? '')}" novalidate>
    ${aj ? `<p class="suave">Valores por 100 ${a.ml ? 'ml' : 'g'}, según la etiqueta de tu producto.</p>` : `<label class="campo">Nombre<input name="nombre" maxlength="120" autocomplete="off" value="${esc(a.nombre ?? '')}"></label>
    <div class="campos"><label class="campo">Valores por<select name="por"><option value="g"${g ? ' selected' : ''}>100 g</option><option value="u"${g ? '' : ' selected'}>1 porción</option></select></label>${num('gu', 'Gramos por porción (opcional)', a.u?.[0]?.[1])}</div>`}
    <div class="campos">${num('kcal', 'Calorías (kcal)', a.kcal, 1)}${num('p', 'Proteína (g)', a.p, 1)}${num('c', 'Carbohidratos (g)', a.c)}${num('g', 'Grasas (g)', a.g)}${num('sodio', 'Sodio (mg)', a.sodio)}</div>
    <p class="error" role="alert"></p><button class="btn pri ancho">Guardar</button>${aj && a.ajustado ? `<button type="button" class="btn ancho" data-accion="quitar-ajuste" data-id="${esc(a.id)}">Volver al valor estimado</button>` : ''}</form>`);
}
function abrirPlato() {
  const t = sumarItems(plato.items), l = catalogo().filter((a) => !plato.q || sinTilde(`${a.nombre} ${a.estado ?? ''}`).includes(sinTilde(plato.q)));
  abrirHoja('Armar plato', `<form data-form="plato" novalidate><label class="campo">Nombre del plato<input name="nombre" id="plato-nombre" maxlength="120" autocomplete="off" placeholder="Pollo + arroz + ensalada" value="${esc(plato.nombre)}"></label>
    ${plato.items.length ? `<ul class="lista">${plato.items.map((i, n) => `<li><span>${esc(i.nombre)}<small class="num">${i.cant ? `${esc(i.cant)} · ` : ''}${fmt(i.kcal)} kcal</small></span><button type="button" class="btn txt" data-accion="plato-quitar" data-i="${n}" aria-label="Quitar ${esc(i.nombre)}">✕</button></li>`).join('')}</ul>` : '<p class="nota amarillo">Toca los alimentos de abajo para agregarlos.</p>'}
    <p class="error" role="alert"></p><button class="btn pri ancho">Guardar plato</button></form>
    <label class="campo seccion">Agregar alimento<input id="plato-q" type="search" autocomplete="off" value="${esc(plato.q)}" placeholder="Filtrar catálogo"></label><ul class="lista" id="plato-lista">${listaPlato(l)}</ul>`,
  `<div class="previa">${[['kcal', fmt(t.kcal)], ['proteína', `${coma(t.p)} g`], ['carbos', `${coma(t.c)} g`], ['grasas', `${coma(t.g)} g`]].map(([n, x]) => `<span><b class="num">${x}</b>${n}</span>`).join('')}</div>`);
}
const listaPlato = (l) => l.slice(0, 40).map((a) => `<li><button type="button" class="alimento" data-accion="plato-elegir" data-id="${esc(a.id)}">${esc(a.nombre)} ${a.estado ? chip(a.estado) : ''}<small class="num">${macros(a)}</small></button></li>`).join('') || '<li class="suave">Sin coincidencias.</li>';
const filtrarPlato = (q) => { plato.q = q; $('#plato-lista').innerHTML = listaPlato(catalogo().filter((a) => sinTilde(`${a.nombre} ${a.estado ?? ''}`).includes(sinTilde(q)))); };

/* ───────────── 9. Acciones ───────────── */
function sumarMcd(n) { estado.comidas.mcd[lunesDe(hoy())] = Math.max(0, mcdSemana() + n); guardar('comidas'); render(); }
function registrar(x, comida = ui.comida) {
  const item = { ...x, hora: horaAhora() };
  comidaDe(hoy())[comida].push(item);
  estado.comidas.recientes = [x, ...estado.comidas.recientes.filter((r) => r.id !== x.id)].slice(0, 10);
  ui.abiertos.add(`com-${comida}`);
  if (hoja.open) hoja.close();
  if (!guardar('comidas')) return;
  render();
  const donde = COMIDAS.find((m) => m.id === comida).nombre;
  if (x.fuente === 'mcd') toast(`${x.nombre} en ${donde}`, 'Sumar break', () => sumarMcd(1), 7000);
  else toast(`${x.nombre} en ${donde}`, 'Deshacer', () => { const l = comidaDe(hoy())[comida], i = l.indexOf(item); if (i >= 0) l.splice(i, 1); guardar('comidas'); render(); });
}
function quitarCon(lista, i, partes, texto) {
  const [x] = lista.splice(i, 1);
  guardar(...partes); render();
  toast(texto(x), 'Deshacer', () => { lista.splice(i, 0, x); guardar(...partes); render(); });
}
/* Registro de series de hoy para un ejercicio; se crea al primer uso. */
function serieDe({ ej, n, series, tope }) {
  const d = (estado.rutinas.registros[hoy()] ??= {}), r = (d[ej] ??= { tope: Number(tope), s: [] });
  while (r.s.length < Number(series)) r.s.push({ kg: null, reps: null, ok: false });
  return r.s[n];
}
const ACCIONES = {
  tab: (d) => ir(d.tab), sub: (d) => ir(ui.tab, d.id), ir: (d) => ir(d.tab, d.sub), nada() {},
  ajustes: abrirAjustes, medir: abrirMedir, cerrar() { if (por?.destino === 'plato' && plato && $('#pv')) { por = null; abrirPlato(); } else hoja.close(); },
  modo(d) { const l = logDe(hoy()); l.mision = { ...l.mision, modo: d.id, hecho: d.id !== 'descanso' && !!l.mision?.hecho }; guardar('logs'); render(); },
  hecho() { const l = logDe(hoy()), h = !l.mision?.hecho; l.mision = { modo: modoDe(estado, hoy()), hecho: h, ...(h && { hora: horaAhora() }) }; guardar('logs'); render(); if (h) toast('¡Misión cumplida!'); },
  agua(d) { const l = logDe(hoy()), n = Number(d.n); l.agua = l.agua === n ? n - 1 : n; guardar('logs'); render(); },
  mcd: (d) => sumarMcd(Number(d.n)),
  'sel-comida'(d) {
    ui.comida = d.id;
    document.querySelectorAll('[data-accion=sel-comida]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === d.id)));
  },
  'agregar-a'(d) { ui.comida = d.id; ir('comida', 'buscar'); },
  // Rutina
  'dia-rutina'(d) { ui.diaRutina = d.f; render(); }, fase(d) { ui.fase = Number(d.n); render(); }, 'sesion-fase'(d) { ui.sesionF = d.id; render(); }, 'sesion-b'(d) { ui.sesionB = d.id; render(); },
  serie(d, b) {
    const s = serieDe(d), fila = b.parentElement;
    s.ok = !s.ok;
    if (s.ok) {
      for (const c of ['kg', 'reps']) if (s[c] === null) s[c] = leerNum($(`[data-c=${c}]`, fila).placeholder, c === 'kg' ? 1 : 0) || 0;
      const slot = b.closest('[data-k]').dataset.k.slice(3);
      if (Number(d.desc)) partirCrono(slot, Number(d.desc));
    }
    guardar('rutinas'); render();
  },
  crono(d) {
    const t = Number(d.t);
    if (d.que === 'toggle') {
      if (crono.id === d.id && crono.corre) { crono.resto = restoCrono(); crono.corre = false; clearInterval(relojCrono); pintarCrono(); }
      else partirCrono(d.id, crono.id === d.id ? crono.total : t, crono.id === d.id && crono.resto ? crono.resto : t);
    } else if (d.que === 'cero') { clearInterval(relojCrono); Object.assign(crono, { id: d.id, total: t, resto: t, corre: false }); pintarCrono(); }
    else {
      if (crono.id !== d.id) { clearInterval(relojCrono); Object.assign(crono, { id: d.id, total: t, resto: t, corre: false }); }
      if (crono.corre) crono.fin += 15000; else crono.resto += 15;
      crono.total = Math.max(crono.total, restoCrono());
      pintarCrono();
    }
  },
  cambiar(d) {
    const act = reemplazo(d.id), ops = [d.id, ...EJ[d.id].alt];
    abrirHoja('Cambiar ejercicio', `<p class="suave">Solo por hoy, si la máquina está ocupada. Cada ejercicio guarda su propio historial.</p><ul class="lista mt">${ops.map((o) => `<li><span>${EJ[o].n}<small>${EJ[o].m} · ${EJ[o].tips[0]}</small></span><button type="button" class="btn ${o === act ? '' : 'pri'}" data-accion="elegir-ej" data-id="${d.id}" data-por="${o}"${o === act ? ' disabled' : ''}>${o === act ? 'Actual' : 'Usar'}</button></li>`).join('')}</ul>`);
  },
  'elegir-ej'(d) { const c = (estado.rutinas.cambios[hoy()] ??= {}); if (d.por === d.id) delete c[d.id]; else c[d.id] = d.por; hoja.close(); guardar('rutinas'); render(); },
  // Comida
  porcion: (d) => abrirPorcion(d.id), sumar(d) { const a = buscarId(d.id); if (a) registrar(porcionBase(a)); },
  atajo(d) { por.modo = d.modo === 'g' || d.modo === 'u' ? d.modo : Number(d.modo); por.n = Number(d.n); const y = hoja.scrollTop; pintarPorcion(); hoja.scrollTop = y; },
  favorito(d) { const l = estado.comidas.favoritos, i = l.indexOf(d.id); if (i < 0) l.push(d.id); else l.splice(i, 1); guardar('comidas'); render(); },
  'rapido-fav'(d) { const a = estado.comidas.favoritos.map(buscarId).filter(Boolean)[d.i]; registrar(estado.comidas.recientes.find((r) => r.id === a.id) ?? porcionBase(a)); },
  'rapido-rec': (d) => registrar(estado.comidas.recientes[d.i]),
  ejemplo: (d) => registrar(itemEjemplo(EJEMPLOS.find((x) => x.id === d.id))),
  'quitar-comida': (d) => quitarCon(comidaDe(hoy())[d.comida], Number(d.i), ['comidas'], (x) => `Quitado: ${x.nombre}`),
  'borrar-propio'(d) { hoja.close(); quitarCon(estado.comidas.propias, estado.comidas.propias.findIndex((a) => a.id === d.id), ['comidas'], (x) => `Borrado: ${x.nombre}`); },
  'crear-comida': () => abrirAlimento({ nombre: ui.q }),
  'editar-valores'(d) { const p = estado.comidas.propias.find((a) => a.id === d.id); abrirAlimento(p ? normal(p) : buscarId(d.id), p ? 'propio' : 'ajuste'); },
  'quitar-ajuste'(d) { delete estado.comidas.ajustes[d.id]; guardar('comidas'); render(); abrirPorcion(d.id, por?.destino); },
  'guardar-off'(d) { const a = buscarId(d.id); abrirAlimento({ ...a, id: '', nombre: a.marca ? `${a.nombre} (${a.marca})` : a.nombre }); },
  escanear, 'armar-plato'() { plato = { nombre: '', items: [], q: '' }; abrirPlato(); },
  'plato-de'(d) { plato = { nombre: '', items: itemsDe(hoy(), d.id).map((i) => ({ ...i })), q: '' }; abrirPlato(); },
  'plato-elegir'(d) { plato.nombre = $('#plato-nombre').value; abrirPorcion(d.id, 'plato'); }, 'plato-quitar'(d) { plato.nombre = $('#plato-nombre').value; plato.items.splice(Number(d.i), 1); abrirPlato(); },
  // Plan y progreso
  semana(d) { ui.semana = Number(d.n); render(); }, 'ver-dias'(d) { ui.lunes = lunesDe(d.f); ui.dia = d.f; ir('plan', 'diario'); }, 'dia-plan'(d) { ui.dia = d.f; render(); },
  'detalle-dia'(d) { ui.dia = d.f; ir('progreso', 'diario'); },
  'nav-lunes'(d) { ui.lunes = sumarDias(ui.lunes ?? lunesDe(hoy()), 7 * Number(d.n)); render(); }, 'nav-prog'(d) { ui.progLunes = sumarDias(ui.progLunes ?? lunesDe(hoy()), 7 * Number(d.n)); render(); },
  'nav-dia'(d) { const f = ui.dia && ui.dia <= hoy() ? ui.dia : hoy(); ui.dia = sumarDias(f, Number(d.n)); render(); },
  'nav-mes'(d) { const [a, m] = (ui.mes ?? hoy().slice(0, 7)).split('-').map(Number); ui.mes = new Date(Date.UTC(a, m - 1 + Number(d.n), 1)).toISOString().slice(0, 7); render(); },
  'borrar-log'(d) { const l = estado.logs[d.f], x = l[d.k]; delete l[d.k]; guardar('logs'); render(); toast('Registro borrado', 'Deshacer', () => { l[d.k] = x; guardar('logs'); render(); }); },
  // Ajustes
  exportar() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'MC103', version: 2, ...estado }, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `mc103-respaldo-${hoy()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  importar: () => $('#archivo').click(),
  async 'borrar-todo'() {
    if (!confirm('¿Borrar todos los datos de MC103 en este teléfono? No se puede deshacer.')) return;
    PARTES.forEach((p) => { localStorage.removeItem(clave(p)); localStorage.removeItem(`${clave(p)}.dañado`); });
    try { await fotosDB.vaciar(); } catch { /* sin fotos guardadas */ }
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
  sueno(form) {
    const v = leerNum(form.elements.sueno.value, 1);
    if (!(v > 0 && v <= 24)) return mostrarError(form, { campo: form.elements.sueno, error: 'Ingresa las horas, por ejemplo 7,5.' });
    logDe(hoy()).sueno = v; form.elements.sueno.blur();
    if (guardar('logs')) toast('Sueño guardado.');
    render();
  },
  datos(form) {
    const r = leerDatos(form);
    mostrarError(form, r);
    if (r.error) return;
    if (form.dataset.onboarding || r.est.perfil.pesoInicial !== estado.perfil.pesoInicial) r.est.perfil.pesoConfirmado = true;
    estado = r.est; estado.perfil.onboarding = true;
    if (guardar()) toast('Datos guardados. Metas recalculadas.');
    Object.assign(ui, { semana: null, lunes: null, dia: null, fase: null });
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
  porcion(form) {
    if (!(por.n > 0 && por.n <= 5000)) return mostrarError(form, { campo: form.elements.exacto, error: 'Ingresa una cantidad mayor que cero.' });
    const x = calcular(por.a, por.modo, por.n);
    if (por.destino === 'plato') { plato.items.push(x); por = null; abrirPlato(); } else registrar(x);
  },
  alimento(form) {
    const e = form.elements, v = {}, { tipo, id } = form.dataset;
    if (e.nombre && !e.nombre.value.trim()) return mostrarError(form, { campo: e.nombre, error: 'Escribe un nombre.' });
    for (const k of ['kcal', 'p', 'c', 'g', 'sodio']) {
      if (!e[k].value.trim() && !e[k].required) { v[k] = null; continue; }
      v[k] = leerNum(e[k].value, k === 'kcal' || k === 'sodio' ? 0 : 1);
      if (!(v[k] >= 0 && v[k] <= 50000)) return mostrarError(form, { campo: e[k], error: 'Revisa este valor: debe ser un número.' });
    }
    const por100 = tipo === 'ajuste' || e.por.value === 'g';
    if (por100 && (v.kcal > 905 || v.p + (v.c ?? 0) + (v.g ?? 0) > 105)) return mostrarError(form, { campo: e.kcal, error: 'Es demasiado para 100 g. ¿Los valores son por porción?' });
    const destino = por?.destino ?? 'comida';
    if (tipo === 'ajuste') { estado.comidas.ajustes[id] = v; if (guardar('comidas')) { render(); abrirPorcion(id, destino); } return; }
    let gu = null;
    if (e.gu.value.trim()) { gu = leerNum(e.gu.value, 1); if (!(gu > 0 && gu <= 5000)) return mostrarError(form, { campo: e.gu, error: 'Revisa los gramos por porción.' }); }
    const l = estado.comidas.propias, i = l.findIndex((a) => a.id === id && tipo === 'propio'), viejo = i >= 0 ? l[i] : null;
    const a = { ...(viejo?.partes && { partes: viejo.partes }), id: viejo?.id ?? `u${Date.now()}`, fuente: 'propio', nombre: e.nombre.value.trim(), por: e.por.value, ...v, u: gu ? [['porción', gu]] : [] };
    if (viejo) l[i] = a; else l.push(a);
    if (guardar('comidas')) { render(); abrirPorcion(a.id, destino); }
  },
  plato(form) {
    const nombre = form.elements.nombre.value.trim();
    if (!plato.items.length) return mostrarError(form, { error: 'Agrega al menos un alimento.' });
    const a = { id: `p${Date.now()}`, fuente: plato.items.some((i) => i.fuente === 'mcd') ? 'mcd' : 'propio', nombre: nombre || plato.items.map((i) => i.nombre).join(' + ').slice(0, 120), por: 'u', u: [], ...sumarItems(plato.items), partes: plato.items.map((i) => `${i.nombre}${i.cant ? ` ${i.cant}` : ''}`) };
    estado.comidas.propias.push(a); estado.comidas.favoritos.push(a.id); plato = null;
    hoja.close();
    if (guardar('comidas')) { ir('comida', 'registro'); toast('Plato guardado en Favoritos: súmalo con un toque.'); }
  },
  'off-texto'(form) { const q = form.elements.q.value.trim(); if (q.length < 2) { ui.off = { msg: 'Escribe al menos 2 letras.', res: [] }; return pintarOff(); } form.elements.q.blur(); consultarOff('texto', q); },
  'off-codigo'(form) { const q = form.elements.codigo.value.replace(/\D/g, ''); if (q.length < 8 || q.length > 14) { ui.off = { msg: 'El código de barras tiene entre 8 y 14 números.', res: [] }; return pintarOff(); } form.elements.codigo.blur(); consultarOff('codigo', q); }
};
async function importar(archivo) {
  try {
    const d = JSON.parse(await archivo.text());
    if (d?.app !== 'MC103') throw new Error('formato');
    if (!confirm('Esto reemplaza los datos actuales de este teléfono por los del respaldo. ¿Continuar?')) return;
    estado = sanear(d);
    hoja.close();
    if (guardar()) toast('Respaldo restaurado.');
    render();
  } catch { hoja.close(); toast('Ese archivo no es un respaldo de MC103.'); }
}

/* ───────────── 10. Eventos y arranque ───────────── */
document.addEventListener('click', (ev) => {
  if (ev.target === hoja) return hoja.close();
  const b = ev.target.closest('[data-accion]');
  if (b) ACCIONES[b.dataset.accion]?.(b.dataset, b);
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); FORMS[ev.target.dataset.form]?.(ev.target); });
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'q') { ui.q = t.value; $('#locales').innerHTML = htmlLocales(); return; }
  if (t.id === 'plato-q') return filtrarPlato(t.value);
  if (t.id === 'exacto') {
    por.modo = t.dataset.modo; por.n = leerNum(t.value, 1) || 0; $('#pv').innerHTML = vistaPrevia();
    document.querySelectorAll('[data-accion=atajo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === por.modo && Number(b.dataset.n) === por.n)));
    return;
  }
  if (t.dataset.c) {
    const v = leerNum(t.value, t.dataset.c === 'kg' ? 1 : 0);
    serieDe(t.dataset)[t.dataset.c] = v >= 0 && v <= 1000 ? v : null;
    guardar('rutinas'); return;
  }
  if (t.dataset.peso) {
    const v = leerNum(t.value, 1), id = t.dataset.peso;
    if (v >= 0 && v <= 1000) estado.rutinas.pesos[id] = v; else delete estado.rutinas.pesos[id];
    guardar('rutinas');
    const s = kg(sugerencia(estado, id, hoy()).kg);
    document.querySelectorAll(`[data-c=kg][data-ej="${id}"]`).forEach((i) => { i.placeholder = s; });
    return;
  }
  const form = t.closest('form[data-form=datos]'), r = form && leerDatos(form);
  if (r?.est) $('#previa').innerHTML = previaHTML(r.est);
});
document.addEventListener('change', (ev) => { if (ev.target.id === 'archivo' && ev.target.files[0]) { importar(ev.target.files[0]); ev.target.value = ''; } });
document.addEventListener('toggle', (ev) => { const k = ev.target.dataset?.k; if (k) ui.abiertos[ev.target.open ? 'add' : 'delete'](k); }, true);
document.addEventListener('pointermove', leerGrafico);
document.addEventListener('pointerdown', leerGrafico);
hoja.addEventListener('close', () => {
  apagarCamara();
  if (hoja.open) return;                                   // se reabrió antes de llegar el evento
  hoja.innerHTML = ''; por = null; plato = null;
  if (!estado.perfil.onboarding) { estado.perfil.onboarding = true; guardar('perfil'); render(); }
});
// Cambio de día con la app abierta, y cambios hechos en otra pestaña.
const revisarDia = () => { if (!document.hidden && fechaVista !== hoy()) { ui.comida = comidaPorHora(); render(); } };
document.addEventListener('visibilitychange', () => { revisarDia(); if (!document.hidden && crono.corre) latido(); });
setInterval(revisarDia, 30000);
addEventListener('storage', (ev) => { if (!ev.key || PARTES.some((p) => ev.key === clave(p))) { estado = cargar(); render(); } });

render();
if (!estado.perfil.onboarding) abrirOnboarding();
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator) {
  // La versión nueva se activa sola (skipWaiting) y la página se recarga una vez para usarla.
  const habia = !!navigator.serviceWorker.controller;
  let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargando) { recargando = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => { /* sin SW la app funciona igual, solo que con conexión */ });
}

/* API de consola para revisar cálculos. */
window.MC103 = { get estado() { return estado; }, tmb, grasaNavy, metasPara, metasDia, ritmo, proyeccion, pesoPromedio, proteinaMeta, cumplimiento, fases, semanas, fotosDB, MODOS };
