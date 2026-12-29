/* MC103 · Módulos extra: fotos privadas, plan rápido, ajuste suave, actividad, tendencia, medallas y compras.
   Recibe de app.js el estado y las herramientas de interfaz; devuelve vistas, acciones y formularios. */
import { BASICOS, COMPRA, EJEMPLOS, PRODUCTOS, RAPIDAS, SECCIONES, SECCION_DE } from './data-foods.js';
import { EJ, SESIONES } from './data-workouts.js';
import {
  DIAS, EXTRAS, TENDENCIA, ajusteSuave, diaSemana, difDias, esFecha, esc, extraDia, fechaCorta, fechaLarga, fmt, fotosDB, guardarEstado, hoy, itemsDia, leerNum,
  medallas, metasDia, proteinaMeta, proximaFoto, sesionDe, sumarDias, tendencia, totales
} from './motor.js';
import { barra, chip, datos, esfera, pildoras } from './esquemas.js';

export function crearExtras(app) {
  const { $, ui, hoja, abrirHoja, buscarId, catalogo, fDia, guardar, horaAhora, itemEjemplo, itemsDe, kg, logDe, mostrarError, normal, opcion, porcionBase, registrar, render, selectorComida, sinTilde, toast } = app;
  const est = () => app.estado;

  /* ───────────── 1. Fotos privadas ───────────── */
  const POSES = {
    frente: ['Frente', 'Mira a la cámara, pies al ancho de caderas y brazos sueltos.'],
    perfil: ['Perfil', 'Siempre el mismo lado, brazos relajados y sin apretar el abdomen.'],
    espalda: ['Espalda', 'De espaldas, mismos pies y hombros sueltos. Pide ayuda o usa temporizador.']
  };
  const CUERPO = '<path d="M20 31c5-4 15-4 20 0 4 4 5 14 6 25M20 31c-4 4-5 14-6 25M22 36c1 9 2 14 1 22l1 27M38 36c-1 9-2 14-1 22l-1 27M23 58h14M30 62v22"/>';
  const FIGURA = {
    frente: `<circle cx="30" cy="15" r="8.5"/><path d="M27 14v.1M33 14v.1M27.5 18.5q2.5 1.5 5 0"/>${CUERPO}`,
    perfil: '<path d="M36.5 12.500a8.5 8.5 0 10-.4 5.500l2.4-1.500zM33 14v.1M26 26c-5 5-6 12-4 20 1 5 0 8 0 13l3 26h6l3-26c2-5 2-9 1-14-1-8 0-14-3-18M29 32c-1 9 0 16 3 24"/>',
    espalda: `<circle cx="30" cy="15" r="8.5"/><path d="M23 13q7 5 14 0M30 33v17M25 37q2 4 0 7M35 37q-2 4 0 7"/>${CUERPO}`
  };
  const figura = (p) => `<svg viewBox="0 0 60 90" aria-hidden="true">${FIGURA[p]}</svg>`;
  let fotos = null, cargando = false, error = false, ocupada = false;
  Object.assign(ui, { pose: 'frente', fotoFecha: null, corte: 50, par: {}, seccion: 'otros' });

  /* La fecha de la última foto se guarda aparte para el recordatorio; las imágenes nunca salen de IndexedDB. */
  function anotarUltima() {
    const u = fotos.length ? fotos.at(-1).fecha : null;
    if (est().config.fotos.ultima !== u) { est().config.fotos.ultima = u; guardar('config'); }
  }
  async function cargarFotos() {
    if (cargando) return;
    cargando = true; error = false;
    try {
      const l = await fotosDB.listar();
      fotos?.forEach((x) => URL.revokeObjectURL(x.url));
      fotos = l.filter((x) => x.blob).map(({ id, fecha, angulo, blob }) => ({ id, fecha, angulo, url: URL.createObjectURL(blob) })).sort((a, b) => (a.fecha === b.fecha ? a.id - b.id : a.fecha < b.fecha ? -1 : 1));
      anotarUltima();
    } catch { error = true; fotos = []; }
    cargando = false;
    if (ui.tab === 'progreso' && ui.sub.progreso === 'fotos') render();
  }
  /* Reduce a 1000 px de ancho y JPEG 0,78. Al redibujar también se pierden los metadatos, como la ubicación. */
  async function comprimir(archivo) {
    const url = URL.createObjectURL(archivo), img = new Image();
    try {
      img.src = url; await img.decode();
      const k = Math.min(1, 1000 / img.naturalWidth), lienzo = document.createElement('canvas');
      lienzo.width = Math.round(img.naturalWidth * k); lienzo.height = Math.round(img.naturalHeight * k);
      lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
      return await new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('jpeg'))), 'image/jpeg', 0.78));
    } finally { URL.revokeObjectURL(url); }
  }
  let selector = null;
  function pedirFoto(camara) {
    if (ocupada) return;
    const fecha = ui.fotoFecha ?? hoy(), angulo = ui.pose;
    selector = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
    if (camara) selector.setAttribute('capture', 'environment');
    selector.onchange = async () => {
      const [archivo] = selector.files;
      if (!archivo) return;
      ocupada = true; toast('Guardando foto…');
      let blob = null;
      try { blob = await comprimir(archivo); } catch { toast('No se pudo leer esa imagen. Prueba con otra en JPG o PNG.'); }
      if (blob) {
        try { await fotosDB.guardar(blob, { fecha, angulo }); delete ui.par[angulo]; await cargarFotos(); toast(`Foto guardada en tu teléfono (${fmt(blob.size / 1024)} KB).`); }
        catch { toast('No se pudo guardar la foto: revisa el espacio o el modo incógnito.'); }
      }
      ocupada = false;
    };
    selector.click();
  }
  function parDe(l) {
    const p = ui.par[ui.pose] ?? {}, a = l.find((x) => x.id === p.a) ?? l[0];
    let b = l.find((x) => x.id === p.b) ?? l.at(-1);
    if (a.id === b.id) b = l.findLast((x) => x.id !== a.id);
    return [a, b];
  }
  function comparador(l) {
    if (l.length < 2) return `<section class="tarjeta"><h2>Antes vs. Hoy</h2><p class="nota beige mt">${l.length ? 'Ya tienes tu primera foto de esta pose. Con una segunda se activa el comparador.' : 'Guarda dos fotos de esta pose para compararlas aquí.'}</p></section>`;
    const [a, b] = parDe(l), dias = difDias(a.fecha, b.fecha), sel = (k, x, otro) => `<label class="campo">${k === 'a' ? 'Antes' : 'Hoy'}<select data-foto="${k}">${l.map((q) => `<option value="${q.id}"${q.id === x.id ? ' selected' : ''}${q.id === otro.id ? ' disabled' : ''}>${fechaCorta(q.fecha)} ${q.fecha.slice(0, 4)}</option>`).join('')}</select></label>`;
    return `<section class="tarjeta"><div class="fila"><h2>Antes vs. Hoy</h2><span class="suave num">${Math.abs(dias)} ${Math.abs(dias) === 1 ? 'día' : 'días'} entre fotos</span></div>
      <div class="comparar mt" style="--x:${ui.corte}%"><img src="${b.url}" alt="Hoy: ${POSES[ui.pose][0]}, ${fechaCorta(b.fecha)}"><img class="antes" src="${a.url}" alt="Antes: ${POSES[ui.pose][0]}, ${fechaCorta(a.fecha)}">
        <span class="rotulo">Antes</span><span class="rotulo der">Hoy</span><i class="mango" aria-hidden="true"><b>‹ ›</b></i>
        <input type="range" id="corte" min="0" max="100" value="${ui.corte}" aria-label="Deslizar entre antes y hoy"></div>
      <p class="suave c mt">Desliza sobre la foto para comparar.</p><div class="campos mt">${sel('a', a, b)}${sel('b', b, a)}</div></section>`;
  }
  const FREC = [['semana', 'Cada domingo'], ['quincena', 'Cada 2 semanas'], ['no', 'Nunca']];
  function vistaFotos() {
    if (!fotos) { cargarFotos(); return '<section class="tarjeta c"><p class="suave">Abriendo tus fotos…</p></section>'; }
    const l = fotos.filter((x) => x.angulo === ui.pose), prox = proximaFoto(est()), nombre = POSES[ui.pose][0];
    return `<p class="nota verde"><b>Solo tú las ves.</b> Se guardan en este teléfono y no se suben a ningún lado. Tampoco van en el respaldo de Ajustes.</p>
    ${error ? '<p class="nota amarillo">No se pudo abrir el álbum. Revisa si estás en modo incógnito.</p>' : ''}
    <section class="tarjeta"><h2>Elige la pose</h2><div class="poses mt" role="group" aria-label="Pose">${Object.entries(POSES).map(([id, [n]]) => { const q = fotos.filter((x) => x.angulo === id).length; return `<button type="button" data-accion="pose" data-id="${id}" aria-pressed="${id === ui.pose}">${figura(id)}<b>${n}</b><small class="num">${q} ${q === 1 ? 'foto' : 'fotos'}</small></button>`; }).join('')}</div>
      <p class="suave mt">${POSES[ui.pose][1]} Usa la misma luz, distancia y ropa.</p>
      <label class="campo mt">Fecha de la foto<input type="date" id="foto-fecha" max="${hoy()}" value="${ui.fotoFecha ?? hoy()}"></label>
      <div class="botones parejo mt"><button type="button" class="btn pri" data-accion="foto" data-que="camara">Tomar foto</button><button type="button" class="btn" data-accion="foto" data-que="galeria">Elegir de galería</button></div></section>
    ${comparador(l)}
    ${l.length ? `<section class="tarjeta"><h2>${nombre} <span class="suave num">${l.length}</span></h2><div class="album mt">${[...l].reverse().map((x) => `<div><button type="button" class="miniatura" data-accion="ver-foto" data-id="${x.id}" aria-label="Ver foto del ${fechaCorta(x.fecha)}"><img src="${x.url}" alt="" loading="lazy"></button><span class="num">${fechaCorta(x.fecha)}</span><button type="button" class="btn txt chico" data-accion="borrar-foto" data-id="${x.id}" aria-label="Borrar foto del ${fechaCorta(x.fecha)}">Borrar</button></div>`).join('')}</div></section>` : ''}
    <section class="tarjeta"><h2>Recordatorio</h2><p class="suave" style="margin-bottom:10px">${prox === null ? 'Apagado. Tú decides cuándo.' : prox <= hoy() ? 'Ya toca una foto nueva, cuando te acomode.' : `Próxima foto: domingo ${fechaCorta(prox)}.`} El aviso aparece en Hoy, solo los domingos.</p>${pildoras(FREC, est().config.fotos.cada, 'frec-foto', 'arena')}</section>`;
  }
  const avisoFoto = () => { const p = proximaFoto(est()); return p !== null && p <= hoy() && diaSemana(hoy()) === 0 ? '<button type="button" class="aviso-foto" data-accion="ir" data-tab="progreso" data-sub="fotos"><i aria-hidden="true">📷</i><span>Hoy es buen día para tu foto de avance</span><b aria-hidden="true">›</b></button>' : ''; };

  /* ───────────── 2. Accesos rápidos ───────────── */
  function accesos() {
    const x = extraDia(est(), hoy()), t = (accion, tono, ico, n, d) => `<button type="button" class="acceso ${tono}" data-accion="${accion}"><i aria-hidden="true">${ico}</i><span><b>${n}</b><small class="num">${d}</small></span></button>`;
    return `<section class="accesos" aria-label="Accesos rápidos">${t('plan-rapido', 'verde', '⚡', 'Hoy voy apretado', 'Plan rápido')}${t('me-pase', 'amarillo', '🌿', 'Me pasé hoy', '¿Qué hago?')}${t('recordatorios', 'beige', '🔔', 'Recordatorios', 'Avisos en tu calendario')}${t('extra', 'beige', '🎾', 'Actividad extra', x ? `+${fmt(x)} kcal sumadas a tu meta de hoy` : 'Suma pádel, caminata o un turno movido')}</section>`;
  }

  let express = 'pesas';
  const faltantes = () => { const f = hoy(), t = totales(itemsDia(est(), f)); return { kcal: Math.round(metasDia(est(), f).kcal - t.kcal), p: Math.max(0, Math.round(proteinaMeta(est()) - t.p)), comidas: Math.max(1, ['almuerzo', 'once'].filter((m) => !itemsDe(f, m).length).length) }; };
  /* Entre las que caben en lo que queda, prefiere las que más aportan a la proteína de la próxima comida sin gastar de más. */
  function salvadoras() {
    const q = faltantes(), propios = est().comidas.propias.filter((a) => a.partes && a.fuente !== 'mcd').map((a) => ({ ...porcionBase(normal(a)), partes: a.partes, mio: true }));
    const todas = [...[...RAPIDAS, ...EJEMPLOS.filter((x) => ['ej-atun', 'ej-bowl'].includes(x.id))].map((x) => ({ ...itemEjemplo(x), min: x.min ?? 8 })), ...propios];
    const kc = q.kcal / q.comidas, pr = q.p / q.comidas, nota = (i) => (pr > 0 ? Math.min(1, i.p / pr) : 0) - Math.max(0, i.kcal - kc) / Math.max(1, kc) * 0.8 - (pr > 0 ? 0 : i.kcal / 1000);
    const caben = todas.filter((i) => i.kcal <= q.kcal).sort((a, b) => nota(b) - nota(a));
    return { q, justas: caben.length > 0, l: caben.length ? caben.slice(0, 3) : [...todas].sort((a, b) => a.kcal - b.kcal).slice(0, 2) };
  }
  let ofrecidas = [];
  function abrirRapido() {
    const { q, justas, l } = salvadoras(), f = hoy(), sid = sesionDe(est(), f), s = sid && !SESIONES[sid].cardioSolo ? SESIONES[sid] : null, hecho = !!est().logs[f]?.mision?.hecho;
    ofrecidas = l;
    const ejs = s ? [0, 1, 2, 5].map((i) => s.casa[i]) : ['c_goblet', 'c_remo', 'c_flexion', 'c_swing'];
    const paso = (m, n, d) => `<li><b class="num">${m}'</b><span>${n}<small>${d}</small></span></li>`;
    abrirHoja('Plan rápido', `<h3>1. Comida salvadora</h3><p class="suave" style="margin-bottom:10px">${justas ? `Te quedan <b class="num">${fmt(q.kcal)} kcal</b> y <b class="num">${fmt(q.p)} g</b> de proteína. Todas se hacen en 10 minutos o menos.` : q.kcal > 0 ? `Te quedan solo ${fmt(q.kcal)} kcal. Estas son las más livianas, por si tienes hambre.` : 'Ya completaste tus calorías de hoy. Si tienes hambre, come algo liviano y proteico con calma.'}</p>
      ${selectorComida()}<div class="salvadoras mt">${l.map((x, i) => `<div class="salvadora${i ? '' : ' verde'}"><div><b>${esc(x.nombre)}</b><p class="suave">${x.partes.map(esc).join(', ')}</p><p class="num">${chip(`${fmt(x.kcal)} kcal`, 'amarillo')} ${chip(`${fmt(x.p)} g proteína`, 'verde')} ${chip(x.mio ? 'Tu plato' : `${x.min} min`)}</p></div><button type="button" class="btn pri" data-accion="sumar-salvadora" data-i="${i}" aria-label="Sumar ${esc(x.nombre)}">Sumar</button></div>`).join('')}</div>
      <div class="sep"><h3 style="margin-bottom:10px">2. Rutina express de 30 min</h3>${pildoras([['pesas', 'Pesas 16 kg'], ['trotadora', 'Trotadora']], express, 'express', 'arena')}
      <ol class="pasos-express mt">${express === 'pesas' ? `${paso(5, 'Calentar', 'Marcha en el lugar, círculos de cadera y hombros')}${paso(20, `Circuito${s ? ` de ${s.nombre.split(' +')[0]}` : ' de cuerpo completo'}`, '4 vueltas: 40 s de trabajo, 20 s de cambio y 1 min entre vueltas')}${paso(5, 'Estirar', 'Suave, 30 segundos por músculo')}`
        : `${paso(5, 'Caminar suave', '4,5 a 5 km/h, sin inclinación')}${paso(20, 'Intervalos', '2 min con inclinación 6–8% y 1 min rápido en plano. Baja la inclinación antes de acelerar')}${paso(5, 'Bajar el ritmo', 'Camina suave hasta respirar normal')}`}</ol>
      ${express === 'pesas' ? `<ul class="lista mt">${ejs.map((id) => `<li><span>${EJ[id].n}<small>${EJ[id].tips[0]}${EJ[id].lado ? ' Cambia de lado en cada vuelta.' : ''}</small></span>${chip(EJ[id].kg && EJ[id].kg >= 16 ? '16 kg' : EJ[id].kg ? 'Liviano' : 'Sin peso')}</li>`).join('')}</ul>` : ''}
      ${hecho ? '<p class="nota verde mt">✓ Tu entrenamiento de hoy ya está marcado.</p>' : '<button type="button" class="btn pri ancho mt" data-accion="express-hecho">Marcar express como hecha</button>'}</div>`);
  }

  function abrirMePase() {
    const a = ajusteSuave(est()), meta = metasDia(est()).kcal, hayComida = itemsDia(est(), hoy()).length > 0;
    if (!a.dias.length) {
      return abrirHoja('Todo bien por aquí', `<div class="calma c">${esfera({ pct: hayComida ? Math.min(1, (meta + a.exceso) / meta) : 0, valor: a.exceso > 0 ? `+${fmt(a.exceso)}` : fmt(-a.exceso), etiqueta: a.exceso > 0 ? 'kcal, casi nada' : 'kcal disponibles', tono: 'amarillo', tam: 136 })}</div>
        <p class="nota amarillo mt">${a.exceso > 0 ? 'Estás dentro del margen normal del día. No hace falta ajustar nada.' : `Según lo que anotaste, hoy ${hayComida ? 'no te pasaste' : 'todavía no hay comidas registradas'}. Si falta algo, súmalo y te muestro un ajuste suave.`}</p><button type="button" class="btn ancho mt" data-accion="ir-cerrar" data-tab="comida" data-sub="buscar">Anotar lo que falta</button>`);
    }
    const g = Math.round(a.exceso / 7700 * 1000 / 5) * 5, camina = a.dias.some((d) => d.camina), baja = a.dias.some((d) => d.baja);
    abrirHoja('Tranquilidad, un día no define tu plan', `<div class="calma">${esfera({ pct: 1, valor: `+${fmt(a.exceso)}`, etiqueta: 'kcal sobre tu meta', tono: 'amarillo', tam: 128 })}<p>En grasa serían unos <b class="num">${fmt(g)} g</b>. Si mañana la balanza sube más, será sobre todo agua y sal: se va sola en pocos días.</p></div>
      <h3 class="mt" style="margin-bottom:8px">Ajuste suave para ${a.dias.length} días</h3><ul class="lista ajuste">${a.dias.map((d) => `<li><span>${DIAS[diaSemana(d.f)]} ${fechaCorta(d.f)}<small>${[d.baja ? `${d.baja} kcal menos que tu meta` : 'Tu meta normal, sin recortes', d.camina && 'paseo de 20 min si te provoca'].filter(Boolean).join(' + ')}</small></span><b class="num">${fmt(d.kcal)} kcal</b></li>`).join('')}</ul>
      <p class="nota beige mt">${baja || camina ? `Así recuperas cerca de <b class="num">${fmt(a.total)} kcal</b>${a.total < a.exceso ? '. El resto se diluye en la semana, no necesitas compensarlo todo' : ''}.` : ''} ${baja ? '' : `Tus calorías ya están en tu piso de seguridad de ${fmt(est().config.piso)}, así que no se recortan más.`}</p>
      <p class="nota amarillo mt"><b>Lo que más ayuda ahora:</b> toma agua, duerme bien y haz tu próxima comida normal, con proteína y verduras. No te saltes comidas ni entrenes de más.</p><button type="button" class="btn pri ancho mt" data-accion="cerrar">Entendido</button>`);
  }

  /* ───────────── 3. Actividad extra ───────────── */
  const INTENSIDAD = [['1', 'Suave'], ['2', 'Media'], ['3', 'Alta']];
  let bono = null;
  const estimar = () => { const { tipo, min, int } = bono; bono.kcal = min > 0 ? app.kcalExtra(est(), fDia(), tipo, min, int) : 0; };
  function abrirExtra(tipo = 'padel') { bono = { tipo, min: EXTRAS[tipo].min[1], int: 2, kcal: 0 }; estimar(); pintarExtra(); }
  function pintarExtra() {
    const f = fDia(), l = est().logs[f]?.extra ?? [], x = EXTRAS[bono.tipo], y = hoja.open ? hoja.scrollTop : 0;
    abrirHoja(`Actividad extra${f === hoy() ? '' : ' de ayer'}`, `<div class="pildoras tipos" role="group" aria-label="Actividad">${Object.entries(EXTRAS).map(([id, e]) => `<button type="button" data-accion="extra-tipo" data-id="${id}" aria-pressed="${id === bono.tipo}"><i aria-hidden="true">${e.ico}</i>${e.corto}</button>`).join('')}</div>
      <form data-form="extra" class="mt" novalidate><div><p class="suave" style="margin-bottom:6px">Duración</p><div class="botones">${x.min.map((m) => `<button type="button" class="btn chico" data-accion="extra-min" data-n="${m}" aria-pressed="${m === bono.min}">${m >= 120 ? `${kg(m / 60)} h` : `${m} min`}</button>`).join('')}</div></div>
      <div><p class="suave" style="margin-bottom:6px">Intensidad</p>${pildoras(INTENSIDAD, String(bono.int), 'extra-int', 'arena')}</div>
      <div class="campos"><label class="campo">Minutos<input id="extra-min" name="min" inputmode="numeric" autocomplete="off" value="${bono.min || ''}"></label><label class="campo">kcal estimadas<input id="extra-kcal" name="kcal" inputmode="numeric" autocomplete="off" value="${bono.kcal}"></label></div>
      <p class="suave">Puedes corregir las kcal con lo que marque tu reloj. Se suman a tu meta del día, pero si no tienes hambre no hace falta comerlas.</p>
      <p class="error" role="alert"></p><button class="btn pri ancho">Sumar al día</button></form>
      ${l.length ? `<div class="sep"><div class="fila"><h3>Sumado ${f === hoy() ? 'hoy' : 'ayer'}</h3><b class="num">+${fmt(extraDia(est(), f))} kcal</b></div><ul class="lista">${l.map((q, i) => `<li><span>${EXTRAS[q.tipo].ico} ${EXTRAS[q.tipo].n}<small class="num">${fmt(q.min)} min · intensidad ${INTENSIDAD[q.int - 1][1].toLowerCase()} · ${fmt(q.kcal)} kcal</small></span><button type="button" class="btn txt" data-accion="quitar-extra" data-i="${i}" aria-label="Quitar ${EXTRAS[q.tipo].n}">✕</button></li>`).join('')}</ul></div>` : ''}`);
    hoja.scrollTop = y;
  }

  /* ───────────── 4. Tendencia y medallas ───────────── */
  function tarjetaRitmo() {
    const { metaKg } = est().perfil, meta = est().config.meta;
    if (!metaKg) return '';
    const t = tendencia(est()), caja = (e, h, p) => `<section class="tarjeta portada ritmo">${esfera({ tam: 128, ...e })}<div><p class="suave">Tu ritmo real</p><h2>${h}</h2>${p}</div></section>`;
    if (!t.lista) return caja({ pct: Math.min(t.n / TENDENCIA.pesajes, 1) * 0.5 + Math.min(t.dias / TENDENCIA.dias, 1) * 0.5, valor: `${t.n}/${TENDENCIA.pesajes}`, etiqueta: 'pesajes', tono: 'beige' }, 'Registra más días para proyectar', `<p class="suave" style="margin-top:4px">${t.n >= TENDENCIA.pesajes ? `Tus pesajes cubren ${t.dias} ${t.dias === 1 ? 'día' : 'días'}. Deben cubrir al menos ${TENDENCIA.dias}.` : `Necesito ${TENDENCIA.pesajes} pesajes repartidos en ${TENDENCIA.dias} días o más.`}</p>`);
    const ritmo = Math.abs(t.kgSem) < 0.05 ? 'Casi sin cambios' : `${t.kgSem < 0 ? '−' : '+'}${fmt(Math.abs(t.kgSem), 1)} kg por semana`, base = `<p class="suave num" style="margin-top:4px">${ritmo}, con ${t.n} pesajes de los últimos ${t.ventana} días.</p>`;
    if (t.estado === 'lograda') return caja({ pct: 1, valor: '✓', etiqueta: 'en tu meta', tono: 'verde' }, '¡Ya estás en tu peso meta!', base);
    if (t.estado === 'estable') return caja({ pct: 0.5, valor: fmt(t.peso, 1), etiqueta: 'kg promedio', tono: 'amarillo' }, 'Por ahora tu peso va estable', `${base}<p class="suave" style="margin-top:4px">Cuando la tendencia baje verás aquí tu fecha.</p>`);
    const total = Math.max(1, difDias(est().config.inicio, t.fecha)), d = Math.abs(t.dif);
    return caja({ pct: Math.min(1, Math.max(0.04, difDias(est().config.inicio, hoy()) / total)), valor: fechaCorta(t.fecha), etiqueta: t.fecha.slice(0, 4), tono: t.dif <= 0 ? 'verde' : 'amarillo', aria: `Fecha estimada: ${fechaLarga(t.fecha)}` }, `A este ritmo llegas a tu meta el ${fechaLarga(t.fecha)}`,
      `<p style="margin:6px 0">${chip(t.dif === 0 ? 'Justo para la boda' : `${fmt(d)} ${d === 1 ? 'día' : 'días'} ${t.dif < 0 ? 'antes' : 'después'} del ${fechaCorta(meta)}`, t.dif <= 0 ? 'verde' : 'amarillo')}</p>${base}${t.enMeta !== null && t.dif > 0 ? `<p class="suave num" style="margin-top:4px">El ${fechaLarga(meta)} estarías cerca de ${fmt(t.enMeta, 1)} kg.</p>` : ''}${-t.kgSem > t.peso * 0.01 ? '<p class="suave" style="margin-top:4px">Al comienzo se pierde agua, así que es normal que el ritmo se modere.</p>' : ''}`);
  }
  const TONOS = ['verde', 'amarillo', 'rojo', 'amarillo', 'verde', 'beige'];
  function vistaLogros() {
    const l = medallas(est()), n = l.filter((m) => m.ok).length, fe = est().config.logros;
    return `<section class="tarjeta portada">${esfera({ pct: n / l.length, valor: `${n}/${l.length}`, etiqueta: 'medallas', tono: n ? 'verde' : 'amarillo', tam: 112 })}<div><h2>${n === l.length ? '¡Las tienes todas!' : n ? 'Vas sumando medallas' : 'Tu primera medalla te espera'}</h2><p class="suave">Se encienden solas con lo que registras cada día.</p></div></section>
    <div class="medallas">${l.map((m, i) => `<section class="tarjeta medalla ${m.ok ? `${TONOS[i]} lista` : 'beige'}"><div class="disco">${esfera({ pct: m.v / m.meta, valor: m.ico, tono: m.ok ? TONOS[i] : 'beige', tam: 104, aria: `${m.n}: ${m.ok ? 'conseguida' : `${kg(m.v)} de ${kg(m.meta)} ${m.u}`}` })}</div><h3>${m.n}</h3><p class="suave">${m.d}</p>${m.ok ? chip(fe[m.id] ? `✓ ${fechaCorta(fe[m.id])}` : '✓ Conseguida', 'verde') : m.v >= m.meta ? chip(m.id === 'mes' ? 'Lista al cerrar el mes' : 'Lista al cerrar la semana', 'amarillo') : chip(`${kg(m.v)} de ${kg(m.meta)} ${m.u}`)}</section>`).join('')}</div>`;
  }
  /* Tras cada guardado revisa si se encendió una medalla y avisa cuando no hay otro mensaje en pantalla. */
  let reloj, porAvisar = [];
  function avisar() {
    if (!porAvisar.length) return;
    if (hoja.open || $('#toast').textContent) { reloj = setTimeout(avisar, 1000); return; }
    toast(porAvisar.length === 1 ? `¡Medalla nueva: ${porAvisar[0]}!` : `¡${porAvisar.length} medallas nuevas!`, 'Ver', () => app.ir('progreso', 'logros'));
    porAvisar = [];
  }
  function revisarLogros() {
    const fe = est().config.logros, l = medallas(est()), nuevas = l.filter((m) => m.ok && !fe[m.id]), perdidas = l.filter((m) => !m.ok && fe[m.id]);
    if (nuevas.length || perdidas.length) {
      nuevas.forEach((m) => { fe[m.id] = hoy(); }); perdidas.forEach((m) => { delete fe[m.id]; });
      guardarEstado(est(), ['config']);
      porAvisar.push(...nuevas.map((m) => m.n));
      if (ui.tab === 'progreso' && ui.sub.progreso === 'logros') render();
    }
    avisar();
  }
  const vigilar = (ms = 800) => { clearTimeout(reloj); reloj = setTimeout(revisarLogros, ms); };

  /* ───────────── 5. Lista de compras ───────────── */
  const compras = () => est().comidas.compras;
  const deProducto = (k) => ({ nombre: PRODUCTOS[k][0], sec: PRODUCTOS[k][1] });
  function deAlimento(id, reg) {
    if (COMPRA[id]) return COMPRA[id].map(deProducto);
    const receta = [...EJEMPLOS, ...RAPIDAS].find((x) => x.id === id);
    if (receta) return receta.items.flatMap(([i]) => deAlimento(i));
    const a = buscarId(id) ?? reg;
    if (!a || a.fuente === 'mcd') return [];
    if (a.partes?.length) {
      const cat = catalogo().filter((x) => !x.partes).sort((x, y) => y.nombre.length - x.nombre.length);
      return a.partes.flatMap((t) => { const x = cat.find((q) => t.startsWith(q.nombre)); return x ? deAlimento(x.id) : [{ nombre: t.slice(0, 80), sec: 'otros' }]; });
    }
    return [{ nombre: a.nombre.slice(0, 80), sec: SECCION_DE[a.cat] ?? 'otros' }];
  }
  /* Favoritos más lo registrado 2 veces o más en 28 días (o todo, si recién empiezas). */
  function deMisComidas() {
    const n = new Map(), desde = sumarDias(hoy(), -28);
    for (const f of Object.keys(est().comidas.dias)) if (f > desde && f <= hoy()) for (const i of itemsDia(est(), f)) if (i.fuente !== 'mcd') n.set(i.id, { v: (n.get(i.id)?.v ?? 0) + 1, i });
    const usados = [...n].sort((a, b) => b[1].v - a[1].v), frec = usados.some(([, x]) => x.v > 1) ? usados.filter(([, x]) => x.v > 1) : usados;
    return [...est().comidas.favoritos.map((id) => [id]), ...frec.slice(0, 15).map(([id, x]) => [id, x.i])].flatMap(([id, reg]) => deAlimento(id, reg));
  }
  let serie = 0;
  function sumarCompras(nuevos, vacio) {
    if (!nuevos.length) return toast(vacio);
    const antes = structuredClone(compras()), l = compras();
    let n = 0;
    for (const x of nuevos) {
      const ya = l.find((q) => sinTilde(q.nombre) === sinTilde(x.nombre));
      if (ya) { if (ya.ok) { ya.ok = false; n++; } } else { l.push({ id: `c${Date.now()}-${serie++}`, nombre: x.nombre, cant: x.cant ?? '', sec: x.sec, ok: false }); n++; }
    }
    if (!n) return toast('Ya tenías todo eso en la lista.');
    if (guardar('comidas')) { render(); toast(`${n} ${n === 1 ? 'producto agregado' : 'productos agregados'}`, 'Deshacer', () => { est().comidas.compras = antes; guardar('comidas'); render(); }); }
  }
  function cambiarCompras(l, msg) {
    const antes = compras();
    est().comidas.compras = l;
    if (guardar('comidas')) { render(); toast(msg, 'Deshacer', () => { est().comidas.compras = antes; guardar('comidas'); render(); }); }
  }
  const opcionesSec = (act) => SECCIONES.map(([id, n]) => opcion(id, n, act)).join('');
  function vistaCompras() {
    const l = compras(), ok = l.filter((x) => x.ok).length;
    return `<section class="tarjeta"><div class="fila"><h2>Lista de compras</h2>${l.length ? chip(`${ok} de ${l.length}`, ok === l.length ? 'verde' : ok ? 'amarillo' : 'beige') : ''}</div>
      ${l.length ? `<div class="mt">${barra(ok, l.length, 'verde', 'Comprado')}</div>` : '<p class="suave" style="margin-top:4px">Parte con los básicos, trae lo que más comes o agrega lo tuyo.</p>'}
      <div class="apilados mt"><button type="button" class="btn pri" data-accion="compras-basicos">Cargar básicos de la semana</button><button type="button" class="btn" data-accion="compras-mias">Traer de mis comidas frecuentes</button></div></section>
    <section class="tarjeta"><form data-form="compra" novalidate><label class="campo">Agregar producto<input id="compra-nueva" name="nombre" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="Ej: detergente"></label><div class="linea"><select name="sec" id="compra-sec" aria-label="Sección">${opcionesSec(ui.seccion)}</select><button class="btn pri">Agregar</button></div><p class="error" role="alert"></p></form></section>
    ${SECCIONES.map(([id, n, ico]) => { const q = l.filter((x) => x.sec === id); return q.length ? `<section class="tarjeta"><h2 class="titulo-ico"><i>${ico}</i>${n}</h2><ul class="compras">${q.map((x) => `<li class="${x.ok ? 'verde' : 'beige'}"><button type="button" class="tilde" data-accion="compra-ok" data-id="${esc(x.id)}" aria-pressed="${x.ok}" aria-label="${esc(x.nombre)}"><i>${x.ok ? '✓' : ''}</i></button><button type="button" class="alimento" data-accion="compra-editar" data-id="${esc(x.id)}" aria-label="Editar ${esc(x.nombre)}">${esc(x.nombre)}${x.cant ? `<small>${esc(x.cant)}</small>` : ''}</button><button type="button" class="btn txt" data-accion="compra-quitar" data-id="${esc(x.id)}" aria-label="Quitar ${esc(x.nombre)}">✕</button></li>`).join('')}</ul></section>` : ''; }).join('')}
    ${l.length ? `<div class="botones parejo">${ok ? '<button type="button" class="btn" data-accion="compras-limpiar">Quitar tachados</button>' : ''}<button type="button" class="btn" data-accion="compras-vaciar">Vaciar lista</button></div>` : ''}`;
  }

  /* ───────────── 6. Conexión con la app ───────────── */
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'corte') { ui.corte = Number(t.value); t.parentElement.style.setProperty('--x', `${ui.corte}%`); }
    if (t.id === 'extra-min') { const v = leerNum(t.value, 0); bono.min = v > 0 && v <= 1440 ? v : 0; estimar(); $('#extra-kcal').value = bono.kcal; document.querySelectorAll('[data-accion=extra-min]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.n) === bono.min))); }
    if (t.id === 'extra-kcal') bono.kcal = leerNum(t.value, 0);
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.id === 'foto-fecha') { ui.fotoFecha = esFecha(t.value) && t.value <= hoy() ? t.value : hoy(); t.value = ui.fotoFecha; }
    if (t.id === 'compra-sec') ui.seccion = t.value;
    if (t.dataset?.foto) {
      const [a, b] = parDe(fotos.filter((x) => x.angulo === ui.pose));
      ui.par[ui.pose] = { a: a.id, b: b.id, [t.dataset.foto]: Number(t.value) };
      render();
    }
  });
  const quitarExtra = (l, i) => { const [x] = l.extra.splice(i, 1); if (x.tipo === 'padel' && !l.extra.some((q) => q.tipo === 'padel') && l.habitos) delete l.habitos.padel; if (!l.extra.length) delete l.extra; };

  return {
    accesos, avisoFoto, salvadoras, tarjetaRitmo, vigilar,
    VISTAS: { 'progreso/fotos': vistaFotos, 'progreso/logros': vistaLogros, 'comida/compras': vistaCompras },
    ACCIONES: {
      pose(d) { ui.pose = d.id; render(); }, foto: (d) => pedirFoto(d.que === 'camara'),
      'frec-foto'(d) { est().config.fotos.cada = d.id; guardar('config'); render(); },
      'ver-foto'(d) { const x = fotos.find((q) => q.id === Number(d.id)); abrirHoja(`${POSES[x.angulo]?.[0] ?? 'Foto'}, ${fechaCorta(x.fecha)}`, `<img class="foto-grande" src="${x.url}" alt="Foto del ${fechaCorta(x.fecha)}"><button type="button" class="btn rojo ancho mt" data-accion="borrar-foto" data-id="${x.id}">Borrar foto</button>`); },
      async 'borrar-foto'(d) {
        if (!confirm('¿Borrar esta foto de tu teléfono? No se puede deshacer.')) return;
        if (hoja.open) hoja.close();
        try { await fotosDB.borrar(Number(d.id)); await cargarFotos(); toast('Foto borrada.'); } catch { toast('No se pudo borrar la foto.'); }
      },
      'plan-rapido'() { express = 'pesas'; abrirRapido(); }, 'me-pase': abrirMePase,
      express(d) { express = d.id; const y = hoja.scrollTop; abrirRapido(); hoja.scrollTop = y; },
      'sumar-salvadora'(d) { const { min, mio, ...x } = ofrecidas[d.i]; registrar(x); },
      'express-hecho'() {
        const l = logDe(hoy()), antes = l.mision;
        l.mision = { modo: express === 'pesas' ? 'casa' : 'cardio', hecho: true, hora: horaAhora() };
        hoja.close();
        if (guardar('logs')) { render(); toast('¡Express lista! Quedó como tu entreno de hoy.', 'Deshacer', () => { if (antes) l.mision = antes; else delete l.mision; guardar('logs'); render(); }); }
      },
      'ir-cerrar'(d) { hoja.close(); app.ir(d.tab, d.sub); },
      extra: (d) => abrirExtra(d.id), 'extra-tipo': (d) => abrirExtra(d.id),
      'extra-min'(d) { bono.min = Number(d.n); estimar(); pintarExtra(); }, 'extra-int'(d) { bono.int = Number(d.id); estimar(); pintarExtra(); },
      'quitar-extra'(d) { quitarExtra(logDe(fDia()), Number(d.i)); guardar('logs'); render(); pintarExtra(); },
      'compras-basicos': () => sumarCompras(BASICOS.map(([k, cant]) => ({ ...deProducto(k), cant }))),
      'compras-mias': () => sumarCompras(deMisComidas(), 'Aún no hay comidas registradas ni favoritos.'),
      'compra-ok'(d) { const x = compras().find((q) => q.id === d.id); x.ok = !x.ok; guardar('comidas'); render(); },
      'compra-quitar'(d) { const x = compras().find((q) => q.id === d.id); cambiarCompras(compras().filter((q) => q !== x), `Quitado: ${x.nombre}`); },
      'compra-editar'(d) { const x = compras().find((q) => q.id === d.id); abrirHoja('Editar producto', `<form data-form="compra-editar" data-id="${esc(x.id)}" novalidate><label class="campo">Nombre<input name="nombre" maxlength="80" autocomplete="off" value="${esc(x.nombre)}"></label><label class="campo">Cantidad (opcional)<input name="cant" maxlength="40" autocomplete="off" placeholder="Ej: 2 kg" value="${esc(x.cant)}"></label><label class="campo">Sección<select name="sec">${opcionesSec(x.sec)}</select></label><p class="error" role="alert"></p><button class="btn pri ancho">Guardar</button></form>`); },
      'compras-limpiar': () => cambiarCompras(compras().filter((x) => !x.ok), 'Tachados quitados'), 'compras-vaciar': () => cambiarCompras([], 'Lista vaciada')
    },
    FORMS: {
      extra(form) {
        const { min, kcal } = form.elements, m = leerNum(min.value, 0), k = leerNum(kcal.value, 0), f = fDia();
        if (!(m > 0 && m <= 1440)) return mostrarError(form, { campo: min, error: 'Ingresa los minutos, entre 1 y 1.440.' });
        if (!(k >= 0 && k <= 5000)) return mostrarError(form, { campo: kcal, error: 'Ingresa las kcal, entre 0 y 5.000.' });
        const l = logDe(f), { tipo, int } = bono;
        (l.extra ??= []).push({ tipo, min: m, int, kcal: k });
        if (tipo === 'padel') (l.habitos ??= {}).padel = true;
        const x = l.extra.at(-1);
        hoja.close();
        if (guardar('logs')) { render(); toast(`${EXTRAS[tipo].n}: +${fmt(k)} kcal a tu meta${f === hoy() ? ' de hoy' : ' de ayer'}`, 'Deshacer', () => { const i = l.extra?.indexOf(x) ?? -1; if (i >= 0) quitarExtra(l, i); guardar('logs'); render(); }); }
      },
      compra(form) {
        const { nombre, sec } = form.elements, n = nombre.value.trim();
        if (!n) return mostrarError(form, { campo: nombre, error: 'Escribe el producto.' });
        nombre.value = ''; sumarCompras([{ nombre: n, sec: sec.value }]);
      },
      'compra-editar'(form) {
        const { nombre, cant, sec } = form.elements, x = compras().find((q) => q.id === form.dataset.id);
        if (!nombre.value.trim()) return mostrarError(form, { campo: nombre, error: 'Escribe el producto.' });
        Object.assign(x, { nombre: nombre.value.trim(), cant: cant.value.trim(), sec: sec.value });
        hoja.close(); guardar('comidas'); render();
      }
    }
  };
}
