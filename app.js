/* MC103 · Interfaz: vistas, acciones, buscador y arranque. Los datos viven solo en este dispositivo. */
import { ALIMENTOS, CATEGORIAS, COMBOS, COMIDAS, EJEMPLOS } from './data-foods.js';
import { CALENTAMIENTO, CARDIO_CASA, DISCOS, EJ, ESTIRAMIENTO, IMAGENES, MODOS, REGLAS, SESIONES, enCasa, equipoDe, imagenDe } from './data-workouts.js';
import {
  ANIMO, CAMPOS_CONFIG, CAMPOS_CUERPO, CAMPOS_MEDIDAS, DIAS, HABITOS, SECTORES, esquemaEj, habitosDe, sector, MESES, META_RACHA, MOMENTOS, PARTES, TODOS, altaProteina, bajaKcal, cargar, checklist, clave, cumplimiento, diaSemana, difDias,
  NOTA_MAX, calcularDiscos, cargaDe, focoSemana, resumenSemana, GASTO, gastoReal, pesoComiendo, cambioTendencia, serieTendencia, tendenciaEn, tramosPeso, mejorQue, record, records, serieTxt, ejerciciosDe, elegido, opcionesDe, repsDe, sesionElegida, ultimaMedida, esFecha, esc, faseDe, fases, fechaCorta, fechaLarga, fmt, fotosDB, grasaNavy, grasas, grupo, guardarEstado, hoy, itemsDia, kcalExtra, EXTRAS, extraDia, ajusteSuave, medallas, mejorRacha, proximaFoto, tendencia,
  leerNum, lunesDe, mayor, medidasActuales, metasDia, metasMacros, metasPara, minutosFuerza, modoDe, movimiento, pesajes, pesajesPrevios, pesoActual, pesoIdeal, pesoMeta,
  pesoPromedio, proteinaMeta, proyeccion, racha, ritmo, sanear, semaforo, semanas, sesionDe, sugerencia, sumarDias, tipoDia, tmb, totales, valido, volumen
} from './motor.js';
import { aros, barra, cajita, chip, datos, dona, esfera, grafico, leerGrafico, mini, pildoras, punto } from './esquemas.js';
import { crearExtras } from './extras.js';
import { crearAsistente } from './asistente.js';
import { crearRecordatorios } from './recordatorios.js';

/* ───────────── 1. Estado de la app ───────────── */
let estado = cargar();
const SUBS = {
  hoy: [['resumen', 'Hoy']],
  rutina: [['hoy', 'Hoy'], ['semana', 'Semana'], ['ejercicios', 'Ejercicios'], ['fases', 'Fases'], ['planb', 'Plan B']],
  comida: [['registro', 'Registro'], ['buscar', 'Buscar'], ['mcd', "McDonald's"], ['guia', 'Guía'], ['compras', 'Compras']],
  plan: [['mensual', 'Mensual'], ['semanal', 'Semanal'], ['diario', 'Diario']],
  progreso: [['peso', 'Peso'], ['diario', 'Diario'], ['semanal', 'Semanal'], ['mensual', 'Mensual'], ['records', 'Récords'], ['medidas', 'Medidas'], ['fotos', 'Fotos'], ['logros', 'Logros']]
};
/* Navegación: cada sección agrupa sus vistas en pocas píldoras; si un grupo tiene varias, aparecen debajo. */
const GRUPOS = {
  hoy: [],
  rutina: [['Hoy', 'rutina/hoy'], ['Semana', 'rutina/semana', 'rutina/fases'], ['Ejercicios', 'rutina/ejercicios', 'rutina/planb']],
  comida: [['Mi día', 'comida/registro'], ['Agregar', 'comida/buscar'], ['Ideas', 'comida/guia', 'comida/mcd'], ['Compras', 'comida/compras']],
  progreso: [['Peso', 'progreso/peso'], ['Historial', 'progreso/semanal', 'progreso/mensual', 'progreso/diario'], ['Cuerpo', 'progreso/medidas', 'progreso/fotos'], ['Logros', 'progreso/records', 'progreso/logros'], ['Plan', 'plan/mensual', 'plan/semanal', 'plan/diario']]
};
GRUPOS.plan = GRUPOS.progreso;
const RUTAS = { 'rutina/semana': 'Esta semana', 'rutina/fases': 'Fases', 'rutina/ejercicios': 'Todos', 'rutina/planb': 'Plan B en casa', 'comida/guia': 'Platos', 'comida/mcd': "McDonald's", 'progreso/semanal': 'Semana', 'progreso/mensual': 'Mes', 'progreso/diario': 'Día', 'progreso/medidas': 'Medidas', 'progreso/fotos': 'Fotos', 'progreso/records': 'Récords', 'progreso/logros': 'Medallas', 'plan/mensual': 'Ruta', 'plan/semanal': 'Semanas', 'plan/diario': 'Días' };
const TITULOS = { hoy: 'Hoy', rutina: 'Rutina', comida: 'Comida', plan: 'Plan', progreso: 'Progreso' };
const comidaPorHora = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? 'desayuno' : h >= 11 && h < 17 ? 'almuerzo' : 'once'; };
const momentoAhora = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'manana' : h >= 12 && h < 20 ? 'tarde' : 'noche'; };
const ui = {
  tab: 'hoy', sub: Object.fromEntries(Object.entries(SUBS).map(([k, v]) => [k, v[0][0]])),
  comida: comidaPorHora(), abiertos: new Set([`mom-${momentoAhora()}`]), fase: null, diaRutina: null, sesionB: null,
  semana: null, lunes: null, dia: null, progLunes: null, mes: null, ayer: false, cat: '', filtros: new Set(), q: '', off: { msg: '', res: [] }
};
/* Lee la dirección (#comida/buscar). '#hoy/checklist' lleva a la lista dentro de Hoy. */
function leerRuta() {
  const [t, s] = location.hash.slice(1).split('/');
  if (!SUBS[t]) return false;
  ui.tab = t; if (SUBS[t].some(([id]) => id === s)) ui.sub[t] = s;
  return true;
}
leerRuta();
let fechaVista = hoy();

const $ = (s, r = document) => r.querySelector(s);
function guardar(...partes) {
  const ok = guardarEstado(estado, partes);
  if (!ok) { hoja.close(); toast('No se pudo guardar: revisa el espacio o el modo incógnito.'); }
  X.vigilar();
  return ok;
}
const logDe = (f) => (estado.logs[f] ??= {});
const comidaDe = (f) => (estado.comidas.dias[f] ??= Object.fromEntries(COMIDAS.map((m) => [m.id, []])));
const itemsDe = (f, m) => estado.comidas.dias[f]?.[m] ?? [];
/* Día que se está editando: Checklist, Comida y la rutina del día aceptan cualquier fecha pasada (ui.ayer la guarda); el resto es hoy. */
const ayer = () => sumarDias(hoy(), -1);
const fDia = () => (ui.ayer && (ui.tab === 'comida' || ui.tab === 'hoy' || (ui.tab === 'rutina' && ['hoy', 'ejercicios'].includes(ui.sub.rutina))) ? ui.ayer : hoy());
const mcdSemana = () => estado.comidas.mcd[lunesDe(fDia())] ?? 0;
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
const LUCES = { verde: 'mucha proteína o muy liviano', amarillo: 'porción controlada', rojo: 'alta densidad calórica' };
const leyendaLuces = '<p class="suave leyenda-luces"><span><i class="luz verde"></i>Proteico o liviano</span><span><i class="luz amarillo"></i>Porción justa</span><span><i class="luz rojo"></i>Calórico</span></p>';
function filaAlimento(a) {
  const fav = estado.comidas.favoritos.includes(a.id), base = a.por === 'g' ? `por 100 ${a.ml ? 'ml' : 'g'}` : 'por porción';
  const luz = semaforo(a);
  return `<li><button type="button" class="alimento" data-accion="porcion" data-id="${esc(a.id)}"><i class="luz ${luz}" role="img" aria-label="${LUCES[luz]}"></i>${esc(a.nombre)}${a.marca ? ` <span class="suave">${esc(a.marca)}</span>` : ''}<small class="num">${macros(a)} ${base}</small>${etiquetas(a)}</button>
    <button type="button" class="estrella" data-accion="favorito" data-id="${esc(a.id)}" aria-pressed="${fav}" aria-label="Favorito: ${esc(a.nombre)}">${ESTRELLA}</button></li>`;
}
const selectorComida = () => `<div><p class="suave" style="margin-bottom:6px">Sumar a</p>${pildoras(COMIDAS.map((m) => [m.id, m.nombre]), ui.comida, 'sel-comida', 'arena')}</div>`;
function tonoKcal(t, m, base = m) { return t > m * 1.05 ? 'rojo' : t >= base * 0.75 ? 'verde' : 'amarillo'; }
function esferasMacros(tam = 104) {
  const t = totales(itemsDia(estado, fDia())), m = Math.round(metasDia(estado, fDia()).kcal), p = proteinaMeta(estado), rk = m - t.kcal, rp = Math.round(p - t.p);
  return `<div class="trio">${esfera({ pct: t.kcal / m, valor: fmt(Math.abs(rk)), etiqueta: rk < 0 ? 'kcal de más' : 'kcal quedan', sub: `de ${fmt(m)}`, tono: tonoKcal(t.kcal, m, metasDia(estado, fDia()).base), tam })}
    ${esfera({ pct: t.p / p, valor: rp > 0 ? `${fmt(rp)} g` : '✓', etiqueta: rp > 0 ? 'proteína falta' : 'proteína', sub: `de ${fmt(p)} g`, tono: rp > p * 0.1 ? 'amarillo' : 'verde', tam })}</div>`;
}
function avisoPiso() {
  const f = hoy(), m = metasDia(estado, f), k = estado.config;
  if (f >= k.meta) return '<p class="nota amarillo"><b>Llegaste a la fecha meta.</b> Las calorías pasan a mantención. Define una nueva fecha en Ajustes si quieres seguir.</p>';
  if (!m.enPiso) return '';
  const r = ritmo(estado, f), fin = proyeccion(estado, f).at(-1).peso;
  return `<p class="nota amarillo"><b>Piso de seguridad: ${fmt(m.base)} kcal.</b> La meta pediría ${fmt(m.teorico)} (${gsem(r.requerido)}). Con el piso ${r.estimado > 0 ? 'bajarías' : 'subirías'} unos <b>${gsem(r.estimado)}</b> y llegarías con cerca de <b>${fmt(fin, 1)} kg</b>.</p>`;
}
const leyendaTonos = (l) => `<p class="leyenda-tonos">${l.map(([t, n]) => `<span class="${t}"><i></i>${n}</span>`).join('')}</p>`;
const diaTxt = () => (ui.ayer === ayer() ? 'ayer' : `el ${DIAS[diaSemana(ui.ayer)].toLowerCase()} ${fechaCorta(ui.ayer)}`);
/* Un día por vez, con flechas; tocar la fecha abre el calendario. */
const selectorDia = () => { const f = fDia(), n = ui.ayer ? (ui.ayer === ayer() ? 'Ayer' : DIAS[diaSemana(f)]) : 'Hoy';
  return `<div><div class="navega dia-nav${ui.ayer ? ' pasado' : ''}"><button type="button" class="btn" style="padding:0" data-accion="dia-mover" data-n="-1" aria-label="Día anterior">‹</button><label class="otro-dia"><span><b>${n}</b> ${n === 'Hoy' || n === 'Ayer' ? `${DIAS[diaSemana(f)].toLowerCase()} ` : ''}${fechaCorta(f)}<i aria-hidden="true"></i></span><input type="date" id="otro-dia" aria-label="Elegir otro día" max="${hoy()}" value="${f}"></label><button type="button" class="btn" style="padding:0" data-accion="dia-mover" data-n="1" aria-label="Día siguiente"${ui.ayer ? '' : ' disabled'}>›</button></div>${ui.ayer ? `<p class="nota amarillo fila mt"><span><b>Estás editando ${diaTxt()}.</b> Lo que anotes queda en ese día.</span><button type="button" class="btn chico" data-accion="dia-edit" data-id="hoy">Ir a hoy</button></p>` : ''}</div>`; };
const plegado = (k, titulo, cuerpo) => `<details class="tarjeta acordeon plegado" data-k="${k}"${abierto(k)}><summary><span>${titulo}</span></summary><div class="cuerpo">${cuerpo}</div></details>`;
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
const listaHoy = () => { const sid = sesionDe(estado, fDia()); return sid ? ejerciciosDe(sid, faseDe(estado, fDia()).n, modoDe(estado, fDia()) === 'casa') : []; };
const reemplazo = (id) => elegido(estado, fDia(), id, listaHoy());
/* Las tres opciones de un lugar de la rutina de hoy, con la actual y su posición. */
function trioDe(orig) {
  const ops = opcionesDe(listaHoy())[orig] ?? [orig], act = reemplazo(orig), i = ops.indexOf(act);
  return { ops, act, i };
}
/* Guarda el cambio de hoy; si coincide con lo que tocaría por defecto, no deja registro. */
function usarHoy(orig, id) {
  const c = (estado.rutinas.cambios[fDia()] ??= {}), l = listaHoy();
  delete c[orig];
  if (elegido(estado, fDia(), orig, l) !== id) c[orig] = id;
}
/* Pasa a la siguiente opción del trío, saltando las que ya están en otro lugar de la sesión. */
function siguiente(orig) {
  const { ops, i } = trioDe(orig), otros = new Set(listaHoy().filter((x) => x.id !== orig).map((x) => reemplazo(x.id)));
  for (let n = 1; n <= ops.length; n++) { const id = ops[(i + n) % ops.length]; if (!otros.has(id)) return id; }
  return ops[0];
}
const lineaRecord = (id) => { const r = record(estado, id); return r ? `<button type="button" class="linea-record" data-accion="ver-record" data-id="${id}"><span aria-hidden="true">🏆</span><span>${r.hitos.length ? 'Récord' : 'Mejor serie'}: <b class="num">${serieTxt(id, r.mejor)}</b><small class="num">${fechaCorta(r.f)}</small></span><b aria-hidden="true">›</b></button>` : ''; };
/* Qué cambió entre la primera sesión y la mejor serie. */
function avance({ id, inicio: a, mejor: m }) {
  const x = EJ[id], d = Math.round((m.kg - a.kg) * 10) / 10, n = m.reps - a.reps;
  return d ? `${d > 0 ? '+' : '−'}${kg(Math.abs(d))} kg${x.ayuda ? ' de ayuda' : ''}` : n > 0 ? `+${fmt(n)} ${x.seg ? 's' : n === 1 ? 'rep' : 'reps'}` : '';
}
function abrirRecord(id) {
  const r = record(estado, id), x = EJ[id];
  if (!r) { hoja.close(); return; }
  const peso = !!x.ayuda || r.h.some((q) => q.mejor.kg > 0), pts = r.h.map((q) => ({ f: q.f, v: peso ? q.mejor.kg : q.mejor.reps })), a = r.h[0].f, z = r.h.at(-1).f, hitos = new Set(r.hitos.map((q) => q.f)), av = avance(r);
  const que = peso ? (x.ayuda ? 'Kilos de ayuda' : 'Kilos de tu mejor serie') : x.seg ? 'Segundos' : 'Repeticiones';
  abrirHoja(x.n, `<div class="record-top"><span aria-hidden="true">🏆</span><div><b class="num">${serieTxt(id, r.mejor)}</b><p class="suave num">${fechaCorta(r.f)}${av ? ` · ${av} desde que partiste` : r.h.length > 1 ? ' · tu marca de partida' : ' · primera sesión'}</p></div></div>
    ${r.h.length > 1 ? `<h3 class="mt">${que}</h3>${grafico({ desde: a, hasta: z, ejeX: [[a, fechaCorta(a)], [z, fechaCorta(z)]], aria: `${que} por sesión en ${x.n}`, unidad: peso ? ' kg' : x.seg ? ' s' : ' reps', capas: [{ nombre: x.ayuda ? 'Mientras más baja, mejor' : 'Mejor serie de cada sesión', tono: 'verde', puntos: true, fin: true, pts }] })}` : '<p class="nota beige mt">Con tu próxima sesión de este ejercicio aparece el gráfico.</p>'}
    <h3 class="mt">Sesiones</h3><ul class="lista">${[...r.h].reverse().slice(0, 12).map((q) => `<li><span style="flex:1">${fechaCorta(q.f)}${hitos.has(q.f) ? ` ${chip('Récord', 'verde')}` : ''}<small class="num">${q.s.map((s) => `${serieTxt(id, s)}${s.rir === undefined ? '' : ` (+${RESERVA[s.rir].replace('+', '')})`}`).join(', ')}</small></span><button type="button" class="btn chico" data-accion="borrar-sesion" data-id="${id}" data-f="${q.f}" aria-label="Borrar la sesión del ${fechaCorta(q.f)}">Borrar</button></li>`).join('')}</ul>
    ${r.h.some((q) => q.s.some((s) => s.rir !== undefined)) ? '<p class="suave mt">Entre paréntesis, las repeticiones que te quedaban.</p>' : ''}<p class="suave mt">Si anotaste mal un peso, borra esa sesión y el récord se recalcula.</p>
    <button type="button" class="btn ancho mt" data-accion="ficha" data-id="${id}">Ver cómo se hace</button>`);
}
const conSeries = (id) => !!estado.rutinas.registros[fDia()]?.[id]?.s?.some((s) => s?.ok);
const repsTxt = (x, [a, b]) => `${a}–${b}${x.seg ? ' s' : ''}${x.lado ? ' por lado' : ''}`;

