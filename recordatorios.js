/* MC103 · Recordatorios: arma un archivo de calendario (.ics) que el teléfono avisa aunque la app esté cerrada.
   Todo se genera en el dispositivo. Una página web sin servidor no puede avisar sola, por eso usa el calendario. */
import { DIAS, diaSemana, esc, fechaCorta, hoy, sumarDias } from './motor.js';

const URL_APP = 'https://gabo24rb.github.io/mc103/';
/* id → [título del evento, dónde se registra]. */
const BASE = { peso: ['Pesarme en ayunas', 'hoy/checklist'], creatina: ['Tomar creatina', 'hoy/checklist'], agua: ['Tomar agua', 'hoy/checklist'], entreno: ['Entrenar', 'rutina/hoy'], comidas: ['Anotar mis comidas', 'comida/registro'], dormir: ['Prepararme para dormir', 'hoy/checklist'], medidas: ['Tomar mis medidas', 'progreso/medidas'], foto: ['Foto de avance', 'progreso/fotos'], respaldo: ['Guardar respaldo de MC103', 'hoy/resumen'] };
export const tituloDe = (r) => r.n ?? BASE[r.id][0];
export const cadaTxt = (r) => (r.d < 0 ? 'Todos los días' : `${r.cada === 2 ? 'Un ' : 'Cada '}${DIAS[r.d].toLowerCase()}${r.cada === 2 ? ' por medio' : ''}`);

