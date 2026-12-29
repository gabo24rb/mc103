/* MC103 · Componentes visuales en SVG/CSS: esferas, puntos, píldoras, cajitas y gráfico de líneas. */
import { fmt, esc, fechaCorta, sumarDias, difDias } from './motor.js';

export const COLOR = { verde: '#4E9A62', amarillo: '#D4A017', rojo: '#D15B5B', beige: '#A6927A' };
const RADIO = 45;
export const datos = (o = {}) => Object.entries(o).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

const arco = (c, r, p, clase = '') => { const L = 2 * Math.PI * r; return `<circle class="anillo ${clase}${p > 0 ? '' : ' vacio'}" cx="${c}" cy="${c}" r="${r}" stroke-dasharray="${(p * L).toFixed(1)} ${L.toFixed(1)}"/>`; };
/* Tres aros concéntricos tipo reloj deportivo: [{ n, tono, pct }], de afuera hacia adentro. */
export const aros = (l) => `<svg class="aros" viewBox="0 0 140 140" role="img" aria-label="${l.map((x) => `${x.n} ${Math.round(x.pct * 100)}%`).join(', ')}">${l.map((x, i) => `<g class="${x.tono}"><circle class="pista" cx="70" cy="70" r="${61 - i * 17}"/>${arco(70, 61 - i * 17, Math.min(1, x.pct))}</g>`).join('')}</svg>`;
/* Dona de tramos: el largo es la parte del objetivo (kcal) y el relleno, lo consumido. */
export function dona(l, valor, etiqueta) {
  const total = l.reduce((n, x) => n + x.kcal, 0) || 1, r = 58, L = 2 * Math.PI * r, hueco = 9;
  let ini = 0;
  const tramos = l.map((x) => {
    const largo = x.kcal / total * L, util = Math.max(0, largo - hueco), p = x.meta ? Math.min(1, x.v / x.meta) : 0, g = (ini + hueco / 2) / L * 360;
    ini += largo;
    const c = (clase, n) => `<circle class="${clase}" cx="70" cy="70" r="${r}" transform="rotate(${g.toFixed(1)} 70 70)" stroke-dasharray="${n.toFixed(1)} ${L.toFixed(1)}"/>`;
    return `<g class="${x.tono}">${c('pista', util)}${c(`anillo${p > 0 ? '' : ' vacio'}`, util * p)}</g>`;
  }).join('');
  return `<div class="dona" role="img" aria-label="${l.map((x) => `${x.n}: ${fmt(x.v)} de ${fmt(x.meta)} gramos`).join(', ')}"><svg viewBox="0 0 140 140" aria-hidden="true">${tramos}</svg><span aria-hidden="true"><b class="num">${valor}</b>${etiqueta}</span></div>`;
}
/* Mini-esfera interactiva con ícono, nombre y valor. */
export const mini = ({ ico, etiqueta, pct, valor, tono, d }) => `<button type="button" class="mini ${tono}"${datos(d)} aria-label="${esc(`${etiqueta}: ${valor}`)}"><span class="bola"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="pista" cx="50" cy="50" r="45"/>${arco(50, 45, Math.min(1, pct))}</svg><i aria-hidden="true">${ico}</i></span><b>${etiqueta}</b><small class="num">${valor}</small></button>`;
/* Esfera con anillo de progreso. Es botón si recibe `d` (atributos data-*). */
export function esfera({ pct = 0, valor, etiqueta = '', sub = '', tono = 'verde', tam = 104, d = null, aria = '', id = '' }) {
  const p = Math.min(1, Math.max(0, pct || 0)), tag = d ? 'button type="button"' : 'div role="img"';
  return `<${tag} class="esfera ${tono}" style="--t:${tam}px"${id ? ` id="${id}"` : ''}${datos(d ?? {})} aria-label="${esc(aria || `${etiqueta}: ${valor} ${sub}`)}">
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="pista" cx="50" cy="50" r="${RADIO}"/>${arco(50, RADIO, p)}</svg>
    <span class="centro" aria-hidden="true"><b class="num">${valor}</b>${etiqueta ? `<span>${etiqueta}</span>` : ''}${sub ? `<small class="num">${sub}</small>` : ''}</span>
  </${d ? 'button' : 'div'}>`;
}
/* Esfera pequeña de estado. */
export const punto = ({ txt, bajo = '', tono = 'beige', sel = false, hoy = false, d = null, aria = '' }) =>
  `<button type="button" class="punto ${tono}${hoy ? ' es-hoy' : ''}" aria-pressed="${sel}" aria-label="${esc(aria || `${txt} ${bajo}`)}"${datos(d ?? {})}><i class="num">${txt}</i>${bajo ? `<span>${bajo}</span>` : ''}</button>`;