/* Lo sugerido hoy para un ejercicio cualquiera, según la fase actual. */
const esquemaHoy = (id) => esquemaEj(id, faseDe(estado, fDia()).n);
/* Movimiento en dos tiempos: una imagen con ambas posiciones que se alterna como un gif. Tocarla la pausa. */
function demo(id, archivo) {
  const { src, equivale } = archivo ? { src: `ejercicios/${archivo}.webp` } : imagenDe(id), n = EJ[id]?.n ?? id, fijo = ['plancha', 'plancha_lat'].includes(id);
  return `<div class="demo"><button type="button" class="${fijo ? 'fija' : ''}" data-accion="demo" style="background-image:url(${src})" aria-label="Movimiento de ${n}. Toca para pausar" aria-pressed="false"></button><small>${fijo ? 'Mantén la posición' : 'Toca para pausar'}${equivale ? ' · Movimiento equivalente, cambia el equipo' : ''}</small></div>`;
}
const metaEj = (x, reps, slot, sug) => `<div class="meta-ej"><span><b class="num">${slot.series}</b>series</span><span><b class="num">${reps[0]}–${reps[1]}</b>${x.seg ? 'segundos' : 'reps'}${x.lado ? '<br>por lado' : ''}</span><span><b class="num">${sug.kg ? kg(sug.kg) : '—'}</b>${sug.kg ? (x.ayuda ? 'kg de ayuda' : 'kg sugeridos') : 'peso corporal'}</span><span><b class="num">${slot.desc || '—'}</b>${slot.desc ? 's descanso' : 'pasa al par'}</span></div>`;
const comoHacer = (x) => `<ul class="como">${x.tips.map((t) => `<li>${t}</li>`).join('')}<li class="mal"><b>Error común:</b> ${x.err}</li></ul>`;
const CREDITO = '<p class="suave c credito">Ilustraciones: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>), adaptadas, y dibujos propios.</p>';
/* ── Ayudas para entrenar: nota fija, discos y esfuerzo ── */
const kd = (n) => fmt(n, n % 1 ? (Math.round(n * 100) % 10 ? 2 : 1) : 0);
const notaEj = (id) => { const n = estado.rutinas.notas[id]; return n ? `<button type="button" class="nota-ej" data-accion="nota-ej" data-id="${id}" aria-label="Editar nota"><i aria-hidden="true">📌</i><span>${esc(n)}</span></button>` : ''; };
const ayudasEj = (id) => {
  const n = estado.rutinas.notas[id];
  return n && !cargaDe(estado, id) ? '' : `<div class="botones ayudas">${n ? '' : `<button type="button" class="btn chico" data-accion="nota-ej" data-id="${id}">📌 Agregar nota</button>`}${cargaDe(estado, id) ? `<button type="button" class="btn chico" data-accion="discos" data-id="${id}">Calcular discos</button>` : ''}</div>`;
};
const RESERVA = ['0', '1', '2', '3', '4+'];
const filaEsfuerzo = (id, n, s) => `<div class="esfuerzo"><span>¿Cuántas más podías hacer?</span><div>${RESERVA.map((t, v) => `<button type="button" class="btn" data-accion="reserva" data-ej="${id}" data-n="${n}" data-v="${v}" aria-pressed="${s?.rir === v}">${t}</button>`).join('')}</div></div>`;
let disco = null;                                            // { id, total } mientras la hoja de discos está abierta
function dibujoDiscos() {
  const c = cargaDe(estado, disco.id), r = calcularDiscos(disco.total, c.barra, estado.rutinas.discos, c.lados), lado = c.lados === 1 ? 'en total' : 'por lado', ir = (v) => `<button type="button" class="btn" data-accion="discos-total" data-v="${v}">${kd(v)} kg</button>`;
  if (!(disco.total > 0)) return '<p class="suave">Escribe el peso total.</p>';
  if (disco.total < c.barra) return `<p class="nota beige">La barra sola ya pesa ${kd(c.barra)} kg.</p>`;
  if (!r.exacto) return `<p class="nota beige">Con tus discos no se arma ${kd(disco.total)} kg exacto. Lo más cercano:</p><div class="botones mt">${[r.menor, r.mayor].filter((v, i, l) => v !== null && l.indexOf(v) === i).map(ir).join('')}</div>`;
  if (!r.por.length) return '<p class="nota verde"><b>Solo la barra</b>, sin discos.</p>';
  const cuenta = [...new Set(r.por)].map((d) => [d, r.por.filter((x) => x === d).length]);
  return `<div class="barra-discos" aria-hidden="true"><i class="eje"></i>${r.por.slice(0, 9).map((d) => `<i class="disco d${DISCOS.indexOf(d)}">${kd(d)}</i>`).join('')}<i class="punta"></i></div><p class="c"><b class="num">${cuenta.map(([d, n]) => `${n} de ${kd(d)}`).join(' + ')}</b> kg ${lado}</p>`;
}
function abrirDiscos(id, total) {
  const c = cargaDe(estado, id), s = estado.rutinas.registros[fDia()]?.[id]?.s.filter((q) => q.kg).at(-1)?.kg;
  disco = { id, total: total ?? s ?? sugerencia(estado, id, fDia()).kg };
  abrirHoja('Calcular discos', `<p class="suave">${EJ[id].n}</p><div class="campos mt"><label class="campo">Peso total (kg)<input id="disco-total" inputmode="decimal" autocomplete="off" value="${kd(disco.total)}"></label><label class="campo">${c.fija ? 'Peso propio (kg)' : 'Barra vacía (kg)'}<input id="disco-barra" inputmode="decimal" autocomplete="off" value="${kd(c.barra)}"></label></div>
    <div id="disco-dibujo" class="mt" aria-live="polite">${dibujoDiscos()}</div>
    ${c.fija ? '<p class="suave mt">En máquinas y Smith el peso propio cambia según la marca. Si no lo sabes, deja 0 y cuenta solo los discos.</p>' : ''}
    <h3 class="mt">Discos que hay en tu gimnasio</h3><div class="botones" id="disco-hay">${DISCOS.map((d) => `<button type="button" class="btn" data-accion="disco-hay" data-v="${d}" aria-pressed="${estado.rutinas.discos.includes(d)}">${kd(d)}</button>`).join('')}</div>`);
}
const pintarDiscos = () => { $('#disco-dibujo').innerHTML = dibujoDiscos(); };
function abrirNota(id) {
  const n = estado.rutinas.notas[id] ?? '';
  abrirHoja('Nota del ejercicio', `<p class="suave">${EJ[id].n}. La verás cada vez que te toque.</p><form data-form="nota-ej" data-id="${id}" novalidate class="mt"><label class="campo todo">Tu nota<textarea name="nota" rows="3" maxlength="${NOTA_MAX}" placeholder="Ej.: asiento en el 4, agarre ancho">${esc(n)}</textarea></label><button class="btn pri ancho mt">Guardar nota</button></form>${n ? `<button type="button" class="btn ancho mt" data-accion="borrar-nota" data-id="${id}">Borrar nota</button>` : ''}`);
}
const sumadosHoy = () => estado.rutinas.sumados[fDia()] ?? [];
function abrirFicha(id) {
  const x = EJ[id], s = esquemaHoy(id), sug = sugerencia(estado, id, fDia()), sid = sesionDe(estado, fDia()), plan = sid ? ejerciciosDe(sid, faseDe(estado, fDia()).n, modoDe(estado, fDia()) === 'casa').some((q) => reemplazo(q.id) === id) : false, ya = sumadosHoy().includes(id);
  abrirHoja(x.n, `<p>${chip(x.m, x.t === 'c' ? 'rojo' : x.t === 'k' ? 'verde' : 'beige')}</p>${demo(id)}${metaEj(x, s.reps, s, sug)}${sug.txt ? `<p class="nota ${sug.sube ? 'verde' : 'beige'} mt">${sug.txt}</p>` : ''}
    <h3 class="mt">¿Cómo se hace?</h3>${comoHacer(x)}
    ${plan ? '<p class="nota verde mt">Ya está en tu rutina de hoy.</p>' : `<button type="button" class="btn ${ya ? '' : 'pri'} ancho mt" data-accion="sumar-ej" data-id="${id}">${ya ? 'Quitar de hoy' : '+ Agregar a hoy'}</button>`}
    <h3 class="mt">Alternativas</h3><div class="botones">${x.alt.map((a) => `<button type="button" class="btn chico" data-accion="ficha" data-id="${a}">${EJ[a].n}</button>`).join('')}</div>`);
}

function tarjetaEj(slot, i, indice) {
  const id = reemplazo(slot.id), x = EJ[id], f = fDia(), reg = estado.rutinas.registros[f]?.[id], sug = sugerencia(estado, id, f);
  const reps = repsDe(slot, id), trio = slot.sumado ? null : trioDe(slot.id), fijo = !slot.sumado && (estado.rutinas.preferidos[slot.id] ?? slot.id) === id;
  const hechas = reg?.s.filter((s) => s.ok).length ?? 0, k = `ej-${slot.id}`;
  return `<section class="tarjeta ej-caja"><details class="acordeon ej${trio ? ' con-rota' : ''}" data-k="${k}"${abierto(k)}><summary><i class="mini-ej" style="background-image:url(${imagenDe(id).src})" aria-hidden="true"></i><span>${slot.par ? `<span class="par">${slot.par}</span>` : ''}${chip(x.m, x.t === 'c' ? 'rojo' : x.t === 'k' ? 'verde' : 'beige')} ${chip(hechas >= slot.series ? `✓ ${hechas}/${slot.series}` : `${hechas}/${slot.series}`, hechas >= slot.series ? 'verde' : hechas ? 'amarillo' : 'beige')}<br>${indice}. ${x.n}
      <small class="num">${slot.series} × ${repsTxt(x, reps)} · ${equipoDe(id).n}${slot.desc ? '' : ' · pasa al par'}</small></span></summary>
    <div class="cuerpo">
      <div class="ej-top">${demo(id)}${metaEj(x, reps, slot, sug)}</div>
      ${notaEj(id)}${sug.txt ? `<p class="nota ${sug.sube ? 'verde' : 'beige'}" style="margin-bottom:12px">${sug.txt}</p>` : ''}
      <div class="series"><div class="serie cab"><span>Serie</span><span>${x.ayuda ? 'kg de ayuda' : 'kg'}</span><span>${x.seg ? 'segundos' : 'reps'}</span><span>Hecha</span></div>
      ${Array.from({ length: slot.series }, (_, n) => { const s = reg?.s[n], q = datos({ ej: id, n, series: slot.series, tope: reps[1], desc: slot.desc });
        return `<div class="serie">${x.seg ? `<b>${n + 1}</b>` : `<button type="button" class="num-serie" data-accion="esfuerzo" data-ej="${id}" data-n="${n}" aria-expanded="${ui.esf === `${id}|${n}`}" aria-label="Serie ${n + 1}${s?.rir === undefined ? ', anotar esfuerzo' : `, te quedaban ${RESERVA[s.rir]}`}"><b>${n + 1}</b>${s?.rir === undefined ? '' : `<small>+${s.rir}${s.rir === 4 ? '…' : ''}</small>`}</button>`}<input${q} data-c="kg" inputmode="decimal" autocomplete="off" aria-label="Kilos, serie ${n + 1}" value="${s?.kg != null ? String(s.kg).replace('.', ',') : ''}" placeholder="${kg(sug.kg)}"><input${q} data-c="reps" inputmode="numeric" autocomplete="off" aria-label="${x.seg ? 'Segundos' : 'Repeticiones'}, serie ${n + 1}" value="${s?.reps ?? ''}" placeholder="${reps[0]}"><button type="button" class="btn" data-accion="serie"${q} aria-pressed="${!!s?.ok}" aria-label="Serie ${n + 1} hecha">✓</button></div>${ui.esf === `${id}|${n}` && !x.seg ? filaEsfuerzo(id, n, s) : ''}`; }).join('')}</div>
      ${slot.desc ? `<div class="sep">${bloqueCrono(slot.id, slot.desc)}</div>` : ''}
      <div class="sep">${ayudasEj(id)}${lineaRecord(id)}<h3>¿Cómo se hace?</h3>${comoHacer(x)}</div>
      <label class="campo sep">${x.ayuda ? 'Ayuda inicial (kg)' : 'Peso inicial (kg), si aún no tienes registros'}<input data-peso="${id}" inputmode="decimal" autocomplete="off" value="${String(estado.rutinas.pesos[id] ?? x.kg).replace('.', ',')}"></label>
      ${slot.sumado ? `<button type="button" class="btn ancho mt" data-accion="sumar-ej" data-id="${slot.id}">Quitar de hoy</button>` : `<button type="button" class="btn ancho mt" data-accion="cambiar" data-id="${slot.id}">Ver todas las opciones</button>${fijo ? '' : `<button type="button" class="btn ancho mt" data-accion="fijar-ej" data-id="${slot.id}">Usar siempre este ejercicio</button>`}`}
    </div></details>${trio ? `<button type="button" class="btn rota" data-accion="rotar" data-id="${slot.id}" aria-label="Cambiar ${x.n} por la opción siguiente. ${trio.i < 0 ? 'Elegiste otro' : `Opción ${trio.i + 1} de ${trio.ops.length}`}"><span aria-hidden="true">⟳</span><small class="num" aria-hidden="true">${trio.i < 0 ? 'Otro' : `${trio.i + 1}/${trio.ops.length}`}</small></button>` : ''}</section>`;
}
function tarjetaVolumen() {
  return `<section class="tarjeta"><div class="fila"><h2>Series de la semana</h2><span class="suave">por músculo</span></div><div class="seis mt">${volumen(estado, lunesDe(hoy())).map((v) => {
    const p = v.plan ? v.hechas / v.plan : 0;
    return `<div>${esfera({ pct: p, valor: v.hechas, etiqueta: '', tono: p >= 1 ? 'verde' : p > 0 ? 'amarillo' : 'beige', tam: 48, aria: `${v.n}: ${v.hechas} de ${v.plan} series` })}<b>${v.n}</b><small class="num">de ${v.plan}</small></div>`; }).join('')}</div></section>`;
}
function esquemaBloques(sid, lista, casa) {
  const s = SESIONES[sid];
  const b = s.cardioSolo ? s.bloques : [['Calentar', 5], ['Fuerza', minutosFuerza(lista)], ['Cardio', s.cardio.min], ['Estirar', 5]];
  const total = b.reduce((n, x) => n + x[1], 0), tonos = ['amarillo', s.cardioSolo ? 'verde' : 'rojo', 'verde', 'beige'];
  return `<section class="tarjeta"><ol class="bloques">${b.map(([n, m], i) => `<li class="${tonos[i]}"><b class="num">${m}'</b>${n}</li>`).join('')}</ol>
    <p class="suave c mt num">Sesión de ${total} min${s.cardioSolo || casa ? '' : ` + ${REGLAS.trasladoMin} de traslado = ${total + REGLAS.trasladoMin} de ${REGLAS.topeMin} min`}</p></section>`;
}
const pasoLibre = (id, n, d, min, img) => { const k = `paso-${id}`; return `<details class="tarjeta acordeon" data-k="${k}"${abierto(k)}><summary><span>${n}<small class="suave num" style="display:block;font-weight:500">${min} min</small></span></summary><div class="cuerpo">${img ? demo(n, img) : ''}<p style="margin-bottom:12px">${d}</p>${bloqueCrono(id, min * 60)}</div></details>`; };
function sesionInteractiva(sid, casa) {
  const s = SESIONES[sid], fase = faseDe(estado, fDia()), l = ejerciciosDe(sid, fase.n, casa);
  if (s.cardioSolo) return `${esquemaBloques(sid, l, casa)}${s.pasos.map((p) => pasoLibre(p.id, p.n, p.d, p.min, p.img)).join('')}${bloqueMas(sid, l, casa)}
    ${s.chequeo ? `<section class="tarjeta"><h2>Chequeo semanal</h2><p class="suave">Mismo día, en ayunas y con la cinta sin apretar.</p><div class="botones mt"><button type="button" class="btn pri" data-accion="ir" data-tab="hoy" data-sub="checklist">Pesarme</button><button type="button" class="btn pri" data-accion="medir">Medirme</button></div></section>` : ''}`;
  return `${plegado('antes', `Antes de empezar <small class="num">Calienta 5 min · sesión de ${minutosFuerza(l) + 10 + s.cardio.min} min</small>`, `${esquemaBloques(sid, l, casa)}<p class="nota amarillo mt"><b>Calentamiento.</b> ${CALENTAMIENTO}</p>`)}
    ${!casa && fase.n === 3 ? '<p class="nota beige"><b>Superseries:</b> haz una serie de A1, pasa directo a A2 y ahí descansas. Repite hasta completar las rondas.</p>' : ''}
    <div class="fila"><h2>${sid === sesionDe(estado, fDia()) ? (ui.ayer ? 'Ejercicios de ese día' : 'Ejercicios de hoy') : 'Ejercicios'}</h2><button type="button" class="btn chico" data-accion="variar">⟳ Variar todo</button></div>
    <p class="suave" style="margin-top:-8px">¿Falta una máquina? Toca <b>⟳</b> para cambiarla.</p>
    ${l.map((x, i) => tarjetaEj(x, i, i + 1)).join('')}${bloqueMas(sid, l, casa)}
    ${pasoLibre('cardio', casa ? 'Cardio en casa o calle' : 'Cardio final', casa ? CARDIO_CASA : s.cardio.f[fase.n - 1], s.cardio.min, /camina|trotadora|intervalos/i.test(casa ? CARDIO_CASA : s.cardio.f[fase.n - 1]) ? 'caminata' : null)}
    <p class="nota beige"><b>Estiramiento.</b> ${ESTIRAMIENTO}</p>`;
}
/* Ejercicios sumados por gusto y los opcionales de la sesión: suman series, pero no bajan el avance si no se hacen. */
function bloqueMas(sid, l, casa) {
  const s = SESIONES[sid], en = new Set(l.flatMap((x) => [x.id, reemplazo(x.id)])), mios = sumadosHoy().filter((id) => !en.has(id)), ops = ((casa ? s.masCasa : s.mas) ?? []).filter((id) => !en.has(id) && !mios.includes(id));
  return `${mios.map((id, i) => tarjetaEj({ ...esquemaHoy(id), sumado: true }, i, l.length + i + 1)).join('')}
    ${ops.length ? `<details class="tarjeta acordeon" data-k="mas"${abierto('mas')}><summary><span>Suma si te queda tiempo<small class="suave" style="display:block;font-weight:500">Opcionales, no bajan tu avance</small></span></summary><div class="cuerpo">${listaPlan(ops.map((id) => esquemaHoy(id)))}<button type="button" class="btn ancho mt" data-accion="biblioteca">Ver todos los ejercicios</button></div></details>` : '<button type="button" class="btn ancho" data-accion="biblioteca">+ Agregar otro ejercicio</button>'}`;
}
/* Los 7 días de la semana, cada uno se despliega con sus ejercicios. */
function planSemanal() {
  return `<section class="tarjeta"><div class="fila"><h2>Plan semanal</h2><button type="button" class="btn txt chico" data-accion="ir" data-tab="rutina" data-sub="semana">Ver detalle</button></div>${semanaDe(lunesDe(hoy())).map((d) => {
    const sid = sesionDe(estado, d), s = nombreSesion(d), k = `sem-${d}`, h = estado.logs[d]?.mision?.hecho, casa = modoDe(estado, d) === 'casa';
    return `<details class="dia-plan" data-k="${k}"${abierto(k)}><summary><span>${DIAS[diaSemana(d)]} ${Number(d.slice(8))}<small>${s.nombre}</small></span>${chip(h ? '✓ Hecho' : d === hoy() ? 'Hoy' : d < hoy() ? 'Sin marcar' : 'Pendiente', h ? 'verde' : d === hoy() ? 'amarillo' : 'beige')}</summary>${sid ? (SESIONES[sid].cardioSolo ? `<ul class="lista">${SESIONES[sid].pasos.map((p) => `<li><span>${p.n}</span><span class="suave num">${p.min} min</span></li>`).join('')}</ul>` : listaPlan(sesionElegida(estado, d))) : `<p class="suave" style="padding-bottom:12px">${s.foco}</p>`}</details>`; }).join('')}</section>`;
}
const deHoyIds = () => { const sid = sesionDe(estado, fDia()); return sid ? ejerciciosDe(sid, faseDe(estado, fDia()).n, modoDe(estado, fDia()) === 'casa').map((x) => x.id) : []; };
const botonHecho = () => { const h = !!estado.logs[fDia()]?.mision?.hecho; return `<button type="button" class="btn ancho pri" data-accion="hecho" aria-pressed="${h}">${h ? '✓ Entrenamiento completado' : 'Marcar entrenamiento completado'}</button>`; };
const selectorModo = () => pildoras(['gym', 'casa', 'cardio'].map((m) => [m, { gym: 'Gymathius', casa: 'Plan B', cardio: 'Cardio' }[m]]), modoDe(estado, fDia()), 'modo');
const tambien = (l) => { const o = opcionesDe(l); return l.map((x) => ({ ...x, otras: o[x.id].slice(1) })); };
const listaPlan = (l) => `<ul class="lista lista-ej">${l.map((s) => `<li><button type="button" data-accion="ficha" data-id="${s.id}"><i style="background-image:url(${imagenDe(s.id).src})" aria-hidden="true"></i><span>${s.par ? `<span class="par">${s.par}</span>` : ''}${EJ[s.id].n}<small>${EJ[s.id].m}</small><small class="num">${s.series} × ${repsTxt(EJ[s.id], s.reps)}</small>${s.otras ? `<small>También: ${s.otras.map((o) => EJ[o].n).join(' o ')}</small>` : ''}</span><b aria-hidden="true">›</b></button></li>`).join('')}</ul>`;
function resumenSesion(sid, fase) {
  const s = SESIONES[sid];
  if (s.cardioSolo) return `<h2>${s.nombre}</h2><p class="suave">${s.foco}</p><ul class="lista">${s.pasos.map((p) => `<li><span>${p.n}</span><span class="suave num">${p.min} min</span></li>`).join('')}</ul>`;
  const l = ejerciciosDe(sid, fase), t = minutosFuerza(l) + 10 + s.cardio.min;
  return `<h2>${s.nombre}</h2><p class="suave">${s.foco}</p>${listaPlan(tambien(l))}<p class="mt"><b>Cardio ${s.cardio.min} min:</b> ${s.cardio.f[fase - 1]}</p><p class="suave num">Sesión de ${t} min.</p>`;
}

/* ───────────── 5. Tarjetas de Hoy ───────────── */
const TONO_ANIMO = ['rojo', 'amarillo', 'verde'];
/* Íconos de estado: batería, plato y carita, con tres niveles cada uno. */
function caraAnimo(id, v) {
  const d = id === 'energia' ? `<rect x="5" y="10" width="20" height="13" rx="3"/><path d="M28 14.5v4"/>${Array.from({ length: v }, (_, i) => `<path stroke-width="3.4" d="M${9.8 + i * 5.2} 14.5v4"/>`).join('')}`
    : id === 'hambre' ? `<circle cx="16" cy="16" r="11"/>${v < 3 ? `<path fill="currentColor" stroke="none" d="${v === 1 ? 'M16 9a7 7 0 110 14 7 7 0 010-14z' : 'M9 16a7 7 0 0014 0z'}"/>` : '<path stroke-dasharray="1.5 4" d="M16 10a6 6 0 110 12 6 6 0 010-12z"/>'}`
    : `<circle cx="16" cy="16" r="11"/><path stroke-width="3" d="M12 13.2v.1M20 13.2v.1"/><path d="${['M11.5 21.5q4.5-4 9 0', 'M11.5 20h9', 'M11 18.5q5 5 10 0'][v - 1]}"/>`;
  return `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
}
const formLinea = (nombre, id, ph, valor, reg) => `<form data-form="${nombre}" class="en-linea" novalidate><div class="linea"><input id="${id}" name="${nombre}" inputmode="decimal" autocomplete="off" aria-label="${ph}" placeholder="${ph}" value="${valor}"><button class="btn pri">${reg ? 'Cambiar' : 'Guardar'}</button></div><p class="error" role="alert"></p></form>`;
function filaHabito(h, l) {
  const b = (accion, txt, d = {}) => `<button type="button" class="btn chico" data-accion="${accion}"${datos(d)}>${txt}</button>`;
  const lado = { agua1: h.ok ? '' : b('mas-agua', `+${estado.config.vasoMl} ml`), agua2: h.ok ? '' : b('mas-agua', `+${estado.config.vasoMl} ml`), padel: b('extra', '+ kcal', { id: 'padel' }), mcd: b('ir', `${mcdSemana()}/${estado.config.mcdMax}`, { tab: 'comida', sub: 'mcd' }), rutina: b('ver-rutina', 'Ver'), medidas: h.ok ? '' : b('medir', 'Medirme'),
    almuerzo: b('agregar-a', '+ Agregar', { id: 'almuerzo' }), once: b('agregar-a', '+ Agregar', { id: 'once' }), prot: b('ir', 'Ideas', { tab: 'comida', sub: 'guia' }), kcal: b('ir', 'Ver', { tab: 'comida', sub: 'registro' }) }[h.id] ?? '';
  return `<li class="${h.ok ? 'verde' : h.curso ? 'amarillo' : 'beige'}"><button type="button" class="tilde" data-accion="habito" data-id="${esc(h.id)}" aria-pressed="${h.ok}" aria-label="${esc(h.nombre)}"><i>${h.ok ? '✓' : h.curso ? '…' : ''}</i></button><span>${esc(h.nombre)}${h.sub ? `<small class="num">${esc(h.sub)}</small>` : ''}</span>${lado}
    ${h.id === 'peso' ? formLinea('peso', 'peso-hoy', `Peso en kg, ej. ${fmt(pesoActual(estado), 1)}`, '', !!l.peso) : h.id === 'sueno' ? formLinea('sueno', 'sueno', 'Horas dormidas, ej. 7,5', l.sueno ? String(l.sueno).replace('.', ',') : '', !!l.sueno) : ''}</li>`;
}
function tarjetaMinis(f) {
  const l = estado.logs[f] ?? {}, k = estado.config, mov = movimiento(estado, f), t = totales(itemsDia(estado, f)), p = proteinaMeta(estado), ml = (l.agua ?? 0) * k.vasoMl, modo = modoDe(estado, f), fuerza = MODOS[modo].tipo === 'fuerza';
  const com = ['almuerzo', 'once'].filter((m) => itemsDe(f, m).length).length, sue = l.sueno ?? 0, liq = !!l.habitos?.sinliq;
  const x = [
    ['💧', 'Agua', ml / k.aguaMl, `${fmt(ml / 1000, 1)} L`, { accion: ml >= k.aguaMl ? 'ir' : 'mas-agua', tab: 'hoy', sub: 'checklist' }],
    ['⚖️', 'Peso', l.peso ? 1 : 0, l.peso ? `${fmt(l.peso, 1)} kg` : 'Pesarme', { accion: 'a-campo', id: 'peso-hoy' }],
    ['🏋️', 'Pesas', fuerza ? (mov.hecho ? 1 : mov.plan ? mov.hechas / mov.plan : 0) : 0, fuerza ? (mov.hecho ? 'Hecho' : `${mov.hechas}/${mov.plan}`) : 'Hoy no toca', { accion: 'ir', tab: 'rutina', sub: 'hoy' }],
    ['🏃', 'Cardio', mov.cardio ? 1 : 0, mov.cardio ? 'Hecho' : modo === 'descanso' ? 'Libre' : 'Marcar', { accion: 'cardio' }],
    ['🍽️', 'Comidas', com / 2, `${com} de 2`, { accion: 'ir', tab: 'comida', sub: 'registro' }],
    ['🥤', 'Sin kcal líq.', liq ? 1 : 0, liq ? 'Hecho' : 'Marcar', { accion: 'habito', id: 'sinliq' }],
    ['🍗', 'Proteína', t.p >= p * 0.9 ? 1 : t.p / p, `${fmt(t.p)} g`, { accion: 'ir', tab: 'comida', sub: 'guia' }],
    ['😴', 'Sueño', sue >= Math.min(7, k.suenoH) ? 1 : sue / k.suenoH, sue ? `${kg(sue)} h` : 'Anotar', { accion: 'a-campo', id: 'sueno' }]
  ];
  return `<section class="tarjeta"><div class="fila"><h2>Tu día en 8 esferas</h2><span class="suave num">${x.filter((i) => i[2] >= 1).length} de 8</span></div><div class="ocho mt">${x.map(([ico, n, q, v, d]) => mini({ ico, etiqueta: n, pct: q, valor: v, tono: q >= 1 ? 'verde' : q > 0 ? 'amarillo' : 'beige', d })).join('')}</div></section>`;
}
function tarjetaAros(f) {
  const t = totales(itemsDia(estado, f)), m = Math.round(metasDia(estado, f).kcal), p = proteinaMeta(estado), mov = movimiento(estado, f);
  const x = [{ n: 'Calorías', tono: 'rojo', pct: t.kcal / m, v: `${fmt(t.kcal)} de ${fmt(m)}` }, { n: 'Proteína', tono: 'verde', pct: t.p / p, v: `${fmt(t.p)} de ${fmt(p)} g` }, { n: 'Movimiento', tono: 'amarillo', pct: mov.pct, v: `${mov.txt}${extraDia(estado, f) ? ` · +${fmt(extraDia(estado, f))} kcal` : ''}` }];
  return `<section class="tarjeta"><h2>Anillos de hoy</h2><div class="lado mt">${aros(x)}<ul class="datos">${x.map((i) => `<li class="${i.tono}"><i></i><span>${i.n}<small class="num">${i.v}</small></span><b class="num">${Math.round(i.pct * 100)}%</b></li>`).join('')}</ul></div></section>`;
}
function tarjetaMacros(f) {
  const t = totales(itemsDia(estado, f)), m = metasMacros(estado, f);
  const x = [{ n: 'Proteína', tono: 'verde', v: t.p, meta: m.p, kcal: m.p * 4 }, { n: 'Carbohidratos', tono: 'amarillo', v: t.c, meta: m.c, kcal: m.c * 4 }, { n: 'Grasas', tono: 'rojo', v: t.g, meta: m.g, kcal: m.g * 9 }];
  return `<section class="tarjeta"><h2>Tus macros</h2><div class="lado mt">${dona(x, fmt(t.kcal), 'kcal')}<ul class="datos">${x.map((i) => `<li class="${i.tono}"><i></i><span>${i.n}<small class="num">${fmt(i.v)} de ${fmt(i.meta)} g</small></span><b class="num">${i.meta ? Math.round(i.v / i.meta * 100) : 0}%</b></li>`).join('')}</ul></div><p class="suave mt">Cada tramo es la parte del día que le toca a ese macro y se llena a medida que comes.</p></section>`;
}
function tarjetaRacha(f) {
  const n = racha(estado), c = checklist(estado, f), meta = [3, 7, 14, 30, 60, 99].find((x) => x > n) ?? n + 30;
  return `<section class="tarjeta portada">${esfera({ pct: n / meta, valor: n, etiqueta: n === 1 ? 'día seguido' : 'días seguidos', tono: n ? 'verde' : 'amarillo', tam: 112, d: { accion: 'ir', tab: 'hoy', sub: 'checklist' }, aria: `Racha de ${n} días` })}<div><h2>🔥 Tu racha</h2><p class="suave">Suma cada día en que anotas algo, lo que sea. Próxima meta: ${meta} días.</p><p class="mt">${chip(`Hoy: ${c.n}/${c.total}, ${Math.round(c.pct * 100)}%`, c.pct >= META_RACHA ? 'verde' : 'amarillo')}</p></div></section>`;
}
function tarjetaHitos(act) {
  const { pesoInicial: ini, metaKg, medidas } = estado.perfil, bajado = ini - act, paso = metaKg / 4, cin = medidasActuales(estado).cintura, menos = medidas.cintura - cin, ok = Math.max(0, Math.floor(menos / 3 + 1e-9)), prox = medidas.cintura - (ok + 1) * 3, N = 6, base = Math.floor(ok / N) * N;
  return `<section class="tarjeta"><h2>Hitos</h2>${metaKg ? `<div class="hitos mt">${[1, 2, 3, 4].map((i) => { const q = Math.min(1, Math.max(0, (bajado - paso * (i - 1)) / paso)); return `<div>${esfera({ pct: q, valor: q >= 1 ? '✓' : `−${kg(Math.round(paso * i * 10) / 10)}`, etiqueta: q >= 1 ? '' : 'kg', tono: q >= 1 ? 'verde' : i === 4 ? 'rojo' : q > 0 || (i === 1 && bajado <= 0) ? 'amarillo' : 'beige', tam: 70, aria: `Hito ${i}: bajar ${kg(Math.round(paso * i * 10) / 10)} kg` })}<b class="num">${fmt(ini - paso * i, 1)} kg</b><small>${i === 4 ? 'Boda' : `Hito ${i}`}</small></div>`; }).join('')}</div>` : ''}
    <div class="sep"><div class="fila"><h3>Cintura, cada −3 cm</h3><span class="suave num">Faltan ${kg(Math.round((cin - prox) * 10) / 10)} cm para ${kg(prox)}</span></div>
    <div class="cinturas mt">${Array.from({ length: N }, (_, j) => { const i = base + j, v = medidas.cintura - (i + 1) * 3; return `<span class="${i < ok ? 'verde' : i === ok ? 'amarillo' : 'beige'}"><i class="num">${i < ok ? '✓' : kg(v)}</i></span>`; }).join('')}</div><button type="button" class="btn ancho mt" data-accion="medir">Registrar medidas</button></div></section>`;
}