const compacta = (f) => f.replaceAll('-', '');
/* Primera vez que toca desde hoy; si la hora de hoy ya pasó, parte la próxima. */
export function primera(r, ahora = new Date()) {
  const hm = ahora.toTimeString().slice(0, 5);
  let f = hoy();
  while ((r.d >= 0 && diaSemana(f) !== r.d) || (f === hoy() && r.h <= hm)) f = sumarDias(f, 1);
  return f;
}
const regla = (r, hasta) => `FREQ=${r.d < 0 ? 'DAILY' : `WEEKLY${r.cada === 2 ? ';INTERVAL=2' : ''};BYDAY=${['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][r.d]}`}${hasta ? `;UNTIL=${compacta(hasta)}T235959` : ''}`;
const masMin = (h, n) => { const t = Math.min(1439, Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) + n); return `${String(Math.floor(t / 60)).padStart(2, '0')}${String(t % 60).padStart(2, '0')}00`; };
const tramo = (r, f) => [`${compacta(f)}T${r.h.replace(':', '')}00`, `${compacta(f)}T${masMin(r.h, 10)}`];
const limpio = (t) => t.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
/* Líneas de máximo 75 bytes, como pide el formato. */
function doblar(l) {
  const b = new TextEncoder(), out = [];
  let act = '';
  for (const c of l) { if (b.encode(act + c).length > (out.length ? 74 : 75)) { out.push(act); act = ''; } act += c; }
  return [...out, act].join('\r\n ');
}
/* Horas sin zona: el aviso suena a esa hora donde esté el teléfono. */
export function crearICS(lista, meta, ahora = new Date()) {
  const sello = ahora.toISOString().replace(/[-:]|\.\d+/g, ''), sec = Math.floor(ahora.getTime() / 1000) - 1735689600;
  const ev = lista.filter((r) => r.on).flatMap((r) => {
    const f = primera(r, ahora), [a, z] = tramo(r, f), hasta = meta >= f ? meta : null, t = limpio(tituloDe(r));
    return ['BEGIN:VEVENT', `UID:mc103-${r.id}@mc103.local`, `DTSTAMP:${sello}`, `SEQUENCE:${sec}`, `DTSTART:${a}`, `DTEND:${z}`, `RRULE:${regla(r, hasta)}`, `SUMMARY:${t}`, `DESCRIPTION:${limpio(`Anotar en MC103: ${URL_APP}#${BASE[r.id]?.[1] ?? 'hoy/checklist'}`)}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  });
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MC103//Recordatorios//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:MC103', ...ev, 'END:VCALENDAR'].map(doblar).join('\r\n')}\r\n`;
}
export function enlaceGoogle(r, meta) {
  const f = primera(r), [a, z] = tramo(r, f);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: tituloDe(r), dates: `${a}/${z}`, recur: `RRULE:${regla(r, meta >= f ? meta : null)}`, details: URL_APP })}`;
}

export function crearRecordatorios(app) {
  const { hoja, abrirHoja, guardar, mostrarError, opcion, toast } = app, est = () => app.estado, lista = () => est().config.recordatorios;
  const dias = (r) => [opcion('-1', 'Diario', String(r.d)), ...[1, 2, 3, 4, 5, 6, 0].map((d) => opcion(String(d), DIAS[d], String(r.d)))].join('');
  const fila = (r) => `<li class="recor${r.on ? '' : ' off'}"><label class="marcar"><input type="checkbox" data-recor="${esc(r.id)}" data-campo="on"${r.on ? ' checked' : ''}><span>${esc(tituloDe(r))}<small>${cadaTxt(r)}, ${r.h}</small></span></label>
    ${r.on ? `<div class="recor-datos"><input type="time" data-recor="${esc(r.id)}" data-campo="h" value="${r.h}" aria-label="Hora de ${esc(tituloDe(r))}"><select data-recor="${esc(r.id)}" data-campo="d" aria-label="Día de ${esc(tituloDe(r))}">${dias(r)}</select><a class="btn chico" href="${esc(enlaceGoogle(r, est().config.meta))}" target="_blank" rel="noopener" aria-label="Agregar ${esc(tituloDe(r))} a Google Calendar">Google</a>${r.n ? `<button type="button" class="btn chico" data-accion="recor-borrar" data-id="${esc(r.id)}">Borrar</button>` : ''}</div>` : ''}</li>`;
  function abrir() {
    const n = lista().filter((r) => r.on).length;
    abrirHoja('Recordatorios', `<p class="suave">Elige cuáles quieres y a qué hora. Se guardan en el calendario de tu teléfono, que avisa aunque la app esté cerrada.</p>
      <ul class="lista mt">${lista().map(fila).join('')}</ul>
      <button type="button" class="btn pri ancho mt" data-accion="recor-ics"${n ? '' : ' disabled'}>Agregar ${n === 1 ? '1 aviso' : `${n} avisos`} al calendario</button>
      <p class="suave mt">Se descarga un archivo: ábrelo y elige tu calendario. Se repiten hasta el ${fechaCorta(est().config.meta)}. Si tu calendario no abre el archivo, usa <b>Google</b> en cada aviso y toca Guardar.</p>
      <p class="nota beige mt">Si después cambias una hora, agrégalos de nuevo. Para apagar uno que ya está en tu calendario, bórralo también ahí.</p>
      <form data-form="recordatorio" class="mt" novalidate><h3>Crear otro aviso</h3><label class="campo">Nombre<input name="nombre" maxlength="60" autocomplete="off" placeholder="Ej. Preparar almuerzo"></label><div class="campos"><label class="campo">Hora<input type="time" name="h" value="12:00"></label><label class="campo">Día<select name="d">${dias({ d: -1 })}</select></label></div><p class="error" role="alert"></p><button class="btn ancho">Crear aviso</button></form>`);
  }
  const repintar = () => { const y = hoja.scrollTop; abrir(); hoja.scrollTop = y; };
  document.addEventListener('change', (ev) => {
    const { recor, campo } = ev.target.dataset ?? {}, r = recor && lista().find((x) => x.id === recor);
    if (!r) return;
    if (campo === 'on') r.on = ev.target.checked;
    else if (campo === 'd') { r.d = Number(ev.target.value); if (r.d < 0) r.cada = 1; }
    else if (/^\d\d:\d\d$/.test(ev.target.value)) r.h = ev.target.value;
    else ev.target.value = r.h;
    guardar('config'); repintar();
  });
  /* Aviso suave en Hoy cuando pasan 14 días sin exportar. */
  function avisoRespaldo() {
    const u = est().config.respaldo ?? Object.keys(est().logs).sort()[0];
    return u && sumarDias(u, 14) <= hoy() ? '<button type="button" class="aviso-foto" data-accion="exportar"><i aria-hidden="true">💾</i><span><b>Guarda un respaldo</b><small>Tus datos viven solo en este teléfono</small></span><b aria-hidden="true">›</b></button>' : '';
  }
  return {
    avisoRespaldo,
    ACCIONES: {
      recordatorios: abrir,
      'recor-ics'() {
        const url = URL.createObjectURL(new Blob([crearICS(lista(), est().config.meta)], { type: 'text/calendar;charset=utf-8' }));
        Object.assign(document.createElement('a'), { href: url, download: 'mc103-recordatorios.ics' }).click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        toast('Archivo listo. Ábrelo desde tus descargas.');
      },
      'recor-borrar'(d) { est().config.recordatorios = lista().filter((r) => r.id !== d.id); guardar('config'); repintar(); }
    },
    FORMS: {
      recordatorio(form) {
        const { nombre, h, d } = form.elements, n = nombre.value.trim();
        if (!n) return mostrarError(form, { campo: nombre, error: 'Escribe un nombre.' });
        if (!/^\d\d:\d\d$/.test(h.value)) return mostrarError(form, { campo: h, error: 'Elige una hora.' });
        lista().push({ id: `r${Date.now()}`, n, h: h.value, d: Number(d.value), cada: 1, on: true });
        if (guardar('config')) toast(`Aviso creado: ${n}`);
        abrir();
      }
    }
  };
}