export const pildoras = (lista, actual, accion, clase = '') =>
  `<div class="pildoras ${clase}" role="group">${lista.map(([id, n]) => `<button type="button" data-accion="${accion}" data-id="${id}" aria-pressed="${id === actual}">${n}</button>`).join('')}</div>`;
export const chip = (txt, tono = 'beige') => `<span class="chip ${tono}">${txt}</span>`;
export const cajita = (titulo, cuerpo) => `<details class="cajita"><summary>${titulo}</summary><p>${cuerpo}</p></details>`;

export function barra(valor, meta, tono, etiqueta) {
  const p = meta > 0 ? Math.min(100, valor / meta * 100) : 0;
  return `<div class="barra ${tono}" role="img" aria-label="${esc(etiqueta)}: ${fmt(valor)} de ${fmt(meta)}"><i style="width:${p.toFixed(1)}%"></i></div>`;
}

/* Gráfico de líneas con lectura táctil. capas: [{ nombre, tono, pts: [{ f, v }], raya, puntos, fin }]. */
let ultimo = null;
export function grafico({ desde, hasta, capas, ejeX, aria, unidad = ' kg' }) {
  const W = 340, H = 200, L = 32, R = 40, T = 12, B = 24, dias = Math.max(1, difDias(desde, hasta));
  const llenas = capas.map((k) => ({ ...k, pts: k.pts.filter((p) => p.f >= desde && p.f <= hasta) })).filter((k) => k.pts.length);
  const vs = llenas.flatMap((k) => k.pts.map((p) => p.v)), min = Math.min(...vs), max = Math.max(...vs);
  const paso = [0.5, 1, 2, 5, 10, 20, 50].find((s) => (max - min) / s <= 5) ?? 100;
  const y0 = Math.floor((min - paso * 0.2) / paso) * paso, y1 = Math.ceil((max + paso * 0.2) / paso) * paso;
  const X = (f) => L + difDias(desde, f) / dias * (W - L - R), Y = (v) => T + (y1 - v) / (y1 - y0) * (H - T - B);
  ultimo = { X, L, R, W, desde, dias, capas: llenas, unidad };
  const rejilla = Array.from({ length: Math.round((y1 - y0) / paso) + 1 }, (_, i) => y0 + i * paso);
  // Etiquetas finales separadas para que no se encimen.
  const fin = llenas.filter((k) => k.fin).map((k) => ({ y: Y(k.pts.at(-1).v), v: k.pts.at(-1).v })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < fin.length; i++) if (fin[i].y - fin[i - 1].y < 13) fin[i].y = fin[i - 1].y + 13;
  return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}">
    ${rejilla.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="rejilla"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, paso < 1 ? 1 : 0)}</text>`).join('')}
    ${ejeX.map(([f, t]) => `<text x="${X(f)}" y="${H - 6}" text-anchor="middle">${t}</text>`).join('')}
    ${llenas.map((k) => `${k.sueltos ? '' : `<path d="${k.pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.f).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('')}" stroke="${COLOR[k.tono]}"${k.raya ? ' stroke-dasharray="4 5"' : ''}/>`}${k.puntos ? k.pts.map((p) => `<circle cx="${X(p.f).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="${k.sueltos ? 3.5 : 4.5}" fill="${COLOR[k.tono]}" stroke="#fff" stroke-width="2"/>`).join('') : ''}`).join('')}
    ${fin.map((e) => `<text class="fin" x="${W - R + 5}" y="${e.y + 4}">${fmt(e.v, 1)}</text>`).join('')}
    <line class="cursor" y1="${T}" y2="${H - B}" visibility="hidden"/></svg>
    <p class="lectura num">Desliza el dedo sobre el gráfico para ver cada día.</p>
    <div class="leyenda">${llenas.map((k) => `<span><i class="${k.raya ? 'raya' : k.sueltos ? 'suelto' : ''}" style="border-color:${COLOR[k.tono]}"></i>${k.nombre}</span>`).join('')}</div>`;
}
export function leerGrafico(ev) {
  const svg = ev.target.closest?.('.grafico');
  if (!svg || !ultimo) return;
  const { X, L, R, W, desde, dias, capas, unidad } = ultimo, b = svg.getBoundingClientRect();
  const x = (ev.clientX - b.left) / b.width * W, f = sumarDias(desde, Math.round(Math.min(1, Math.max(0, (x - L) / (W - L - R))) * dias));
  const cur = svg.querySelector('.cursor');
  cur.setAttribute('x1', X(f)); cur.setAttribute('x2', X(f)); cur.setAttribute('visibility', 'visible');
  const v = capas.map((k) => [k.nombre, k.pts.find((p) => p.f === f)]).filter(([, p]) => p).map(([n, p]) => `${n.toLowerCase()} ${fmt(p.v, unidad === ' kg' ? 1 : 0)}${unidad}`);
  svg.nextElementSibling.textContent = `${fechaCorta(f)}: ${v.join(' · ') || 'sin registro'}`;
}