/* La meta en una línea: días, lo que falta y la próxima meta corta. */
function tarjetaMeta(act) {
  const k = estado.config, dias = difDias(hoy(), k.meta), ini = estado.perfil.pesoInicial, meta = estado.perfil.metaKg, bajado = ini - act, falta = act - pesoMeta(estado), av = meta ? Math.max(0, bajado / meta) : 0, tr = tramosPeso(estado).find((t) => !t.f);
  return `<section class="tarjeta portada meta-hoy">${esfera({ pct: av, valor: dias > 0 ? dias : dias ? '✓' : '¡Hoy!', etiqueta: dias > 0 ? `${dias === 1 ? 'día' : 'días'} para la boda` : dias ? 'La boda ya pasó' : 'Es la boda', tono: hoy() < k.inicio ? 'amarillo' : 'verde', tam: 112, d: { accion: 'ir', tab: 'plan', sub: 'mensual' }, aria: `${dias} días para la boda. Ver mi plan` })}
    <button type="button" class="meta-txt num" data-accion="ir" data-tab="progreso" data-sub="peso"><b>${!meta ? `${fmt(act, 1)} kg` : falta > 0 ? `Faltan ${fmt(falta, 1)} kg` : '¡Meta lograda!'}</b><small>${fmt(act, 1)} → ${fmt(pesoMeta(estado), 1)} kg${meta ? ` · ${fmt(av * 100)}%` : ''}</small>${tr ? `<small>Próxima meta: <b>${kg(tr.v)} kg</b></small>` : ''}<span class="enlace">Ver mi peso ›</span></button></section>`;
}
/* Los cuatro números del día y, debajo, lo que más se anota. */
function tarjetaDia(f) {
  const k = estado.config, l = estado.logs[f] ?? {}, t = totales(itemsDia(estado, f)), md = metasDia(estado, f), m = Math.round(md.kcal), p = proteinaMeta(estado), agua = (l.agua ?? 0) * k.vasoMl, n = mcdSemana(), rk = m - t.kcal, rp = Math.round(p - t.p);
  const ind = (o, nom, sub, d) => `<button type="button" class="indi"${datos(d)}>${esfera({ ...o, tam: 72 })}<b>${nom}</b><small class="num">${sub}</small></button>`;
  const an = (ico, nom, sub, d, ok) => `<button type="button" class="${ok ? 'ok' : ''}"${datos(d)}><i aria-hidden="true">${ico}</i><b>${nom}</b><small class="num">${sub}</small></button>`;
  return `<section class="tarjeta"><div class="indis">${ind({ pct: t.kcal / m, valor: fmt(Math.abs(rk)), tono: tonoKcal(t.kcal, m, md.base) }, rk < 0 ? 'kcal de más' : 'kcal quedan', `de ${fmt(m)}`, { accion: 'ir', tab: 'comida', sub: 'registro' })}
    ${ind({ pct: t.p / p, valor: rp > 0 ? `${fmt(rp)} g` : '✓', tono: rp > p * 0.1 ? 'amarillo' : 'verde' }, rp > 0 ? 'prot. falta' : 'proteína', `de ${fmt(p)} g`, { accion: 'ir', tab: 'comida', sub: 'guia' })}
    ${ind({ pct: agua / k.aguaMl, valor: `${fmt(agua / 1000, 1)} L`, tono: agua >= k.aguaMl ? 'verde' : 'amarillo' }, 'agua', `de ${fmt(k.aguaMl / 1000, 1)} L`, { accion: 'ver-agua' })}
    ${ind({ pct: k.mcdMax ? n / k.mcdMax : 0, valor: `${n}/${k.mcdMax}`, tono: 'rojo' }, "McDonald's", 'esta semana', { accion: 'ir', tab: 'comida', sub: 'mcd' })}</div>
    <div class="anotar" role="group" aria-label="Anotar">${an('🍽️', 'Comida', '+ Agregar', { accion: 'agregar-a', id: comidaPorHora() })}${an('💧', 'Agua', `+${fmt(k.vasoMl)} ml`, { accion: 'mas-agua' })}${an('⚖️', 'Peso', l.peso ? `${fmt(l.peso, 1)} kg` : 'Anotar', { accion: 'dato', id: 'peso' }, l.peso)}${an('😴', 'Sueño', l.sueno ? `${kg(l.sueno)} h` : 'Anotar', { accion: 'dato', id: 'sueno' }, l.sueno)}</div></section>`;
}
function tarjetaEntreno(f) {
  const s = nombreSesion(f), mov = movimiento(estado, f), libre = modoDe(estado, f) === 'descanso', q = mov.hecho ? '✓ Hecho' : mov.hechas ? 'Seguir' : libre || ui.ayer ? 'Ver' : 'Empezar';
  return `<section class="tarjeta entreno"><div class="fila"><div><p class="suave">${ui.ayer ? 'Entreno de ese día' : 'Entreno de hoy'}</p><h2>${s.nombre}</h2><p class="suave">${s.foco}</p></div><button type="button" class="btn ${mov.hecho || libre ? '' : 'pri'}" data-accion="ir" data-tab="rutina" data-sub="hoy">${q}</button></div>${mov.plan && !mov.hecho ? `<div class="avance-ses mt">${barra(mov.hechas, mov.plan, 'verde', 'Series hechas')}<b class="num">${mov.hechas}/${mov.plan} series</b></div>` : ''}</section>`;
}
/* Un solo próximo paso, que se resuelve ahí mismo. */
function sigue() {
  const [txt, [bt, que, d]] = Y.siguiente(), en = { 'asis-habito': 'habito', 'asis-agua': 'mas-agua', preguntar: 'asistente' }[que] ?? que;
  return `<div class="sigue"><p><small>Lo que sigue</small>${txt}</p><button type="button" class="btn chico amarillo"${datos({ ...d, accion: en })}>${bt}</button></div>`;
}
/* Botón + de la barra: anotar cualquier cosa desde cualquier pantalla. */
function abrirMas() {
  const k = estado.config, f = fDia(), l = estado.logs[f] ?? {}, com = ui.comida = ui.tab === 'comida' && ui.sub.comida === 'buscar' ? ui.comida : comidaPorHora(), rec = estado.comidas.recientes.slice(0, 6), cr = checklist(estado, f).lista.find((h) => h.id === 'creatina');
  const b = (que, ico, n, sub, d = {}, ok) => `<button type="button" class="${ok ? 'ok' : ''}"${datos({ ...d, accion: 'desde-mas', que })}><i aria-hidden="true">${ico}</i><b>${n}</b><small class="num">${sub}</small></button>`;
  abrirHoja(ui.ayer && f !== hoy() ? `Anotar en ${diaTxt().replace(/^el /, '')}` : 'Anotar', `<div class="anotar">${b('agregar-a', '🍽️', 'Comida', '+ Agregar', { id: com })}${b('mas-agua', '💧', 'Agua', `+${fmt(k.vasoMl)} ml`)}${b('dato', '⚖️', 'Peso', l.peso ? `${fmt(l.peso, 1)} kg` : 'Anotar', { id: 'peso' }, l.peso)}${b('dato', '😴', 'Sueño', l.sueno ? `${kg(l.sueno)} h` : 'Anotar', { id: 'sueno' }, l.sueno)}
    ${b('ir', '🏋️', 'Entreno', movimiento(estado, f).txt, { tab: 'rutina', sub: 'hoy' }, l.mision?.hecho)}${cr ? b('habito', '💊', 'Creatina', cr.ok ? 'Lista' : 'Marcar', { id: 'creatina' }, cr.ok) : ''}${b('ir', '🍔', "McDonald's", `${mcdSemana()}/${k.mcdMax}`, { tab: 'comida', sub: 'mcd' })}${b('medir', '📏', 'Medidas', 'Semanal')}</div>
    ${rec.length ? `<h3 class="mt">Repetir en ${COMIDAS.find((m) => m.id === com).nombre.toLowerCase()}</h3><div class="rapidos">${rec.map((r, i) => `<button type="button" data-accion="desde-mas" data-que="rapido-rec" data-i="${i}"><span>${esc(r.nombre)}</span><small class="num">${esc(r.cant)} · ${fmt(r.kcal)} kcal</small></button>`).join('')}</div>` : ''}
    <h3 class="mt" style="margin-bottom:8px">También puedes</h3>${X.accesos()}`);
}
/* Primer pesaje oficial: fija el punto de partida (peso y medidas) y conserva el peso meta. */
const lineaOficial = () => { const f = estado.perfil.oficial; return `<div class="fila sep"><span class="suave">${f ? `Partida oficial: <b>${fmt(estado.perfil.pesoInicial, 1)} kg</b>, ${fechaCorta(f)}` : '¿Es tu primer pesaje oficial?'}</span><button type="button" class="btn chico" data-accion="oficial">${f ? 'Cambiar' : 'Marcarlo'}</button></div>`; };
const avisoOficial = () => (!estado.perfil.oficial && hoy() <= estado.config.inicio ? '<button type="button" class="aviso-foto" data-accion="oficial"><i aria-hidden="true">⚖️</i><span><b>Marca tu primer pesaje oficial</b><small>Será tu punto de partida</small></span><b aria-hidden="true">›</b></button>' : '');
function abrirOficial({ f = estado.perfil.oficial ?? hoy(), peso = estado.logs[f]?.peso } = {}) {
  abrirHoja('Primer pesaje oficial', `<form data-form="oficial" novalidate><div class="campos"><label class="campo">Día<input type="date" name="f" max="${hoy()}" value="${f}"></label><label class="campo">Peso en ayunas (kg)<input name="peso" inputmode="decimal" autocomplete="off" value="${coma(peso)}" placeholder="Ej. 114,6"></label><label class="campo todo">Peso meta (kg)<input name="meta" inputmode="decimal" autocomplete="off" value="${coma(Math.round(pesoMeta(estado) * 10) / 10)}"></label></div>
    <p class="nota verde mt num" id="oficial-baja"></p>
    <ul class="como mt"><li>Tus medidas ya anotadas quedan como medidas de partida de ese día.</li><li>Si hay pesajes anteriores, se guardan como prueba y no cuentan para tu tendencia.</li><li>Tu inicio oficial sigue siendo el ${fechaLarga(estado.config.inicio)}.</li></ul>
    <p class="error" role="alert"></p><button class="btn pri ancho">Guardar como punto de partida</button></form>`);
  bajaOficial();
}
function bajaOficial() {
  const e = $('[data-form=oficial]').elements, baja = Math.round((leerNum(e.peso.value, 1) - leerNum(e.meta.value, 1)) * 10) / 10;
  $('#oficial-baja').textContent = baja > 0 ? `Tu meta será bajar ${fmt(baja, 1)} kg.` : 'Completa tu peso y tu peso meta.';
}
/* Enlace #oficial/AAAA-MM-DD/kg: abre la hoja con los datos puestos. Lo que va tras # no sale del teléfono. */
function enlaceOficial() {
  const [q, f, v] = location.hash.slice(1).split('/'), peso = Number(v);
  if (q !== 'oficial' || !estado.perfil.onboarding) return false;
  history.replaceState(null, '', '#hoy/resumen');
  abrirOficial({ ...(esFecha(f) && f <= hoy() && { f }), ...(valido(CAMPOS_CUERPO[0], peso) && { peso }) });
  return true;
}
function abrirDato(id) {
  const l = estado.logs[fDia()] ?? {}, de = ui.ayer ? ` de ${ui.ayer === ayer() ? 'ayer' : fechaCorta(ui.ayer)}` : ' de hoy';
  abrirHoja(id === 'peso' ? `Peso${de}` : `Sueño${de}`, `${id === 'peso' ? formLinea('peso', 'peso-rap', `Peso en kg, ej. ${fmt(pesoActual(estado), 1)}`, '', !!l.peso) : formLinea('sueno', 'sueno-rap', 'Horas dormidas, ej. 7,5', '', !!l.sueno)}<p class="suave mt">${id === 'peso' ? (l.peso ? `Ya anotaste ${fmt(l.peso, 1)} kg. ` : '') + 'Idealmente en ayunas y después de ir al baño.' : (l.sueno ? `Ya anotaste ${kg(l.sueno)} horas. ` : '') + `Tu meta es de ${kg(estado.config.suenoH)} horas.`}</p>`);
  $(`#${id}-rap`).focus();
}

/* ───────────── 6. Vistas ───────────── */
const semanaDe = (lunes) => Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
const L7 = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const navega = (accion, texto, atras, adelante) => `<div class="navega"><button type="button" class="btn" style="padding:0" data-accion="${accion}" data-n="-1" aria-label="Anterior"${atras ? '' : ' disabled'}>‹</button><b>${texto}</b><button type="button" class="btn" style="padding:0" data-accion="${accion}" data-n="1" aria-label="Siguiente"${adelante ? '' : ' disabled'}>›</button></div>`;
const inicioVista = () => { const l = Object.keys({ ...estado.logs, ...estado.comidas.dias }).sort()[0] ?? hoy(), p = fases(estado)[0].desde; return l < p ? l : p; };
/* kcal y tipo de un día pasado, de hoy o proyectado. */
function planDia(f, pr) {
  if (f <= hoy()) return metasDia(estado, f).kcal;
  return pr.find((p) => p.f === f)?.kcal ?? metasPara(estado, f, tipoDia(estado, f)).kcal;
}
/* Gasto diario estimado con lo que anota; mientras faltan datos muestra cuánto lleva. */
function tarjetaGasto(act) {
  const g = gastoReal(estado), k = estado.config, caja = cajita('¿Cómo se calcula el gasto real?', `Toma lo que comiste en promedio y le suma o resta la energía de tu cambio de peso, a ${fmt(7700)} kcal por kilo. Usa los últimos 28 días y se mezcla con la fórmula mientras hay pocos datos. Los días sin comida, o con menos de ${fmt(k.piso * 0.6)} kcal anotadas, no cuentan. En las primeras semanas de dieta se va agua y puede salir más alto de lo real; la creatina hace lo contrario.`);
  if (!g.listo) {
    const x = [['Días entre pesajes', g.dias, GASTO.dias], ['Pesajes', g.pesajes, GASTO.pesajes], ['Días con comida anotada', g.comidas, Math.max(GASTO.comidas, Math.ceil(Math.max(g.dias, GASTO.dias) * GASTO.cobertura))]];
    return `<section class="tarjeta"><h2>Gasto real</h2><p class="suave" style="margin:4px 0 10px">Cuántas kcal quemas al día según tus propios datos. Aparece solo cuando se completen estas barras, contando los últimos 28 días.</p>${x.map(([n, v, m]) => `<div class="avance-gasto"><div class="fila"><span>${n}</span><b class="num">${Math.min(v, m)} de ${m}</b></div>${barra(v, m, v >= m ? 'verde' : 'amarillo', n)}</div>`).join('')}${g.cortos ? `<p class="suave mt">${g.cortos === 1 ? '1 día parece incompleto y no cuenta.' : `${g.cortos} días parecen incompletos y no cuentan.`}</p>` : ''}</section>${caja}`;
  }
  const r50 = (n) => fmt(Math.round(n / 50) * 50), sem = (kcal) => (g.gasto - kcal) / 7700 * 7, dif = g.gasto - g.formula, dias = difDias(hoy(), k.meta), piso = Math.round(metasDia(estado).base), s = sem(piso);
  return `<section class="tarjeta"><h2>Gasto real</h2><div class="gasto-top"><b class="num">${r50(g.gasto)}</b><span>kcal al día<small class="num">margen de ±${fmt(g.margen)}</small></span></div>
    <p class="suave">${Math.abs(dif) < 75 ? 'Casi igual a lo que calcula la fórmula.' : `Unas ${r50(Math.abs(dif))} kcal ${dif > 0 ? 'más' : 'menos'} que la fórmula (${r50(g.formula)}).`} Usa ${g.comidas} días de comida y ${g.pesajes} pesajes.</p>
    <ul class="lista mt gasto"><li><span>Comes en promedio</span><b class="num">${fmt(g.come)} kcal</b></li><li><span>Tu peso cambia</span><b class="num">${Math.abs(g.kgSem) < 0.05 ? 'casi nada' : `${g.kgSem < 0 ? '−' : '+'}${fmt(Math.abs(g.kgSem), 1)} kg/semana`}</b></li>
      <li><span>Con tu meta de ${fmt(piso)} kcal<small>Estimado con tu gasto real</small></span><b class="num">${Math.abs(s) < 0.05 ? 'te mantienes' : `${s > 0 ? '−' : '+'}${fmt(Math.abs(s), 1)} kg/semana`}</b></li>
      ${dias > 0 ? `<li><span>Peso el ${fechaCorta(k.meta)}<small>Si comes esa meta todos los días</small></span><b class="num">≈ ${fmt(pesoComiendo(act, g.gasto, piso, dias), 0)} kg</b></li>` : ''}<li><span>Para mantener tu peso</span><b class="num">${r50(g.gasto)} kcal</b></li></ul>
    ${g.cortos ? `<p class="suave mt">${g.cortos === 1 ? '1 día parece incompleto y no se contó.' : `${g.cortos} días parecen incompletos y no se contaron.`}</p>` : ''}</section>${caja}`;
}
/* La semana en una pantalla, con la anterior al lado para comparar. */
function tarjetaSemana(lunes) {
  const s = resumenSemana(estado, lunes), a = resumenSemana(estado, sumarDias(lunes, -7)), k = estado.config, actual = lunes === lunesDe(hoy()), signo = (n) => (Math.abs(n) < 0.05 ? '0,0' : `${n < 0 ? '−' : '+'}${fmt(Math.abs(n), 1)}`);
  if (!s.hay) return `<section class="tarjeta c"><h2>${actual ? 'Tu semana recién empieza' : 'Semana sin registros'}</h2><p class="suave mt">${actual ? 'Anota lo que quieras, en cualquier orden, y aquí verás el resumen.' : 'Puedes completar cualquier día desde Diario.'}</p></section>`;
  const filas = [
    ['Peso (tendencia)', s.cambio === null ? (s.tendencia === null ? null : `${fmt(s.tendencia, 1)} kg`) : `${signo(s.cambio)} kg`, a.cambio === null ? null : `${signo(a.cambio)} kg`],
    ['Calorías por día', s.kcal === null ? null : fmt(s.kcal), a.kcal === null ? null : fmt(a.kcal), s.meta === null ? '' : `meta ${fmt(s.meta)}`],
    ['Proteína por día', s.prot === null ? null : `${fmt(s.prot)} g`, a.prot === null ? null : `${fmt(a.prot)} g`, `meta ${fmt(s.protMeta)} g`],
    ['Entrenos', String(s.entrenos), a.hay ? String(a.entrenos) : null, s.series ? `${s.series} ${s.series === 1 ? 'serie' : 'series'}` : ''],
    ['Agua por día', s.agua === null ? null : `${fmt(s.agua, 1)} L`, a.agua === null ? null : `${fmt(a.agua, 1)} L`, `meta ${fmt(k.aguaMl / 1000, 1)} L`],
    ['Sueño por noche', s.sueno === null ? null : `${fmt(s.sueno, 1)} h`, a.sueno === null ? null : `${fmt(a.sueno, 1)} h`],
    ["McDonald's", String(s.mcd), a.hay ? String(a.mcd) : null, `máximo ${k.mcdMax}`]
  ];
  const [titulo, texto] = focoSemana(estado, s), listo = !actual || diaSemana(hoy()) === 0;
  return `<section class="tarjeta"><h2>${actual ? 'Tu semana hasta hoy' : 'Resumen de la semana'}</h2><table class="semana num"><thead><tr><th scope="col"><span class="oculto">Dato</span></th><th scope="col">${actual ? 'Esta' : 'Esa'}</th><th scope="col">Anterior</th></tr></thead><tbody>${filas.map(([n, v, w, d]) => `<tr><th scope="row">${n}${d ? `<small>${d}</small>` : ''}</th><td><b>${v ?? '—'}</b></td><td>${w ?? '—'}</td></tr>`).join('')}</tbody></table>
    ${s.records.length ? `<p class="mt"><b>🏆 ${s.records.length === 1 ? '1 récord nuevo' : `${s.records.length} récords nuevos`}</b></p><ul class="lista">${s.records.slice(0, 4).map((x) => `<li><span>${esc(EJ[x.id].n)}</span><b class="num">${serieTxt(x.id, x.serie)}</b></li>`).join('')}</ul>` : ''}
    <p class="suave mt">${actual ? 'Calorías, proteína y agua se promedian sin contar hoy. ' : ''}Solo cuentan los días con dato: ${s.comida} de comida y ${s.pesajes} ${s.pesajes === 1 ? 'pesaje' : 'pesajes'}.${s.cortos ? ` ${s.cortos === 1 ? '1 día parece incompleto' : `${s.cortos} días parecen incompletos`} en comida.` : ''}</p></section>
    ${listo ? `<p class="nota verde"><b>${lunes < sumarDias(lunesDe(hoy()), -7) ? 'El foco era' : 'Foco para la próxima'}: ${titulo.charAt(0).toLowerCase()}${titulo.slice(1)}.</b> ${texto}</p>` : ''}`;
}
/* Domingo: la semana que termina. Lunes y martes: la que pasó. */
function avisoSemana() {
  const d = diaSemana(hoy()), lunes = d === 0 ? lunesDe(hoy()) : d <= 2 ? sumarDias(lunesDe(hoy()), -7) : null;
  if (!lunes || !resumenSemana(estado, lunes).hay) return '';
  return `<button type="button" class="aviso-foto" data-accion="ver-semana" data-f="${lunes}"><i aria-hidden="true">📊</i><span><b>Tu resumen semanal está listo</b><small>${focoSemana(estado, resumenSemana(estado, lunes))[0]}</small></span><b aria-hidden="true">›</b></button>`;
}
/* Metas cortas: tramos ya logrados, el actual con su avance y los que vienen. */
function tarjetaTramos(act) {
  const l = tramosPeso(estado);
  if (!l.length) return '';
  const i = l.findIndex((t) => !t.f), ok = l.filter((t) => t.f).length;
  const puntos = `<div class="tramos mt" style="--n:${l.length > 5 ? Math.ceil(l.length / 2) : l.length}">${l.map((t, n) => `<span class="${t.f ? 'verde' : n === i ? 'amarillo' : 'beige'}"><i class="num">${t.f ? '✓' : n + 1}</i><small class="num">${kg(t.v)}</small></span>`).join('')}</div>`;
  if (i < 0) return `<section class="tarjeta"><div class="fila"><h2>Metas cortas</h2>${chip(`${ok} de ${l.length}`, 'verde')}</div><p class="mt"><b>¡Completaste todos los tramos!</b></p>${puntos}</section>`;
  const desde = i ? l[i - 1].v : estado.perfil.pesoInicial, falta = Math.max(0, act - l[i].v), t = tendencia(estado), dias = t.lista && t.kgSem < -0.07 ? Math.ceil(falta / -t.kgSem * 7) : null;
  return `<section class="tarjeta"><div class="fila"><h2>Meta corta: ${kg(l[i].v)} kg</h2>${chip(`${ok} de ${l.length}`, ok ? 'verde' : 'beige')}</div><p class="suave num" style="margin:4px 0 10px">Te faltan ${fmt(falta, 1)} kg.${dias !== null && dias <= 365 ? ` A tu ritmo, cerca del ${fechaCorta(sumarDias(hoy(), dias))}.` : ''}</p>${barra(Math.max(0, desde - act), desde - l[i].v, 'verde', 'Avance del tramo en kg')}${puntos}</section>`;
}
const promPeso = (desde, hasta) => { const v = pesajes(estado).filter((f) => f >= desde && f <= hasta).map((f) => estado.logs[f].peso); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

const VISTAS = {
  /* ── Hoy ── */
  /* Orden de Hoy: meta, cómo va el día, registrar, entrenamiento, checklist y, plegado, todo lo demás. */
  'hoy/resumen'() {
    const f = fDia(), pasado = !!ui.ayer, k = estado.config, l = estado.logs[f] ?? {}, c = checklist(estado, f), g = grasas(estado), act = tendenciaEn(estado, hoy()) ?? pesoActual(estado);
    const n = l.agua ?? 0, total = Math.ceil(k.aguaMl / k.vasoMl), extra = c.lista.some((h) => h.id === 'padel' && h.ok);
    return `${selectorDia()}
    ${pasado ? '' : tarjetaMeta(act)}
    ${tarjetaDia(f)}
    ${pasado ? '' : sigue()}
    ${tarjetaEntreno(f)}
    ${pasado ? '' : `${avisoOficial()}${avisoSemana()}${X.avisoFoto()}${R.avisoRespaldo()}`}
    <div id="lista-dia" class="titulo-lista"><div class="fila"><h2>${c.total && c.n === c.total ? '¡Día completo!' : pasado ? `Checklist ${ui.ayer === ayer() ? 'de ayer' : `del ${fechaCorta(f)}`}` : 'Checklist de hoy'}</h2><span class="num"><b>${c.n}</b> <span class="suave">de ${c.total}</span></span></div>${barra(c.n, c.total, c.pct >= META_RACHA ? 'verde' : 'amarillo', 'Checklist')}${extra ? `<p class="mt">${chip('+1 extra: pádel', 'verde')}</p>` : ''}</div>
    ${MOMENTOS.map(([m, nombre, ico]) => { const hs = c.lista.filter((h) => h.m === m), base = hs.filter((h) => !h.opcional), ok = base.filter((h) => h.ok).length, key = `mom-${m}`;
      return `<details class="tarjeta acordeon" data-k="${key}"${abierto(key)}><summary><span class="titulo-ico"><i>${ico}</i>${nombre}</span>${chip(`${ok}/${base.length}`, base.length && ok === base.length ? 'verde' : ok ? 'amarillo' : 'beige')}</summary>${hs.length ? `<ul class="habitos">${hs.map((h) => filaHabito(h, l)).join('')}</ul>` : '<p class="suave cuerpo">No hay hábitos visibles aquí.</p>'}</details>`; }).join('')}
    <div class="botones parejo"><button type="button" class="btn chico" data-accion="nuevo-habito">+ Agregar hábito</button><button type="button" class="btn chico" data-accion="ver-habitos">Mostrar u ocultar</button></div>
    ${plegado('agua', `Agua del día <small class="num">${fmt(n * k.vasoMl / 1000, 1)} de ${fmt(k.aguaMl / 1000, 1)} L</small>`, `<div class="siete">${Array.from({ length: total }, (_, i) => punto({ txt: i < n ? '✓' : i + 1, tono: i < n ? 'verde' : 'beige', d: { accion: 'agua', n: i + 1 }, aria: `${fmt((i + 1) * k.vasoMl)} ml` })).join('')}</div><p class="suave mt">Cada esfera son ${fmt(k.vasoMl)} ml. Toca la última marcada para quitarla.</p>`)}
    ${plegado('animo', `¿Cómo ${pasado ? 'estuvo ese día' : 'está tu día'}? <small>Energía, hambre y ánimo</small>`, ANIMO.map(([id, nom, ops]) => `<div class="animo"><h3>${nom}</h3><div role="group" aria-label="${nom}">${ops.map((o, i) => { const v = i + 1, tono = TONO_ANIMO[id === 'hambre' ? 3 - v : v - 1]; return `<button type="button" class="${tono}" data-accion="animo" data-id="${id}" data-n="${v}" aria-pressed="${l.animo?.[id] === v}">${caraAnimo(id, v)}<span>${o}</span></button>`; }).join('')}</div></div>`).join(''))}
    <details class="mas-hoy" data-k="mas-hoy"${abierto('mas-hoy')}><summary class="btn">Ver más detalles del día</summary><div class="pila">
    ${tarjetaMinis(f)}
    ${tarjetaAros(f)}
    ${tarjetaMacros(f)}
    ${pasado ? '' : `${tarjetaRacha(f)}${tarjetaHitos(act)}
    <section class="tarjeta fila num"><div><p class="suave">Cintura / ombligo</p><b>${kg(g.m.cintura)} / ${kg(g.m.bajo_ombligo)} cm</b></div><div><p class="suave">Grasa estimada</p><b>${pct(g.cintura)}</b></div></section>
    ${X.accesos()}${avisoPiso()}`}
    ${cajita('¿Por qué importa pesarse seguido?', `El peso sube y baja 1 o 2 kg por agua y sal. Por eso tus metas usan el promedio de ${k.ventana} días y no un solo pesaje.`)}
    ${cajita('¿Por qué importa bajar flancos así?', 'No se puede elegir de dónde sale la grasa. El déficit la reduce en todo el cuerpo, la fuerza protege tu músculo y el core anti-rotación mantiene la cintura firme sin ensancharla.')}</div></details>`;
  },

  /* ── Rutina ── */
  'rutina/hoy'() {
    const f = fDia(), sid = sesionDe(estado, f), fase = faseDe(estado, f), modo = modoDe(estado, f);
    const cola = `${planSemanal()}${tarjetaVolumen()}`, mov = movimiento(estado, f);
    if (!sid) return `${selectorDia()}<section class="tarjeta c"><h2>${ui.ayer ? '' : 'Hoy: '}descanso total</h2><p class="suave mt">Camina un poco, duerme bien y cumple tu proteína. Elige abajo si quieres entrenar.</p></section>${selectorModo()}${cola}`;
    return `${selectorDia()}<div class="fila"><div><h1 style="font-size:22px">${SESIONES[sid].nombre}</h1><p class="suave">${SESIONES[sid].foco}</p></div>${chip(`Fase ${fase.n}: ${fase.nombre}`, 'amarillo')}</div>${selectorModo()}
    ${mov.plan ? `<div class="avance-ses">${barra(mov.hechas, mov.plan, mov.hechas >= mov.plan ? 'verde' : 'amarillo', 'Series hechas')}<b class="num">${mov.hechas}/${mov.plan} series</b></div>` : ''}
    ${sesionInteractiva(sid, modo === 'casa')}${botonHecho()}<button type="button" class="btn txt ancho chico" data-accion="modo" data-id="descanso">Hoy descanso total</button>${cola}`;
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

  'rutina/ejercicios'() {
    const s = ui.sector ?? 'Pierna', casa = ui.lugar === 'casa', ids = Object.keys(EJ).filter((id) => sector(id) === s && (casa ? enCasa(id) : !EJ[id].casa));
    return `${ui.ayer ? selectorDia() : ''}<div class="filtros">${SECTORES.map(([n]) => `<button type="button" data-accion="sector" data-id="${n}" aria-pressed="${n === s}">${n}</button>`).join('')}</div>
    ${pildoras([['gym', 'Gimnasio'], ['casa', 'En casa']], casa ? 'casa' : 'gym', 'lugar', 'arena')}
    <section class="tarjeta"><div class="fila"><h2>${s}</h2><span class="suave num">${ids.length} ejercicios</span></div><p class="suave">Toca uno para ver el movimiento, las series y sumarlo a tu día.</p>${listaPlan(ids.map((id) => esquemaHoy(id)))}</section>
    ${CREDITO}`;
  },

  /* ── Comida ── */
  'comida/registro'() {
    const f = fDia(), previo = sumarDias(f, -1), hayPrevio = itemsDia(estado, previo).length;
    return `${selectorDia()}<section class="tarjeta">${esferasMacros(116)}</section>
    ${COMIDAS.map((m) => { const it = itemsDe(f, m.id), t = totales(it), prev = itemsDe(previo, m.id);
      const mas = `${it.length > 1 ? `<button type="button" class="btn chico" data-accion="plato-de" data-id="${m.id}">Guardar como mi plato</button>` : ''}${!it.length && prev.length ? `<button type="button" class="btn chico" data-accion="copiar" data-id="${m.id}">Copiar ${ui.ayer ? 'del día anterior' : 'de ayer'} <span class="suave num">(${fmt(totales(prev).kcal)} kcal)</span></button>` : ''}`;
      return `<section class="tarjeta comida" data-comida="${m.id}"><div class="fila"><div><h2>${m.nombre}${m.opcional ? ' <span class="suave">opcional</span>' : ''}</h2><p class="suave num">${it.length ? `${fmt(t.kcal)} kcal · ${fmt(t.p)}g proteína` : 'Sin registro'}</p></div><button type="button" class="btn pri" data-accion="agregar-a" data-id="${m.id}" aria-label="Agregar a ${m.nombre}">+ Agregar</button></div>
        ${it.length ? `<ul class="lista">${it.map((a, i) => `<li><span>${esc(a.nombre)}<small class="num">${a.cant ? `${esc(a.cant)} · ` : ''}${macros(a)}</small></span><button type="button" class="btn txt" data-accion="quitar-comida" data-comida="${m.id}" data-i="${i}" aria-label="Quitar ${esc(a.nombre)}">✕</button></li>`).join('')}</ul>` : ''}${mas ? `<div class="botones mt">${mas}</div>` : ''}</section>`; }).join('')}
    ${hayPrevio ? `<button type="button" class="btn ancho" data-accion="copiar" data-id="todo">Copiar todo el día anterior <span class="suave num">(${fmt(totales(itemsDia(estado, previo)).kcal)} kcal)</span></button>` : ''}
    <p class="suave c num">${(({ c, g, sodio }) => `Total: ${fmt(c)} g carbohidratos · ${fmt(g)} g grasas · ${fmt(sodio)} mg sodio`)(totales(itemsDia(estado, f)))}</p>`;
  },
  'comida/buscar'() {
    const escanea = 'BarcodeDetector' in window && navigator.mediaDevices;
    return `${ui.ayer ? selectorDia() : ''}${selectorComida()}
    <section class="tarjeta"><form data-form="off-texto" novalidate><label class="oculto" for="q">Buscar alimento</label><input id="q" name="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Busca: pollo, porotos, yogur…" value="${esc(ui.q)}"><button class="btn amarillo ancho" id="q-off"${ui.q.trim() ? '' : ' hidden'}>Buscar en Open Food Facts</button></form>
      <details class="mt" data-k="barras"${abierto('barras')}><summary>Buscar por código de barras</summary><form data-form="off-codigo" novalidate><div class="linea"><input id="codigo" name="codigo" inputmode="numeric" autocomplete="off" aria-label="Código de barras" placeholder="7801234567890"><button class="btn amarillo">Buscar</button></div>${escanea ? '<button type="button" class="btn ancho" data-accion="escanear">Escanear con la cámara</button>' : ''}</form></details></section>
    <div id="off">${htmlOff()}</div>
    <div class="filtros" role="group" aria-label="Filtros rápidos">${FILTROS.map(([id, n]) => `<button type="button" data-accion="filtro" data-id="${id}" aria-pressed="${ui.filtros.has(id)}">${n}</button>`).join('')}</div>
    <div id="locales">${htmlLocales()}</div>
    <div class="botones parejo"><button type="button" class="btn pri" data-accion="crear-comida">+ Crear comida</button><button type="button" class="btn pri" data-accion="armar-plato">Armar plato</button></div>`;
  },
  'comida/mcd'() {
    const n = mcdSemana(), max = estado.config.mcdMax, doble = COMBOS[0], solo = COMBOS[2], m = metasDia(estado, fDia()).kcal;
    return `${ui.ayer ? selectorDia() : ''}<section class="tarjeta c"><h2>Breaks de ${ui.ayer ? 'la' : 'esta'} semana: <span class="num">${n}/${max}</span></h2><div class="cuatro mt">${Array.from({ length: Math.max(n, max) }, (_, i) => punto({ txt: i < n ? '✓' : i + 1, tono: i < n ? 'rojo' : 'beige', d: { accion: 'mcd', n: i < n ? -1 : 1 }, aria: i < n ? 'Quitar un break' : 'Sumar un break' })).join('')}</div>
      <p class="suave mt">${n > max ? `Te pasaste por ${n - max}. ` : n === max && max ? 'Límite alcanzado. ' : ''}Toca una esfera para sumar o quitar. Se reinicia el lunes ${fechaCorta(sumarDias(lunesDe(fDia()), 7))}.</p>
      ${n >= max ? '<button type="button" class="btn chico mt" data-accion="mcd" data-n="1">Sumar otro igual</button>' : ''}</section>
    ${selectorComida()}
    <div class="dos">${[...COMBOS.slice(0, 2), ...ALIMENTOS.filter((a) => a.fuente === 'mcd')].map((a) => `<button type="button" class="ficha" data-accion="sumar" data-id="${a.id}">${a.corto}<small class="num">${fmt(a.kcal)} kcal · ${a.p}g P</small></button>`).join('')}</div>
    <section class="tarjeta"><h2>El truco de las papas</h2><div class="versus mt">${esfera({ pct: doble.kcal / m, valor: fmt(doble.kcal), etiqueta: 'kcal', sub: `${doble.p}g P`, tono: 'rojo', tam: 128 })}<b>vs.</b>${esfera({ pct: solo.kcal / m, valor: fmt(solo.kcal), etiqueta: 'kcal', sub: `${solo.p}g P`, tono: 'verde', tam: 128 })}<span>Combo completo</span><span></span><span>Doble Cuarto + Fanta Zero</span></div>
      <p class="nota verde mt c"><b class="num">Ahorras ${fmt(doble.kcal - solo.kcal)} kcal</b> y pierdes solo ${doble.p - solo.p} g de proteína.</p><p class="suave mt">El anillo muestra qué parte de tus ${fmt(m)} kcal del día ocupa.</p>
      <button type="button" class="btn pri ancho mt" data-accion="sumar" data-id="${solo.id}">Sumar versión sin papas</button></section>`;
  },
  'comida/guia'() {
    return `${ui.ayer ? selectorDia() : ''}${selectorComida()}${COMIDAS.slice(0, 2).map((m) => `<h2>${m.nombre}s altos en proteína</h2>${EJEMPLOS.filter((x) => x.comida === m.id).map((x) => { const i = itemEjemplo(x);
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
      { n: s.nombre, h: l.mision?.hora ?? '', d: l.mision?.hecho ? 'Completado' : 'Pendiente', t: tono(c.x[3]) }, { n: 'Agua', h: '', d: `${c.x[2].v} de ${fmt(k.aguaMl / 1000, 1)} L`, t: tono(c.x[2]) },
      ...(l.extra ?? []).map((x) => ({ n: EXTRAS[x.tipo].n, h: '', d: `${fmt(x.min)} min · +${fmt(x.kcal)} kcal`, t: 'verde' }))];
    return `${navega('nav-dia', f === hoy() ? 'Hoy' : `${DIAS[diaSemana(f)]} ${fechaCorta(f)}`, f > inicioVista(), f < hoy())}
    <button type="button" class="btn ancho" data-accion="editar-dia" data-f="${f}">Completar o corregir este día</button>
    <section class="tarjeta"><h2 class="c num" style="margin-bottom:12px">${c.n} de 5 cumplidos</h2><div class="trio">${c.x.map((i) => esfera({ pct: i.pct, valor: i.v, etiqueta: i.n, tono: tono(i), tam: 92 })).join('')}</div></section>
    ${(() => { const q = checklist(estado, f), an = ANIMO.filter(([id]) => l.animo?.[id]); return `<section class="tarjeta"><div class="fila"><h2>Checklist</h2>${chip(`${q.n}/${q.total}, ${Math.round(q.pct * 100)}%`, q.pct >= META_RACHA ? 'verde' : q.n ? 'amarillo' : 'beige')}</div><div class="mt">${barra(q.n, q.total, q.pct >= META_RACHA ? 'verde' : 'amarillo', 'Checklist')}</div><p class="mt">${an.length ? an.map(([id, n, ops]) => chip(`${n}: ${ops[l.animo[id] - 1].toLowerCase()}`, TONO_ANIMO[id === 'hambre' ? 3 - l.animo[id] : l.animo[id] - 1])).join(' ') : '<span class="suave">Sin estado del día anotado.</span>'}</p></section>`; })()}
    <section class="tarjeta"><h2>Línea del día</h2><ol class="tiempo mt">${linea.map((x) => `<li class="${x.t}"><span>${x.n}<small class="num">${x.d}</small></span><span class="suave num">${esc(x.h)}</span></li>`).join('')}</ol></section>
    ${cajita('¿Cuándo cuenta como cumplido?', 'Calorías entre 75% y 105% de la meta, porque comer muy poco tampoco ayuda. Proteína desde 90%. Sueño desde 7 horas. Agua y entreno, completos.')}`;
  },
  'progreso/semanal'() {
    const lunes = ui.progLunes ?? lunesDe(hoy()), l = semanaDe(lunes), prom = promPeso(l[0], l[6]), antes = promPeso(sumarDias(lunes, -7), sumarDias(lunes, -1)), cs = l.map((d) => cumplimiento(estado, d)), pts = pesajes(estado).filter((f) => f >= l[0] && f <= l[6]).map((f) => ({ f, v: estado.logs[f].peso }));
    return `${navega('nav-prog', `${fechaCorta(l[0])} – ${fechaCorta(l[6])}`, lunes > lunesDe(inicioVista()), lunes < lunesDe(hoy()))}
    ${tarjetaSemana(lunes)}
    <section class="tarjeta"><h2 style="margin-bottom:12px">Adherencia</h2><div class="siete tira">${l.map((d, i) => punto({ txt: d <= hoy() ? cs[i].n : '·', bajo: L7[i], tono: cs[i].tono, hoy: d === hoy(), d: { accion: d <= hoy() ? 'detalle-dia' : 'nada', f: d }, aria: `${DIAS[diaSemana(d)]}: ${cs[i].n} de 5` })).join('')}</div>
      <div class="mt">${leyendaTonos([['verde', '4 o 5'], ['amarillo', '2 o 3, o en curso'], ['rojo', '0 o 1'], ['beige', 'Sin registro']])}</div></section>
    <section class="tarjeta"><div class="fila"><h2>Peso de la semana</h2><span class="num"><b>${prom === null ? '—' : `${fmt(prom, 1)} kg`}</b></span></div>
      ${prom !== null && antes !== null ? `<p class="suave num">${fmt(Math.abs(prom - antes), 1)} kg ${prom <= antes ? 'menos' : 'más'} que la semana anterior</p>` : ''}
      ${pts.length ? grafico({ desde: l[0], hasta: l[6], ejeX: l.map((d, i) => [d, L7[i]]), aria: `Peso de la semana, promedio ${fmt(prom, 1)} kg`, capas: [{ nombre: 'Promedio', tono: 'beige', raya: true, fin: true, pts: l.map((f) => ({ f, v: prom })) }, { nombre: 'Peso', tono: 'verde', puntos: true, pts }] }) : `<p class="suave mt">Sin pesajes esta semana.</p>${lunes === lunesDe(hoy()) ? '<button type="button" class="btn pri mt" data-accion="ir" data-tab="hoy" data-sub="checklist">Registrar peso</button>' : ''}`}</section>`;
  },
  'progreso/peso'() {
    const previos = pesajesPrevios(estado);
    const k = estado.config, ps = pesajes(estado).filter((f) => f <= hoy()), serie = serieTendencia(estado).filter((p) => p.f <= hoy()), reg = estado.logs[hoy()]?.peso;
    const anotar = `<section class="tarjeta"><h2>${reg ? `Hoy anotaste ${fmt(reg, 1)} kg` : 'Peso de hoy'}</h2>${formLinea('peso', 'peso-prog', `Peso en kg, ej. ${fmt(pesoActual(estado), 1)}`, '', !!reg)}${lineaOficial()}</section>`;
    if (!ps.length) return `${anotar}<section class="tarjeta c"><h2>Tu tendencia parte con el primer pesaje</h2><p class="suave mt">La balanza sube y baja por agua, sal y comida. Aquí verás tu peso sin esos saltos y la meta dividida en tramos cortos.</p></section>${X.tarjetaRitmo()}${tarjetaGasto(null)}`;
    const act = serie.at(-1).v, dif = estado.logs[ps.at(-1)].peso - act, cambio = (n) => { const c = cambioTendencia(estado, n); return c === null ? '—' : Math.abs(c) < 0.05 ? '0,0' : `${c > 0 ? '+' : '−'}${fmt(Math.abs(c), 1)}`; };
    const ini = Math.round((act - estado.perfil.pesoInicial) * 10) / 10, dice = Math.abs(dif) < 0.3 ? 'La balanza y tu tendencia van casi iguales.' : dif > 0 ? `La balanza marcó ${fmt(dif, 1)} kg más que tu tendencia. Un salto así suele ser agua, sal o comida, no grasa.` : `La balanza marcó ${fmt(-dif, 1)} kg menos que tu tendencia. Parte puede ser agua: si se mantiene, la tendencia baja también.`;
    const r = ui.rangoPeso ?? '30', todo = r === 'meta', desde = mayor(ps[0], todo ? ps[0] : sumarDias(hoy(), 1 - Number(r))), d0 = desde > sumarDias(hoy(), -6) ? sumarDias(hoy(), -6) : desde, hasta = todo ? mayor(k.meta, hoy()) : hoy(), n = difDias(d0, hasta);
    const linea = (f0, f1) => Array.from({ length: Math.max(0, difDias(f0, f1) + 1) }, (_, i) => sumarDias(f0, i));
    const ejeX = [0, 1, 2, 3].map((i) => sumarDias(d0, Math.round(n * i / 3))).map((f) => [f, fechaCorta(f)]), visibles = serie.filter((p) => p.f >= d0);
    const capas = [...(estado.perfil.metaKg ? [{ nombre: 'Objetivo', tono: 'beige', raya: true, fin: todo, pts: linea(mayor(d0, k.inicio), hasta < k.meta ? hasta : k.meta).map((f) => ({ f, v: pesoIdeal(estado, f) })) }] : []),
      ...(todo && hoy() < k.meta ? [{ nombre: 'Proyección con tu meta diaria', tono: 'amarillo', fin: true, pts: proyeccion(estado).map((p) => ({ f: p.f, v: p.peso })) }] : []),
      { nombre: 'Balanza', tono: 'beige', sueltos: true, puntos: true, pts: visibles.map((p) => ({ f: p.f, v: estado.logs[p.f].peso })) }, { nombre: 'Tendencia', tono: 'verde', fin: !todo, pts: visibles }];
    return `${anotar}
    <section class="tarjeta portada">${esfera({ pct: estado.perfil.metaKg ? Math.max(0, -ini) / estado.perfil.metaKg : 1, valor: fmt(act, 1), etiqueta: 'kg de tendencia', tono: 'verde', tam: 132 })}<div><h2>${ini < 0 ? `Llevas ${fmt(-ini, 1)} kg menos` : ini > 0 ? `${fmt(ini, 1)} kg sobre tu inicio` : 'En tu punto de partida'}</h2><p class="suave">${dice}</p></div></section>
    <section class="tarjeta tres-datos">${[[7, 'en 7 días'], [30, 'en 30 días']].map(([q, t]) => `<div><b class="num">${cambio(q)}</b><span class="suave">kg ${t}</span></div>`).join('')}<div><b class="num">${ps.length}</b><span class="suave">${ps.length === 1 ? 'pesaje' : 'pesajes'}</span></div></section>
    ${tarjetaTramos(act)}
    <section class="tarjeta"><h2 style="margin-bottom:12px">Balanza y tendencia</h2>${pildoras([['30', '30 días'], ['90', '90 días'], ['meta', 'Hasta la meta']], r, 'rango-peso', 'arena')}${grafico({ desde: d0, hasta, ejeX, aria: `Tendencia de peso, ahora ${fmt(act, 1)} kg`, capas })}</section>
    ${X.tarjetaRitmo()}
    ${tarjetaGasto(act)}
    ${cajita('¿Cómo se calcula la tendencia?', 'Junta tus pesajes de los últimos 28 días y da más importancia a los recientes, así un día alto la mueve poco. No hace falta pesarte todos los días, pero con 3 o más por semana es más confiable. Tus calorías siguen usando el promedio de siempre.')}
    ${ps.length ? `<details class="tarjeta acordeon" data-k="pesos"${abierto('pesos')}><summary>Historial de pesajes (${ps.length})</summary><ul class="lista num pesos">${[...ps].reverse().map((f) => `<li><span>${fechaCorta(f)} ${f.slice(0, 4)}</span><span><b>${fmt(estado.logs[f].peso, 1)} kg</b> <small>tendencia ${fmt(serie.find((p) => p.f === f).v, 1)}</small> <button type="button" class="btn txt" data-accion="borrar-log" data-f="${f}" data-k="peso" aria-label="Borrar peso del ${fechaCorta(f)}">✕</button></span></li>`).join('')}${previos.reverse().map((f) => `<li class="suave"><span>${fechaCorta(f)} ${f.slice(0, 4)}</span><span>${fmt(estado.logs[f].peso, 1)} kg <small>de prueba, no cuenta</small></span></li>`).join('')}</ul></details>` : ''}`;
  },
  'progreso/mensual'() {
    const mes = ui.mes ?? hoy().slice(0, 7), [a, m] = mes.split('-').map(Number), n = new Date(Date.UTC(a, m, 0)).getUTCDate(), l = Array.from({ length: n }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`), hueco = (diaSemana(l[0]) + 6) % 7;
    return `${navega('nav-mes', `${MESES[m - 1]} ${a}`, mes > inicioVista().slice(0, 7), mes < hoy().slice(0, 7))}
    <section class="tarjeta"><div class="siete">${L7.map((d) => `<span class="cab">${d}</span>`).join('')}${'<span></span>'.repeat(hueco)}${l.map((d) => { const c = cumplimiento(estado, d); return punto({ txt: Number(d.slice(8)), tono: c.tono, hoy: d === hoy(), d: { accion: d <= hoy() ? 'detalle-dia' : 'nada', f: d }, aria: `${fechaCorta(d)}: ${d <= hoy() ? `${c.n} de 5` : 'por venir'}` }); }).join('')}</div>
      <div class="mt">${leyendaTonos([['verde', 'Cumplido'], ['amarillo', 'A medias'], ['rojo', 'Bajo'], ['beige', 'Sin registro']])}</div></section>
    <button type="button" class="btn ancho" data-accion="ir" data-tab="progreso" data-sub="peso">Ver mi peso y tendencia</button>`;
  },
  'progreso/records'() {
    const l = records(estado).sort((a, b) => b.h.at(-1).f.localeCompare(a.h.at(-1).f) || EJ[a.id].n.localeCompare(EJ[b.id].n));
    if (!l.length) return `<section class="tarjeta c"><p class="copa" aria-hidden="true">🏆</p><h2>Tus récords parten aquí</h2><p class="suave" style="margin:6px 0 14px">Marca con ✓ las series de tu rutina. La primera sesión de cada ejercicio es tu punto de partida y desde la segunda verás tu avance.</p><button type="button" class="btn pri" data-accion="ir" data-tab="rutina" data-sub="hoy">Ir a mi rutina</button></section>`;
    const hitos = l.flatMap((r) => r.hitos.map((q) => ({ ...q, id: r.id }))).sort((a, b) => b.f.localeCompare(a.f)), mes = hitos.filter((q) => q.f.startsWith(hoy().slice(0, 7))).length;
    const zonas = SECTORES.map(([n]) => n).filter((n) => l.some((r) => sector(r.id) === n)), z = zonas.includes(ui.zonaRec) ? ui.zonaRec : 'Todos', ver = l.filter((r) => z === 'Todos' || sector(r.id) === z);
    const fila = (id, txt, lado) => `<li><button type="button" data-accion="ver-record" data-id="${id}"><i style="background-image:url(${imagenDe(id).src})" aria-hidden="true"></i><span>${EJ[id].n}${txt}</span>${lado}<b aria-hidden="true">›</b></button></li>`;
    return `<section class="tarjeta tres-datos">${[[hitos.length, 'récords en total'], [mes, 'este mes'], [l.length, l.length === 1 ? 'ejercicio' : 'ejercicios']].map(([n, t]) => `<div><b class="num">${n}</b><span class="suave">${t}</span></div>`).join('')}</section>
    ${hitos.length ? `<section class="tarjeta"><h2>Últimos récords</h2><ul class="lista lista-ej">${hitos.slice(0, 3).map((q) => fila(q.id, `<small class="num">${serieTxt(q.id, q.serie)}</small><small class="num">Antes: ${serieTxt(q.id, q.antes)}</small>`, chip(fechaCorta(q.f), 'verde'))).join('')}</ul></section>` : '<p class="nota beige">Ya tienes tu punto de partida. Tu primer récord llega cuando subas kilos o repeticiones.</p>'}
    <div class="filtros">${['Todos', ...zonas].map((n) => `<button type="button" data-accion="zona-rec" data-id="${n}" aria-pressed="${n === z}">${n}</button>`).join('')}</div>
    <section class="tarjeta"><h2>Mejor serie por ejercicio</h2><ul class="lista lista-ej">${ver.map((r) => { const a = avance(r); return fila(r.id, `<small class="num">${serieTxt(r.id, r.mejor)}</small><small>${equipoDe(r.id).n}${EJ[r.id].casa ? ' · En casa' : ''}</small>`, a ? chip(a, 'verde') : ''); }).join('')}</ul></section>
    ${cajita('¿Qué cuenta como récord?', 'Más kilos que tu mejor serie anterior o, con los mismos kilos, más repeticiones. En la dominada asistida es menos ayuda. Solo cuentan las series marcadas con ✓. No hace falta un récord cada semana: mantener tu fuerza mientras bajas de peso ya es un buen resultado.')}`;
  },
  'progreso/medidas'() {
    const g = grasas(estado), ms = Object.keys(estado.logs).filter((f) => Object.keys(estado.logs[f].medidas ?? {}).length).sort().reverse(), ini = estado.perfil.medidas, corto = (m) => m.label.replace(' (cm)', '');
    return `<section class="tarjeta"><h2 class="c" style="margin-bottom:12px">Grasa corporal estimada</h2><div class="trio">${esfera({ pct: (g.cintura ?? 0) / 50, valor: pct(g.cintura), etiqueta: 'con cintura', sub: `${kg(g.m.cintura)} cm`, tono: 'amarillo', tam: 124 })}${esfera({ pct: (g.ombligo ?? 0) / 50, valor: pct(g.ombligo), etiqueta: 'referencia', sub: `ombligo ${kg(g.m.bajo_ombligo)} cm`, tono: 'beige', tam: 124 })}</div></section>
    ${cajita('¿Cómo estima grasa la fórmula US Navy?', 'Compara tu cintura con tu cuello y tu altura: a mayor diferencia, más grasa estimada. Puede errar unos 3 o 4 puntos, así que mira la tendencia y mide siempre en el mismo lugar.')}
    ${(() => { const u = ultimaMedida(estado), d = u ? 7 - difDias(u, hoy()) : 0; return `<p class="nota ${d > 0 ? 'verde' : 'amarillo'}">El peso es diario y las medidas, una vez por semana. ${d > 0 ? `Próximas medidas en ${d} ${d === 1 ? 'día' : 'días'}.` : 'Cuando puedas, toca medirte.'}</p>`; })()}
    <button type="button" class="btn pri ancho" data-accion="medir">Registrar nuevas medidas</button>
    <section class="tarjeta"><h2>Inicial y actual</h2>${leyendaTonos([['beige', 'Inicial'], ['verde', 'Actual']])}${CAMPOS_MEDIDAS.map((m) => { const i = ini[m.k], a = g.m[m.k], d = Math.round((a - i) * 10) / 10, sube = m.k === 'biceps_reposo', tono = !d ? 'beige' : (d > 0) === sube ? 'verde' : 'rojo', max = Math.max(i, a);
      return `<div class="zona"><div><div class="fila"><b>${corto(m)}</b><span class="suave num">${kg(i)} → ${kg(a)} cm</span></div>${barra(i, max, 'beige', `${corto(m)} inicial`)}${barra(a, max, tono === 'beige' ? 'verde' : tono, `${corto(m)} actual`)}</div><span class="delta num ${tono}">${d ? `${d > 0 ? '+' : '−'}${kg(Math.abs(d))}` : '='}</span></div>`; }).join('')}</section>
    ${ms.length ? `<details class="tarjeta acordeon" data-k="medidas"${abierto('medidas')}><summary>Historial de medidas (${ms.length})</summary><ul class="lista">${ms.map((f) => `<li><span>${fechaCorta(f)} ${f.slice(0, 4)}<small class="num">${CAMPOS_MEDIDAS.filter((m) => estado.logs[f].medidas[m.k]).map((m) => `${corto(m)} ${kg(estado.logs[f].medidas[m.k])}`).join(' · ')}</small></span><button type="button" class="btn txt" data-accion="borrar-log" data-f="${f}" data-k="medidas" aria-label="Borrar medidas del ${fechaCorta(f)}">✕</button></li>`).join('')}</ul></details>` : ''}`;
  }
};

/* ───────────── 7. Buscador local y Open Food Facts ───────────── */
const FILTROS = [['prot', 'Alto en proteína'], ['bajo', 'Bajo en kcal'], ['crudo', 'Crudo'], ['cocido', 'Cocido'], ['unidad', 'Por unidad'], ['fav', 'Favoritos'], ['usados', 'Más usados']];
const MEDIDA_VAGA = /^(plato|taza|media taza|vaso|porción|puñado|cda|cdta|cucharada)/;
function usos() {
  const n = {};
  for (const d of Object.values(estado.comidas.dias)) for (const l of Object.values(d)) for (const i of l) n[i.id] = (n[i.id] ?? 0) + 1;
  return n;
}
/* Los filtros se suman entre sí; Crudo y Cocido juntos muestran ambos. */
function filtrar(lista) {
  const F = ui.filtros, n = F.has('usados') ? usos() : {}, fav = estado.comidas.favoritos, est = ['crudo', 'cocido'].filter((x) => F.has(x));
  const pal = sinTilde(ui.q.trim()).split(/\s+/).filter(Boolean);
  const r = lista.filter((a) => {
    const t = sinTilde(`${a.nombre} ${a.marca ?? ''} ${a.corto ?? ''} ${a.estado ?? ''}`);
    return pal.every((p) => t.includes(p)) && (!F.has('prot') || altaProteina(a)) && (!F.has('bajo') || bajaKcal(a)) && (!est.length || est.includes((a.estado ?? '').toLowerCase()))
      && (!F.has('unidad') || a.por === 'u' || a.u.some(([m]) => !MEDIDA_VAGA.test(m))) && (!F.has('fav') || fav.includes(a.id)) && (!F.has('usados') || n[a.id]);
  });
  return F.has('usados') ? r.sort((a, b) => n[b.id] - n[a.id]) : r;
}
/* Lo que más se repite, a un toque: recientes, favoritos y despensa. */
function tarjetaRapidos() {
  const fav = estado.comidas.favoritos.map(buscarId).filter(Boolean), rec = estado.comidas.recientes, desp = estado.comidas.propias.filter((a) => !a.partes).map(normal);
  const rap = (x, d) => `<button type="button"${datos(d)}><span>${esc(x.nombre)}</span><small class="num">${esc(x.cant)} · ${fmt(x.kcal)} kcal</small></button>`, fila = (n, l) => (l.length ? `<h3>${n}</h3><div class="rapidos">${l.join('')}</div>` : '');
  const h = [fila('Recientes', rec.map((r, i) => rap(r, { accion: 'rapido-rec', i }))), fila('Favoritos', fav.map((a, i) => rap(rec.find((r) => r.id === a.id) ?? porcionBase(a), { accion: 'rapido-fav', i }))), fila('Mi despensa', desp.map((a) => rap({ ...porcionBase(a), nombre: a.nombre }, { accion: 'sumar', id: a.id })))].filter(Boolean);
  return h.length ? `<section class="tarjeta pila-rapidos">${h.join('')}</section>` : '<p class="suave c" style="margin-bottom:12px">Lo que registres quedará aquí para repetirlo con un toque. Con la estrella lo guardas en Favoritos.</p>';
}
function htmlLocales() {
  const todos = catalogo(), propias = estado.comidas.propias.map(normal), cat = CATEGORIAS.find(([id]) => id === ui.cat), despensa = ui.cat === 'despensa';
  if (!ui.q.trim() && !ui.filtros.size && !ui.cat) {
    return `${tarjetaRapidos()}<div class="grilla">${CATEGORIAS.map(([id, n, ico, tono]) => { const q = todos.filter((a) => a.cat === id).length; return `<button type="button" class="${tono}" data-accion="cat" data-id="${id}"><i aria-hidden="true">${ico}</i><b>${n}</b><small class="num">${q} alimentos</small></button>`; }).join('')}
      <button type="button" class="verde" data-accion="cat" data-id="despensa"><i aria-hidden="true">🧺</i><b>Mi despensa</b><small class="num">${propias.length} ${propias.length === 1 ? 'guardado' : 'guardados'}</small></button></div>`;
  }
  const grupos = despensa ? [['Mis productos', propias.filter((a) => !a.partes)], ['Mis platos', propias.filter((a) => a.partes)], ['Vistos en Open Food Facts', estado.comidas.cache.map(normal)]] : [['', cat ? todos.filter((a) => a.cat === ui.cat) : todos]];
  const res = grupos.map(([n, l]) => [n, filtrar(l)]).filter(([, l]) => l.length), total = res.reduce((n, [, l]) => n + l.length, 0), vacia = despensa && !propias.length && !estado.comidas.cache.length;
  return `<section class="tarjeta"><div class="fila"><h2>${cat ? `${cat[2]} ${cat[1]}` : despensa ? '🧺 Mi despensa' : 'Resultados'} <span class="suave num">${total}</span></h2><button type="button" class="btn chico" data-accion="limpiar">‹ Categorías</button></div>
    ${total ? leyendaLuces + res.map(([n, l]) => `${n ? `<h3 class="mt">${n}</h3>` : ''}<ul class="lista">${l.map(filaAlimento).join('')}</ul>`).join('') : `<p class="nota beige mt">${vacia ? 'Tu despensa está vacía. Crea una comida o guarda un producto desde Open Food Facts.' : ui.filtros.has('fav') && !estado.comidas.favoritos.length ? 'Aún no tienes favoritos. Toca la estrella de un alimento.' : ui.filtros.has('usados') && !Object.keys(usos()).length ? 'Aquí aparecerán los alimentos que más registres.' : 'Nada coincide. Quita un filtro, prueba en Open Food Facts o crea la comida.'}</p>`}</section>`;
}
const pintarLocales = () => { const el = $('#locales'); if (el) el.innerHTML = htmlLocales(); document.querySelectorAll('[data-accion=filtro]').forEach((b) => b.setAttribute('aria-pressed', String(ui.filtros.has(b.dataset.id)))); };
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
    if (guardarEstado(estado, ['comidas'])) pintarLocales();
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

/* ───────────── 8. Render ───────────── */
function pintarBadge() {
  const { inicio, meta } = estado.config, f = hoy(), b = $('#badge'), total = difDias(inicio, meta);
  b.classList.toggle('prueba', f < inicio);
  b.textContent = f < inicio ? `PERIODO DE PRUEBA • Inicio oficial ${fechaCorta(inicio)}` : f < meta ? `DÍA ${difDias(inicio, f) + 1}/${total}` : f === meta ? '¡DÍA DE LA BODA!' : 'PLAN COMPLETADO';
}
const LLAVES = ['accion', 'id', 'n', 'i', 'f', 'k', 'comida', 'ej', 'c', 'que', 'tab', 'sub'];
/* Los anillos crecen desde su valor anterior (o desde cero al entrar a una vista). */
const anillos = () => [...document.querySelectorAll('#vista .anillo')];
function animarAnillos(antes) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const l = anillos(), fin = l.map((a) => a.getAttribute('stroke-dasharray')), ini = antes.length === l.length ? antes : fin.map((v) => `0 ${v.split(' ')[1]}`);
  l.forEach((a, i) => { if (ini[i] !== fin[i]) a.style.cssText = `transition:none;stroke-dasharray:${ini[i]}`; });
  $('#vista').getBoundingClientRect();
  l.forEach((a) => { a.style.cssText = ''; });
}
function render(arriba = false) {
  // Conserva foco y texto a medio escribir al redibujar.
  const act = document.activeElement, vista = $('#vista'), cont = vista.contains(act) ? vista : $('#sub').contains(act) ? $('#sub') : null;
  const attrs = cont && LLAVES.filter((k) => act.dataset[k] !== undefined).map((k) => `[data-${k}="${CSS.escape(act.dataset[k])}"]`).join('');
  const sel = cont && (act.id ? `#${act.id}` : attrs), borrador = Object.fromEntries(['peso-hoy', 'sueno', 'codigo', 'compra-nueva'].map((id) => [id, $(`#${id}`)?.value]));
  const antes = arriba ? [] : anillos().map((a) => a.getAttribute('stroke-dasharray'));
  fechaVista = hoy();
  pintarBadge();
  const ruta = `${ui.tab}/${ui.sub[ui.tab]}`, gs = GRUPOS[ui.tab], g = gs.find((x) => x.includes(ruta));
  $('#sub').classList.toggle('vacia', !gs.length);
  $('#sub').innerHTML = `<h1 class="oculto">${TITULOS[ui.tab]}</h1>${gs.length ? pildoras(gs.map(([n, r]) => [r, n]), g[1], 'ruta') : ''}`;
  vista.innerHTML = `${g?.length > 2 ? pildoras(g.slice(1).map((r) => [r, RUTAS[r]]), ruta, 'ruta', 'arena') : ''}${VISTAS[ruta]()}`;
  animarAnillos(antes);
  for (const [id, v] of Object.entries(borrador)) if (v && $(`#${id}`)) $(`#${id}`).value = v;
  document.querySelectorAll('.nav button').forEach((b) => (b.dataset.tab === (ui.tab === 'plan' ? 'progreso' : ui.tab) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (sel) $(sel, cont)?.focus({ preventScroll: true });
  if (arriba) scrollTo(0, 0);
}
/* 'hoy/checklist' es la lista dentro de Hoy: conserva el día elegido y baja hasta ella. */
function ir(tab, sub) {
  const lista = tab === 'hoy' && sub === 'checklist';
  ui.tab = tab; if (sub && !lista) ui.sub[tab] = sub;
  if (tab === 'hoy' && !lista) ui.ayer = false;
  const h = `#${tab}/${ui.sub[tab]}`;
  if (h !== location.hash) history.pushState(null, '', h);   // así el botón Atrás del teléfono vuelve a la vista anterior
  render(true);
  if (lista) $('#lista-dia').scrollIntoView({ block: 'start' });
}
addEventListener('popstate', () => { if (hoja.open) hoja.close(); if (!enlaceOficial() && leerRuta()) render(true); });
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

/* ───────────── 9. Hojas (diálogos) ───────────── */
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
const previaHTML = (est) => { const m = metasDia(est); return `<span><b class="num">${fmt(m.base)}</b>kcal hoy${m.enPiso ? ' (piso)' : ''}</span><span><b class="num">${fmt(proteinaMeta(est))} g</b>proteína</span><span><b class="num">${fmt(proyeccion(est).at(-1).peso, 1)} kg</b>estimado ${fechaCorta(est.config.meta)}</span>`; };

function abrirOnboarding() {
  abrirHoja('Bienvenido a MC103', `${AVISO_LOCAL}<form data-form="datos" data-onboarding="1" novalidate>${camposHTML(CAMPOS_CUERPO)}<div class="campos">${sexoHTML()}</div><fieldset><legend>Medidas iniciales</legend>${camposHTML(CAMPOS_MEDIDAS)}</fieldset><p class="error" role="alert"></p><button class="btn pri ancho">Comenzar</button></form>`, `<div class="previa tres" id="previa">${previaHTML(estado)}</div>`);
}
function abrirAjustes() {
  const k = estado.config, sem = estado.rutinas.semana;
  abrirHoja('Ajustes', `${AVISO_LOCAL}
    <section style="margin-bottom:20px"><h3>Recordatorios</h3><p class="suave">Avisos en el calendario de tu teléfono.</p><button type="button" class="btn ancho mt" data-accion="recordatorios">Configurar recordatorios</button></section>
    <section style="margin-bottom:20px"><h3>Respaldo</h3><p class="suave">Si borras los datos de Chrome se pierde todo. Exporta un archivo de vez en cuando. Tus fotos de avance no van en ese archivo.</p><div class="botones mt"><button type="button" class="btn pri" data-accion="exportar">Exportar</button><button type="button" class="btn" data-accion="importar">Importar</button></div><input type="file" id="archivo" accept="application/json,.json" hidden></section>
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
  const min = pesoMinimo(est.perfil.altura);
  if (est.perfil.metaKg > 0 && pesoMeta(est) < min) return { campo: e['perfil.metaKg'], error: `Esa meta queda bajo un peso saludable para tu altura (mínimo ${fmt(Math.ceil(min))} kg).` };
  return { est };
}
const pesoMinimo = (cm) => 18.5 * (cm / 100) ** 2;
function mostrarError(form, r) {
  form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
  $('.error', form).textContent = r?.error ?? '';
  if (r?.campo) { r.campo.setAttribute('aria-invalid', 'true'); r.campo.focus(); }
}
function abrirMedir() {
  const m = medidasActuales(estado);
  abrirHoja('Registrar medidas', `<p class="suave" style="margin-bottom:12px">Completa solo las que mediste. En gris ves la última.</p><form data-form="medidas" novalidate><label class="campo">Fecha<input type="date" name="fecha" max="${hoy()}" value="${fDia()}"></label><div class="campos mt">${CAMPOS_MEDIDAS.map((f) => campoHTML(f, estado.logs[fDia()]?.medidas?.[f.k], kg(m[f.k]))).join('')}</div><p class="error" role="alert"></p><button class="btn pri ancho">Guardar medidas</button></form>`);
}

function abrirHabito() {
  abrirHoja('Agregar hábito', `<p class="suave" style="margin-bottom:8px">Ideas para partir</p><div class="botones">${[['Comer verduras', 'tarde'], ['8.000 pasos', 'tarde'], ['No picotear en la tarde', 'tarde'], ['Pantallas fuera 30 min antes', 'noche']].map(([n, m]) => `<button type="button" class="btn chico" data-accion="idea-habito" data-n="${n}" data-id="${m}">${n}</button>`).join('')}</div>
    <form data-form="habito" class="mt" novalidate><label class="campo">Nombre<input name="nombre" maxlength="60" autocomplete="off"></label><label class="campo">Momento del día<select name="m">${MOMENTOS.map(([id, n]) => opcion(id, n, momentoAhora())).join('')}</select></label><p class="error" role="alert"></p><button class="btn pri ancho">Agregar</button></form>`);
}
function abrirHabitos() {
  const { ocultos } = estado.config.habitos, todos = habitosDe(estado.config);
  abrirHoja('Mostrar u ocultar', `<p class="suave">Los ocultos no cuentan en tu porcentaje.</p>${MOMENTOS.map(([m, n]) => `<h3 class="mt">${n}</h3><ul class="lista">${todos.filter((h) => h.m === m).map((h) => `<li><label class="marcar" style="flex:1"><input type="checkbox" data-habito="${esc(h.id)}"${ocultos.includes(h.id) ? '' : ' checked'}><span>${esc(h.nombre)}</span></label>${h.desde ? `<button type="button" class="btn txt" data-accion="borrar-habito" data-id="${esc(h.id)}" aria-label="Borrar ${esc(h.nombre)}">✕</button>` : ''}</li>`).join('')}</ul>`).join('')}<button type="button" class="btn pri ancho mt" data-accion="nuevo-habito">+ Agregar hábito</button>`);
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
    <div class="campos"><label class="campo">Valores por<select name="por"><option value="g"${g ? ' selected' : ''}>100 g</option><option value="u"${g ? '' : ' selected'}>1 porción</option></select></label>${num('gu', 'Gramos por porción (opcional)', a.u?.[0]?.[1])}</div>
    <label class="campo">Categoría (opcional)<select name="cat"><option value="">Solo en Mi despensa</option>${CATEGORIAS.map(([id, n]) => opcion(id, n, a.cat)).join('')}</select></label>`}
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

/* ───────────── 10. Acciones ───────────── */
function sumarMcd(n) { estado.comidas.mcd[lunesDe(fDia())] = Math.max(0, mcdSemana() + n); guardar('comidas'); render(); }
function registrar(x, comida = ui.comida) {
  const f = fDia(), item = { ...x, ...(f === hoy() && { hora: horaAhora() }) };
  comidaDe(f)[comida].push(item);
  estado.comidas.recientes = [x, ...estado.comidas.recientes.filter((r) => r.id !== x.id)].slice(0, 10);
  if (hoja.open) hoja.close();
  if (!guardar('comidas')) return;
  render();
  const donde = `${COMIDAS.find((m) => m.id === comida).nombre}${f === hoy() ? '' : f === ayer() ? ' de ayer' : ` del ${fechaCorta(f)}`}`;
  if (x.fuente === 'mcd') toast(`${x.nombre} en ${donde}`, 'Sumar break', () => sumarMcd(1), 7000);
  else toast(`${x.nombre} en ${donde}`, 'Deshacer', () => { const l = comidaDe(f)[comida], i = l.indexOf(item); if (i >= 0) l.splice(i, 1); guardar('comidas'); render(); });
}
function quitarCon(lista, i, partes, texto) {
  const [x] = lista.splice(i, 1);
  guardar(...partes); render();
  toast(texto(x), 'Deshacer', () => { lista.splice(i, 0, x); guardar(...partes); render(); });
}
/* Registro de series de hoy para un ejercicio; se crea al primer uso. */
function serieDe({ ej, n, series, tope }) {
  const d = (estado.rutinas.registros[fDia()] ??= {}), r = (d[ej] ??= { tope: Number(tope), s: [] });
  while (r.s.length < Number(series)) r.s.push({ kg: null, reps: null, ok: false });
  return r.s[n];
}
/* Lo escrito a medias no pasa de un día a otro. */
const limpiarCampos = () => { for (const id of ['peso-hoy', 'sueno']) if ($(`#${id}`)) $(`#${id}`).value = ''; };
const ACCIONES = {
  // Cada sección de la barra abre siempre en su primera vista: lo de hoy.
  tab: (d) => ir(d.tab, SUBS[d.tab][0][0]),
  ruta: (d) => ir(...d.id.split('/')), mas: abrirMas, dato: (d) => abrirDato(d.id),
  'desde-mas'({ que, ...d }, b) { hoja.close(); ACCIONES[que](d, b); },
  oficial: () => abrirOficial(),
  'ver-agua'() { ui.abiertos.add('agua'); render(); $('[data-k=agua]').scrollIntoView({ block: 'center' }); },
  'dia-mover'(d) { const f = sumarDias(fDia(), Number(d.n)); ui.ayer = f < hoy() && f; limpiarCampos(); render(); },
  ir: (d) => ir(d.tab, d.sub), nada() {},
  ajustes: abrirAjustes, medir: abrirMedir, cerrar() { if (por?.destino === 'plato' && plato && $('#pv')) { por = null; abrirPlato(); } else hoja.close(); },
  modo(d) { const l = logDe(fDia()); l.mision = { ...l.mision, modo: d.id, hecho: d.id !== 'descanso' && !!l.mision?.hecho }; guardar('logs'); render(); },
  hecho() { const f = fDia(), l = logDe(f), h = !l.mision?.hecho; l.mision = { modo: modoDe(estado, f), hecho: h, ...(h && f === hoy() && { hora: horaAhora() }) }; guardar('logs'); render(); if (h) toast('¡Misión cumplida!'); },
  agua(d) { const l = logDe(fDia()), n = Number(d.n); l.agua = l.agua === n ? n - 1 : n; guardar('logs'); render(); },
  'mas-agua'() {
    const l = logDe(fDia()), antes = l.agua ?? 0;
    l.agua = antes + 1; guardar('logs'); render();
    toast(`Agua: ${fmt(l.agua * estado.config.vasoMl / 1000, 1)} L`, 'Deshacer', () => { l.agua = antes; guardar('logs'); render(); }, 3500);
  },
  'dia-edit'(d) { ui.ayer = d.id === 'ayer' && ayer(); limpiarCampos(); render(); },
  habito(d) {
    const f = fDia(), l = logDe(f), h = checklist(estado, f).lista.find((x) => x.id === d.id);
    if (d.id === 'entreno') return modoDe(estado, f) === 'descanso' ? toast('Es día de descanso: ya cuenta como cumplido.') : ACCIONES.hecho();
    // Lo que ya se cumplió con datos no se desmarca a mano; todo lo demás se puede marcar directo.
    if (h.ok && !h.manual) return toast('Se marcó sola con lo que anotaste. Para cambiarla, edita ese registro.');
    const m = (l.habitos ??= {});
    if (m[d.id]) delete m[d.id]; else m[d.id] = true;
    guardar('logs'); render();
  },
  cardio() {
    const l = logDe(fDia());
    if (l.mision?.hecho) return toast('Tu entrenamiento de ese día ya incluye el cardio.');
    const m = (l.habitos ??= {});
    if (m.cardio) delete m.cardio; else m.cardio = true;
    guardar('logs'); render();
  },
  'a-campo'(d) { ui.abiertos.add(d.id === 'sueno' ? 'mom-noche' : 'mom-manana'); ir('hoy', 'checklist'); const i = $(`#${d.id}`); if (!i) return toast('Ese hábito está oculto. Actívalo en Mostrar u ocultar.'); i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); },
  'ver-rutina'() { (logDe(fDia()).habitos ??= {}).rutina = true; guardar('logs'); ir('rutina', 'hoy'); },
  animo(d) { const m = (logDe(fDia()).animo ??= {}), n = Number(d.n); if (m[d.id] === n) delete m[d.id]; else m[d.id] = n; guardar('logs'); render(); },
  'nuevo-habito': () => abrirHabito(), 'ver-habitos': () => abrirHabitos(),
  'idea-habito'(d) { const e = $('form[data-form=habito]', hoja).elements; e.nombre.value = d.n; e.m.value = d.id; },
  'borrar-habito'(d) {
    const k = estado.config.habitos;
    if (!confirm('¿Borrar este hábito? También deja de contar en los días anteriores.')) return;
    k.propios = k.propios.filter((h) => h.id !== d.id); k.ocultos = k.ocultos.filter((x) => x !== d.id);
    guardar('config'); render(); abrirHabitos();
  },
  copiar(d) {
    const f = fDia(), previo = sumarDias(f, -1), ms = d.id === 'todo' ? COMIDAS.map((m) => m.id) : [d.id], nuevos = [];
    for (const m of ms) for (const { hora, ...x } of itemsDe(previo, m)) { const i = structuredClone(x); comidaDe(f)[m].push(i); nuevos.push([m, i]); }
    if (!guardar('comidas')) return;
    render();
    toast(`Copiado: ${nuevos.length} ${nuevos.length === 1 ? 'alimento' : 'alimentos'}.${nuevos.some(([, i]) => i.fuente === 'mcd') ? " Incluye McDonald's: revisa tu contador." : ''}`, 'Deshacer', () => { for (const [m, i] of nuevos) { const l = comidaDe(f)[m], p = l.indexOf(i); if (p >= 0) l.splice(p, 1); } guardar('comidas'); render(); }, 7000);
  },
  cat(d) { ui.cat = d.id; pintarLocales(); $('.filtros').scrollIntoView({ block: 'start' }); },
  filtro(d) { if (ui.filtros.has(d.id)) ui.filtros.delete(d.id); else ui.filtros.add(d.id); pintarLocales(); },
  limpiar() { ui.cat = ''; ui.q = ''; ui.filtros.clear(); $('#q').value = ''; $('#q-off').hidden = true; pintarLocales(); },
  despensa() { ui.cat = 'despensa'; ui.q = ''; ui.filtros.clear(); ir('comida', 'buscar'); $('#locales').scrollIntoView({ block: 'center' }); },
  mcd: (d) => sumarMcd(Number(d.n)),
  'sel-comida'(d) {
    ui.comida = d.id;
    document.querySelectorAll('[data-accion=sel-comida]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === d.id)));
  },
  'agregar-a'(d) { Object.assign(ui, { comida: d.id, cat: '', q: '' }); ui.filtros.clear(); ir('comida', 'buscar'); },
  // Rutina
  'dia-rutina'(d) { ui.diaRutina = d.f; render(); }, fase(d) { ui.fase = Number(d.n); render(); }, 'sesion-fase'(d) { ui.sesionF = d.id; render(); }, 'sesion-b'(d) { ui.sesionB = d.id; render(); },
  serie(d, b) {
    const s = serieDe(d), fila = b.parentElement;
    const antes = record(estado, d.ej);
    s.ok = !s.ok;
    ui.esf = s.ok && s.rir === undefined && !EJ[d.ej].seg ? `${d.ej}|${d.n}` : null;
    if (s.ok) {
      for (const c of ['kg', 'reps']) if (s[c] === null) s[c] = leerNum($(`[data-c=${c}]`, fila).placeholder, c === 'kg' ? 1 : 0) || 0;
      const slot = b.closest('[data-k]').dataset.k.slice(3);
      if (Number(d.desc)) partirCrono(slot, Number(d.desc));
    }
    guardar('rutinas'); render();
    // Avisa solo si ya había una sesión anterior con la cual comparar.
    if (s.ok && s.reps > 0 && antes && antes.h[0].f < fDia() && mejorQue(d.ej, { kg: s.kg ?? 0, reps: s.reps }, antes.mejor)) toast(`🏆 ¡Nuevo récord! ${serieTxt(d.ej, { kg: s.kg ?? 0, reps: s.reps })}`, 'Ver', () => abrirRecord(d.ej));
  },
  esfuerzo(d) { const k = `${d.ej}|${d.n}`; ui.esf = ui.esf === k ? null : k; render(); },
  reserva(d, b) {
    const q = $('.serie [data-accion=serie]', b.closest('.series')).dataset, s = serieDe({ ...q, n: Number(d.n) }), v = Number(d.v);
    if (s.rir === v) delete s.rir; else s.rir = v;
    ui.esf = null; guardar('rutinas'); render();
  },
  'nota-ej': (d) => abrirNota(d.id),
  'borrar-nota'(d) { const n = estado.rutinas.notas[d.id]; delete estado.rutinas.notas[d.id]; hoja.close(); guardar('rutinas'); render(); toast('Nota borrada', 'Deshacer', () => { estado.rutinas.notas[d.id] = n; guardar('rutinas'); render(); }); },
  discos: (d) => abrirDiscos(d.id),
  'discos-total'(d) { disco.total = Number(d.v); $('#disco-total').value = kd(disco.total); pintarDiscos(); },
  'disco-hay'(d, b) {
    const v = Number(d.v), l = estado.rutinas.discos, hay = l.includes(v);
    if (hay && l.length === 1) return toast('Deja al menos un disco.');
    estado.rutinas.discos = DISCOS.filter((x) => (x === v ? !hay : l.includes(x)));
    b.setAttribute('aria-pressed', String(!hay)); guardar('rutinas'); pintarDiscos();
  },
  'ver-record': (d) => abrirRecord(d.id),
  'zona-rec'(d) { ui.zonaRec = d.id; render(); },
  'borrar-sesion'(d) {
    if (!confirm(`¿Borrar las series de ${EJ[d.id].n} del ${fechaCorta(d.f)}? No se puede deshacer.`)) return;
    const reg = estado.rutinas.registros;
    delete reg[d.f][d.id];
    if (!Object.keys(reg[d.f]).length) delete reg[d.f];
    guardar('rutinas'); render(); abrirRecord(d.id);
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
    const { act, ops: o0 } = trioDe(d.id), usados = listaHoy().filter((x) => x.id !== d.id).map((x) => reemplazo(x.id)), ops = [...o0, ...Object.keys(EJ).filter((o) => !o0.includes(o) && sector(o) === sector(d.id) && (modoDe(estado, hoy()) === 'casa' ? enCasa(o) : !EJ[o].casa))].filter((o) => !usados.includes(o));
    abrirHoja('Cambiar ejercicio', `<p class="suave">Primero tus 3 opciones y después el resto de la zona. Cada ejercicio guarda su propio historial.</p><ul class="lista mt">${ops.map((o) => `<li><i class="mini-ej" style="background-image:url(${imagenDe(o).src})" aria-hidden="true"></i><span style="flex:1">${EJ[o].n}<small>${EJ[o].m} · ${equipoDe(o).n}</small></span><button type="button" class="btn ${o === act ? '' : 'pri'}" data-accion="elegir-ej" data-id="${d.id}" data-por="${o}"${o === act ? ' disabled' : ''}>${o === act ? 'Actual' : 'Usar'}</button></li>`).join('')}</ul>`);
  },
  ficha: (d) => abrirFicha(d.id),
  demo(d, b) { if (!b.classList.contains('fija')) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); },
  'sumar-ej'(d) {
    const s = estado.rutinas.sumados, l = (s[fDia()] ??= []), i = l.indexOf(d.id);
    if (i < 0) { l.push(d.id); ui.abiertos.add(`ej-${d.id}`); } else l.splice(i, 1);
    if (!l.length) delete s[fDia()];
    hoja.close();
    if (guardar('rutinas')) { render(); toast(i < 0 ? `${EJ[d.id].n}: agregado a hoy.` : 'Quitado de hoy. Tus series quedan guardadas.', i < 0 && !(ui.tab === 'rutina' && ui.sub.rutina === 'hoy') ? 'Ver' : undefined, () => ir('rutina', 'hoy')); }
  },
  sector(d) { ui.sector = d.id; render(); }, lugar(d) { ui.lugar = d.id; render(); },
  biblioteca(d) { ui.sector = d.id ?? (sesionDe(estado, fDia()) ? sector((deHoyIds()[0]) ?? 'prensa') : ui.sector); ui.lugar = modoDe(estado, fDia()) === 'casa' ? 'casa' : 'gym'; ir('rutina', 'ejercicios'); },
  rotar(d) {
    usarHoy(d.id, siguiente(d.id));
    guardar('rutinas'); render();
    $(`[data-accion="rotar"][data-id="${d.id}"]`)?.focus({ preventScroll: true });
  },
  variar() {
    let n = 0;
    for (const x of listaHoy()) if (!conSeries(reemplazo(x.id))) { const s = siguiente(x.id); if (s !== reemplazo(x.id)) { usarHoy(x.id, s); n++; } }
    guardar('rutinas'); render();
    toast(n ? 'Rutina variada. Los ejercicios con series hechas no cambian.' : 'Ya tienes series hechas en todos.');
  },
  'fijar-ej'(d) {
    const id = reemplazo(d.id), p = estado.rutinas.preferidos;
    if (id === d.id) delete p[d.id]; else p[d.id] = id;
    usarHoy(d.id, id); guardar('rutinas'); render();
    toast(`${EJ[id].n} queda fijo en tu plan.`);
  },
  'elegir-ej'(d) { usarHoy(d.id, d.por); hoja.close(); guardar('rutinas'); render(); },
  // Comida
  porcion: (d) => abrirPorcion(d.id), sumar(d) { const a = buscarId(d.id); if (a) registrar(porcionBase(a)); },
  atajo(d) { por.modo = d.modo === 'g' || d.modo === 'u' ? d.modo : Number(d.modo); por.n = Number(d.n); const y = hoja.scrollTop; pintarPorcion(); hoja.scrollTop = y; },
  favorito(d) { const l = estado.comidas.favoritos, i = l.indexOf(d.id); if (i < 0) l.push(d.id); else l.splice(i, 1); guardar('comidas'); render(); },
  'rapido-fav'(d) { const a = estado.comidas.favoritos.map(buscarId).filter(Boolean)[d.i]; registrar(estado.comidas.recientes.find((r) => r.id === a.id) ?? porcionBase(a)); },
  'rapido-rec': (d) => registrar(estado.comidas.recientes[d.i]),
  ejemplo: (d) => registrar(itemEjemplo(EJEMPLOS.find((x) => x.id === d.id))),
  'quitar-comida': (d) => quitarCon(comidaDe(fDia())[d.comida], Number(d.i), ['comidas'], (x) => `Quitado: ${x.nombre}`),
  'borrar-propio'(d) { hoja.close(); quitarCon(estado.comidas.propias, estado.comidas.propias.findIndex((a) => a.id === d.id), ['comidas'], (x) => `Borrado: ${x.nombre}`); },
  'crear-comida': () => abrirAlimento({ nombre: ui.q, cat: ui.cat }),
  'editar-valores'(d) { const p = estado.comidas.propias.find((a) => a.id === d.id); abrirAlimento(p ? normal(p) : buscarId(d.id), p ? 'propio' : 'ajuste'); },
  'quitar-ajuste'(d) { delete estado.comidas.ajustes[d.id]; guardar('comidas'); render(); abrirPorcion(d.id, por?.destino); },
  'guardar-off'(d) { const a = buscarId(d.id); abrirAlimento({ ...a, id: '', nombre: a.marca ? `${a.nombre} (${a.marca})` : a.nombre }); },
  escanear, 'armar-plato'() { plato = { nombre: '', items: [], q: '' }; abrirPlato(); },
  'plato-de'(d) { plato = { nombre: '', items: itemsDe(fDia(), d.id).map((i) => ({ ...i })), q: '' }; abrirPlato(); },
  'plato-elegir'(d) { plato.nombre = $('#plato-nombre').value; abrirPorcion(d.id, 'plato'); }, 'plato-quitar'(d) { plato.nombre = $('#plato-nombre').value; plato.items.splice(Number(d.i), 1); abrirPlato(); },
  // Plan y progreso
  semana(d) { ui.semana = Number(d.n); render(); }, 'ver-dias'(d) { ui.lunes = lunesDe(d.f); ui.dia = d.f; ir('plan', 'diario'); }, 'dia-plan'(d) { ui.dia = d.f; render(); },
  'ver-semana'(d) { ui.progLunes = d.f; ACCIONES.ir({ tab: 'progreso', sub: 'semanal' }); },
  'rango-peso'(d) { ui.rangoPeso = d.id; render(); },
  'editar-dia'(d) { ui.ayer = d.f < hoy() && d.f; ir('hoy', 'checklist'); },
  'detalle-dia'(d) { ui.dia = d.f; ir('progreso', 'diario'); },
  'nav-lunes'(d) { ui.lunes = sumarDias(ui.lunes ?? lunesDe(hoy()), 7 * Number(d.n)); render(); }, 'nav-prog'(d) { ui.progLunes = sumarDias(ui.progLunes ?? lunesDe(hoy()), 7 * Number(d.n)); render(); },
  'nav-dia'(d) { const f = ui.dia && ui.dia <= hoy() ? ui.dia : hoy(); ui.dia = sumarDias(f, Number(d.n)); render(); },
  'nav-mes'(d) { const [a, m] = (ui.mes ?? hoy().slice(0, 7)).split('-').map(Number); ui.mes = new Date(Date.UTC(a, m - 1 + Number(d.n), 1)).toISOString().slice(0, 7); render(); },
  'borrar-log'(d) { const l = estado.logs[d.f], x = l[d.k]; delete l[d.k]; guardar('logs'); render(); toast('Registro borrado', 'Deshacer', () => { l[d.k] = x; guardar('logs'); render(); }); },
  // Ajustes
  exportar() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'MC103', version: 2, ...estado }, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `mc103-respaldo-${hoy()}.json` }).click();
    estado.config.respaldo = hoy(); guardar('config'); render();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  importar: () => $('#archivo').click(),
  async 'borrar-todo'() {
    if (!confirm('¿Borrar todos los datos y fotos de MC103 en este teléfono? No se puede deshacer.')) return;
    PARTES.forEach((p) => { localStorage.removeItem(clave(p)); localStorage.removeItem(`${clave(p)}.dañado`); });
    try { await fotosDB.vaciar(); } catch { /* sin fotos guardadas */ }
    location.reload();
  }
};
const FORMS = {
  'nota-ej'(form) {
    const t = form.elements.nota.value.trim().slice(0, NOTA_MAX), id = form.dataset.id;
    if (t) estado.rutinas.notas[id] = t; else delete estado.rutinas.notas[id];
    hoja.close(); if (guardar('rutinas')) toast(t ? 'Nota guardada' : 'Sin nota'); render();
  },
  habito(form) {
    const nombre = form.elements.nombre.value.trim(), k = estado.config.habitos;
    if (!nombre) return mostrarError(form, { campo: form.elements.nombre, error: 'Escribe un nombre.' });
    if ([...HABITOS.filter((h) => h.id !== 'creatina'), ...habitosDe(estado.config)].some((h) => sinTilde(h.nombre) === sinTilde(nombre))) return mostrarError(form, { campo: form.elements.nombre, error: 'Ya tienes un hábito con ese nombre.' });
    k.propios.push({ id: `h${Date.now()}`, nombre, m: form.elements.m.value, desde: fDia() });
    ui.abiertos.add(`mom-${form.elements.m.value}`);
    hoja.close(); if (guardar('config')) toast(`Hábito agregado: ${nombre}`); render();
  },
  peso(form) {
    const v = leerNum(form.elements.peso.value, 1);
    if (!valido(CAMPOS_CUERPO[0], v)) return mostrarError(form, { campo: form.elements.peso, error: 'Ingresa tu peso en kg, por ejemplo 114,6.' });
    logDe(fDia()).peso = v;
    // Si nunca confirmó su peso inicial, el primer pesaje real pasa a ser el punto de partida.
    if (!estado.perfil.pesoConfirmado) Object.assign(estado.perfil, { pesoInicial: v, pesoConfirmado: true });
    // Corregir el peso del día oficial mueve la partida, no el peso meta.
    if (fDia() === estado.perfil.oficial && v > pesoMeta(estado)) Object.assign(estado.perfil, { metaKg: Math.round((v - pesoMeta(estado)) * 10) / 10, pesoInicial: v });
    form.elements.peso.value = ''; form.elements.peso.blur(); if (hoja.contains(form)) hoja.close();
    if (guardar('logs', 'perfil')) toast(`Peso guardado: ${fmt(v, 1)} kg. Tu tendencia: ${fmt(tendenciaEn(estado, hoy()) ?? v, 1)} kg.`);
    render();
  },
  oficial(form) {
    const e = form.elements, f = e.f.value, v = leerNum(e.peso.value, 1), meta = leerNum(e.meta.value, 1), min = pesoMinimo(estado.perfil.altura);
    if (!esFecha(f) || f > hoy()) return mostrarError(form, { campo: e.f, error: 'Elige un día hasta hoy.' });
    if (!valido(CAMPOS_CUERPO[0], v)) return mostrarError(form, { campo: e.peso, error: 'Ingresa tu peso en kg, por ejemplo 114,6.' });
    if (!(meta < v)) return mostrarError(form, { campo: e.meta, error: 'Tu peso meta tiene que ser menor que tu peso de partida.' });
    if (meta < min) return mostrarError(form, { campo: e.meta, error: `Esa meta queda bajo un peso saludable para tu altura (mínimo ${fmt(Math.ceil(min))} kg).` });
    const antes = structuredClone({ perfil: estado.perfil, log: estado.logs[f] }), medidas = medidasActuales({ ...estado, logs: Object.fromEntries(Object.entries(estado.logs).filter(([d]) => d <= f)) });
    Object.assign(logDe(f), { peso: v, medidas });
    Object.assign(estado.perfil, { pesoInicial: v, metaKg: Math.round((v - meta) * 10) / 10, pesoConfirmado: true, oficial: f, medidas: { ...medidas } });
    hoja.close();
    if (guardar('logs', 'perfil')) toast(`Punto de partida: ${fmt(v, 1)} kg.`, 'Deshacer', () => { estado.perfil = antes.perfil; if (antes.log) estado.logs[f] = antes.log; else delete estado.logs[f]; guardar('logs', 'perfil'); render(); }, 7000);
    render();
  },
  sueno(form) {
    const v = leerNum(form.elements.sueno.value, 1);
    if (!(v > 0 && v <= 24)) return mostrarError(form, { campo: form.elements.sueno, error: 'Ingresa las horas, por ejemplo 7,5.' });
    logDe(fDia()).sueno = v; form.elements.sueno.blur(); if (hoja.contains(form)) hoja.close();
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
    const f = form.elements.fecha.value;
    if (!esFecha(f) || f > hoy()) return mostrarError(form, { campo: form.elements.fecha, error: 'Elige una fecha hasta hoy.' });
    // Suma a lo ya medido ese día, para poder anotarlo por partes.
    logDe(f).medidas = { ...(f === fDia() ? {} : estado.logs[f]?.medidas), ...n };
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
    const a = { ...(viejo?.partes && { partes: viejo.partes }), id: viejo?.id ?? `u${Date.now()}`, fuente: 'propio', nombre: e.nombre.value.trim(), por: e.por.value, ...v, u: gu ? [['porción', gu]] : [], ...(e.cat.value && { cat: e.cat.value }) };
    if (viejo) l[i] = a; else l.push(a);
    if (guardar('comidas')) { render(); abrirPorcion(a.id, destino); }
  },
  plato(form) {
    const nombre = form.elements.nombre.value.trim();
    if (!plato.items.length) return mostrarError(form, { error: 'Agrega al menos un alimento.' });
    const a = { id: `p${Date.now()}`, fuente: plato.items.some((i) => i.fuente === 'mcd') ? 'mcd' : 'propio', nombre: nombre || plato.items.map((i) => i.nombre).join(' + ').slice(0, 120), por: 'u', u: [], ...sumarItems(plato.items), partes: plato.items.map((i) => `${i.nombre}${i.cant ? ` ${i.cant}` : ''}`) };
    estado.comidas.propias.push(a); estado.comidas.favoritos.push(a.id); plato = null;
    hoja.close();
    if (guardar('comidas')) { Object.assign(ui, { cat: '', q: '' }); ui.filtros.clear(); ir('comida', 'buscar'); toast('Plato guardado en Favoritos: súmalo con un toque.'); }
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

/* ───────────── 11. Eventos y arranque ───────────── */
document.addEventListener('click', (ev) => {
  if (ev.target === hoja) return hoja.close();
  const b = ev.target.closest('[data-accion]');
  if (b) ACCIONES[b.dataset.accion]?.(b.dataset, b);
});
document.addEventListener('submit', (ev) => { ev.preventDefault(); FORMS[ev.target.dataset.form]?.(ev.target); });
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'q') { ui.q = t.value; $('#q-off').hidden = !ui.q.trim(); pintarLocales(); return; }
  if (t.id === 'plato-q') return filtrarPlato(t.value);
  if (t.closest('[data-form=oficial]')) return bajaOficial();
  if (t.id === 'disco-total') { const v = leerNum(t.value, 2); disco.total = v > 0 && v <= 600 ? v : 0; pintarDiscos(); return; }
  if (t.id === 'disco-barra') { const v = leerNum(t.value, 2); if (v >= 0 && v <= 60) { estado.rutinas.barras[disco.id] = v; guardar('rutinas'); pintarDiscos(); } return; }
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
    const s = kg(sugerencia(estado, id, fDia()).kg);
    document.querySelectorAll(`[data-c=kg][data-ej="${id}"]`).forEach((i) => { i.placeholder = s; });
    return;
  }
  const form = t.closest('form[data-form=datos]'), r = form && leerDatos(form);
  if (r?.est) $('#previa').innerHTML = previaHTML(r.est);
});
document.addEventListener('change', (ev) => {
  const id = ev.target.dataset?.habito;
  if (!id) return;
  const k = estado.config.habitos;
  k.ocultos = ev.target.checked ? k.ocultos.filter((x) => x !== id) : [...k.ocultos, id];
  guardar('config'); render();
});
document.addEventListener('change', (ev) => {
  if (ev.target.id !== 'otro-dia') return;
  const f = ev.target.value;
  if (esFecha(f) && f <= hoy()) ui.ayer = f < hoy() && f;
  limpiarCampos(); render();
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
const revisarDia = () => { if (!document.hidden && fechaVista !== hoy()) { ui.comida = comidaPorHora(); ui.ayer = false; render(); } };
document.addEventListener('visibilitychange', () => { revisarDia(); if (!document.hidden && crono.corre) latido(); });
setInterval(revisarDia, 30000);
addEventListener('storage', (ev) => { if (!ev.key || PARTES.some((p) => ev.key === clave(p))) { estado = cargar(); render(); } });

/* Módulos extra: comparten el estado y las herramientas de esta interfaz. */
const X = crearExtras({
  get estado() { return estado; }, $, ui, hoja, abrirHoja, buscarId, catalogo, fDia, guardar, horaAhora, ir, itemEjemplo, itemsDe, kcalExtra, kg, logDe, mostrarError, normal, opcion, porcionBase, registrar, render, selectorComida, sinTilde, toast
});
const Y = crearAsistente({
  get estado() { return estado; }, $, ui, hoja, abrirHoja, buscarId, catalogo, demo, esquemaHoy, itemsDe, kg, porcionBase, repsTxt, sinTilde, salvadoras: X.salvadoras, hacer: (que, d, b) => ACCIONES[que]?.(d, b)
});
const R = crearRecordatorios({ get estado() { return estado; }, hoja, abrirHoja, guardar, mostrarError, opcion, toast });
Object.assign(ACCIONES, R.ACCIONES); Object.assign(FORMS, R.FORMS);
Object.assign(ACCIONES, Y.ACCIONES); Object.assign(FORMS, Y.FORMS);
Object.assign(VISTAS, X.VISTAS); Object.assign(ACCIONES, X.ACCIONES); Object.assign(FORMS, X.FORMS);

render();
if (location.hash === '#hoy/checklist') $('#lista-dia').scrollIntoView({ block: 'start' });
X.vigilar(2500);
if (!estado.perfil.onboarding) abrirOnboarding(); else enlaceOficial();
navigator.storage?.persist?.().catch(() => {});

/* Debe coincidir con CACHE en sw.js. */
const VERSION = 'mc103-v14';
if ('serviceWorker' in navigator) {
  // La versión nueva se activa sola (skipWaiting) y la página se recarga una vez para usarla.
  let habia = !!navigator.serviceWorker.controller;
  let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habia) { habia = true; return; }                  // primera instalación: no hay nada que recargar
    if (!recargando) { recargando = true; location.reload(); }
  });
  // Si el cambio ocurrió mientras esta página cargaba, el aviso se pierde: se pregunta la versión y se recarga una sola vez.
  navigator.serviceWorker.addEventListener('message', ({ data }) => {
    if (!data?.version || data.version === VERSION || recargando || sessionStorage.getItem('mc103.recarga') === data.version) return;
    recargando = true; sessionStorage.setItem('mc103.recarga', data.version); location.reload();
  });
  navigator.serviceWorker.startMessages();
  navigator.serviceWorker.controller?.postMessage({ version: true });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    // Una versión nueva puede quedar en espera si la anterior tenía una petición a medias: se le insiste.
    const activar = () => reg.waiting?.postMessage({ activar: true });
    const insistir = () => [1500, 4000, 10000, 30000].forEach((ms) => setTimeout(activar, ms));
    insistir(); reg.addEventListener('updatefound', insistir);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { activar(); reg.update().catch(() => {}); } });
    // Las ilustraciones se guardan aparte, en segundo plano, para verlas sin conexión.
    navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ imagenes: IMAGENES }));
  }).catch(() => { /* sin SW la app funciona igual, solo que con conexión */ });
}

/* API de consola para revisar cálculos. */
window.MC103 = { get estado() { return estado; }, tmb, grasaNavy, metasPara, metasDia, ritmo, proyeccion, pesoPromedio, proteinaMeta, cumplimiento, checklist, racha, volumen, movimiento, metasMacros, fases, semanas, tendencia, ajusteSuave, proximaFoto, medallas, mejorRacha, fotosDB, MODOS };
