/* MC103 · Asistente: responde con reglas y con lo que hay registrado en el teléfono.
   No usa internet ni inteligencia artificial externa; la conversación no se guarda. */
import { ALIMENTOS } from './data-foods.js';
import { EJ, SESIONES } from './data-workouts.js';
import {
  calcularDiscos, focoSemana, resumenSemana, GASTO, gastoReal, tendenciaEn, record, records, serieTxt, DIAS, SECTORES, ajusteSuave, checklist, diaSemana, difDias, ejerciciosDe, opcionesDe, sesionElegida, esc, faseDe, fechaLarga, fmt, hoy, itemsDia, lunesDe, medidasActuales, metasDia, modoDe, movimiento,
  pesajes, pesoMeta, pesoPromedio, proteinaMeta, racha, sector, sesionDe, sugerencia, sumarDias, tendencia, totales, volumen
} from './motor.js';

export function crearAsistente(app) {
  const { $, ui, hoja, abrirHoja, buscarId, catalogo, demo, esquemaHoy, itemsDe, kg, porcionBase, repsTxt, salvadoras, sinTilde } = app;
  const est = () => app.estado, charla = [];
  const b = (txt, que, d = {}) => [txt, que, d], num = (v, u = '') => `<b class="num">${v}${u}</b>`;
  const lista = (l) => `<ul class="como">${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  const SALUD = 'Soy una ayuda con reglas simples y no reemplazo a un médico, nutricionista o kinesiólogo.';

  /* ── Lo que falta hoy, en orden de importancia para la hora ── */
  function pendientes() {
    const e = est(), f = hoy(), k = e.config, h = new Date().getHours(), c = checklist(e, f), ok = (id) => c.lista.find((x) => x.id === id)?.ok ?? true;
    const t = totales(itemsDia(e, f)), falta = Math.round(proteinaMeta(e) - t.p), ml = (e.logs[f]?.agua ?? 0) * k.vasoMl, sid = sesionDe(e, f), l = [];
    const ritmo = k.aguaMl * Math.min(1, Math.max(0, (h - 7) / 14));
    if (!ok('peso') && h < 12) l.push(['Pésate en ayunas y anótalo.', b('Anotar peso', 'a-campo', { id: 'peso-hoy' })]);
    if (!ok('creatina')) l.push(['Toma tu creatina, 3 a 5 g con agua.', b('Creatina lista', 'asis-habito', { id: 'creatina' })]);
    if (ml < ritmo - 400) l.push([`Vas algo atrás con el agua: ${fmt(ml / 1000, 1)} de ${fmt(k.aguaMl / 1000, 1)} L.`, b(`+${fmt(k.vasoMl)} ml`, 'asis-agua')]);
    if (!ok('almuerzo') && h >= 13) l.push(['No has registrado el almuerzo.', b('Registrar almuerzo', 'agregar-a', { id: 'almuerzo' })]);
    if (sid && !ok('entreno') && h < 22) l.push([`Te toca <b>${SESIONES[sid].nombre}</b>${movimiento(e, f).hechas ? ` y ya llevas ${movimiento(e, f).txt}` : ''}.`, b('Ver rutina', 'ir', { tab: 'rutina', sub: 'hoy' })]);
    if (!ok('once') && h >= 19) l.push(['Falta registrar la once.', b('Registrar once', 'agregar-a', { id: 'once' })]);
    if (falta > 20 && h >= 15) l.push([`Te faltan <b class="num">${fmt(falta)} g</b> de proteína.`, b('Ideas para comer', 'preguntar', { q: '¿Qué puedo comer ahora?' })]);
    if (h >= 21) l.push(['Prepárate para dormir 7 a 8 horas.', b('Ver checklist', 'ir', { tab: 'hoy', sub: 'checklist' })]);
    return l;
  }
  const siguiente = () => pendientes()[0] ?? ['Vas al día. Pregúntame lo que quieras.', b('Preguntar', 'asistente')];

  /* ── Búsquedas por nombre ── */
  const VACIAS = new Set('como cual cuales cuanto cuanta cuantos cuantas hago hacer hace para por con los las del una uno unos que puedo comer tiene tienen kcal caloria calorias proteina proteinas ejercicio ejercicios peso maquina ocupada cambio cambiar tecnica serie series repeticion repeticiones hoy manana dia mi el la en de se me toca reemplazo reemplazar gramos cerveza'.split(' '));
  const claves = (q) => sinTilde(q).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !VACIAS.has(w));
  const raiz = (w) => w.replace(/(es|s)$/, '');
  function mejor(q, l, nombre, extra = () => 0) {
    const c = claves(q).map(raiz);
    if (!c.length) return null;
    let top = null, max = 0;
    for (const x of l) {
      const n = sinTilde(nombre(x)).split(/[^a-z0-9]+/).filter((w) => w.length > 2).map(raiz), hits = c.filter((w) => n.some((m) => m === w || (w.length > 4 && m.startsWith(w)))).length;
      const s = hits ? hits / c.length + hits / Math.max(1, n.length) * 0.5 + extra(x) : 0;
      if (s > max) { max = s; top = x; }
    }
    return max >= 0.6 ? top : null;
  }
  const deHoy = () => sesionElegida(est(), hoy()).map((x) => x.id);
  /* Las otras opciones del trío si el ejercicio está en la rutina de hoy; si no, sus alternativas. */
  const otras = (id) => { const x = sesionElegida(est(), hoy()).find((q) => q.id === id); return x ? opcionesDe(plan(hoy()))[x.orig].filter((o) => o !== id) : EJ[id].alt; };
  const plan = (f) => { const e = est(), sid = sesionDe(e, f); return sid ? ejerciciosDe(sid, faseDe(e, f).n, modoDe(e, f) === 'casa') : []; };
  const ejercicio = (q) => { const h = deHoy(), casa = modoDe(est(), hoy()) === 'casa'; return mejor(q, Object.keys(EJ), (id) => EJ[id].n, (id) => (h.includes(id) ? 0.12 : 0) + (!!EJ[id].casa === casa ? 0.05 : 0)); };

  /* ── Respuestas ── */
  function rEjercicio(id) {
    const x = EJ[id], s = esquemaHoy(id), g = sugerencia(est(), id, hoy());
    return { t: `<b>${x.n}</b><br>${x.m}${demo(id)}${num(`${s.series} × ${repsTxt(x, s.reps)}`)}${g.kg ? `, partiendo con ${num(kg(g.kg), ' kg')}` : ''} y ${s.desc} s de descanso.${lista([...x.tips, `Evita: ${x.err.charAt(0).toLowerCase()}${x.err.slice(1)}`])}${g.txt ?? ''}`, b: [b('Ver ficha', 'ficha', { id })] };
  }
  function rRutina(f) {
    const e = est(), sid = sesionDe(e, f), cuando = f === hoy() ? 'Hoy' : `El ${DIAS[diaSemana(f)].toLowerCase()}`;
    if (!sid) return { t: `${cuando} tienes descanso total. Camina un poco y duerme bien.`, b: [b('Ver semana', 'ir', { tab: 'rutina', sub: 'semana' })] };
    const s = SESIONES[sid], l = sesionElegida(e, f);
    return { t: `${cuando} toca <b>${s.nombre}</b>: ${s.foco.charAt(0).toLowerCase()}${s.foco.slice(1)}.${lista(l.length ? l.map((x) => `${EJ[x.id].n}, <span class="num">${x.series} × ${repsTxt(EJ[x.id], x.reps)}</span>`) : s.pasos.map((p) => `${p.n}, ${p.min} min`))}`, b: [b('Abrir rutina', 'ir', { tab: 'rutina', sub: f === hoy() ? 'hoy' : 'semana' })] };
  }
  function rComer() {
    const { q, justas, l } = salvadoras();
    if (q.kcal <= 0) return { t: 'Ya llegaste a tu meta de calorías de hoy. Si tienes hambre real, elige algo liviano con proteína o verduras y sigue normal mañana. No hace falta compensar.', b: [b('Ver ajuste suave', 'me-pase')] };
    return { t: `Te quedan ${num(fmt(q.kcal), ' kcal')} y ${num(fmt(q.p), ' g')} de proteína. ${justas ? 'Estas opciones calzan:' : 'Queda poco margen. Lo más liviano:'}${lista(l.map((i) => `${esc(i.nombre)}: <span class="num">${fmt(i.kcal)} kcal, ${fmt(i.p)} g</span>`))}`, b: [b('Sumar una', 'plan-rapido'), b('Buscar otra', 'ir', { tab: 'comida', sub: 'buscar' })] };
  }
  function rAlimento(a) {
    const p = porcionBase(a), e = est(), queda = Math.round(metasDia(e, hoy()).kcal - totales(itemsDia(e, hoy())).kcal);
    return { t: `<b>${esc(a.nombre)}</b>, ${esc(p.cant)}: ${num(fmt(p.kcal), ' kcal')} y ${num(fmt(p.p, 1), ' g')} de proteína. ${p.kcal <= queda ? `Cabe en tu día: hoy te quedan ${num(fmt(queda), ' kcal')}.` : queda > 0 ? `Hoy te quedan ${num(fmt(queda), ' kcal')}, así que prueba una porción más chica.` : 'Hoy ya llegaste a tu meta. Puedes dejarlo para mañana.'}`, b: [b('Elegir porción', 'porcion', { id: a.id })] };
  }
  function rPeso() {
    const e = est(), t = tendencia(e), act = tendenciaEn(e, hoy()) ?? pesoPromedio(e, hoy()), falta = act - pesoMeta(e);
    const base = `Tu tendencia de peso es ${num(fmt(act, 1), ' kg')}${falta > 0 ? ` y te faltan ${num(fmt(falta, 1), ' kg')}` : ''}. `;
    const x = !t.lista ? 'Registra más días para proyectar una fecha: necesito 4 pesajes repartidos en 7 días o más.' : t.estado === 'fecha' ? `A este ritmo (${fmt(t.kgSem, 1)} kg por semana) llegas a tu meta el ${num(fechaLarga(t.fecha))}.` : t.estado === 'estable' ? `Tu tendencia está estable. Antes de cambiar algo, revisa en este orden:${lista(['Registrar todo, incluso aceites, salsas y bebidas.', 'Pesar las porciones una semana.', 'Sumar 20 minutos de caminata al día.', 'Dormir 7 horas o más.'])}La creatina o más sal también pueden tapar la baja con agua por unas semanas.` : '¡Ya llegaste a tu meta de peso!';
    return { t: base + x, b: [b('Ver mi peso', 'ir', { tab: 'progreso', sub: 'peso' })] };
  }
  function rResumen() {
    const e = est(), f = hoy(), k = e.config, t = totales(itemsDia(e, f)), c = checklist(e, f), p = pendientes().slice(0, 3);
    return { t: `Llevas ${num(fmt(t.kcal))} de ${fmt(metasDia(e, f).kcal)} kcal, ${num(fmt(t.p))} de ${fmt(proteinaMeta(e))} g de proteína, ${num(fmt((e.logs[f]?.agua ?? 0) * k.vasoMl / 1000, 1), ' L')} de agua y ${num(`${c.n}/${c.total}`)} del checklist.${p.length ? `<br>Lo que sigue:${lista(p.map((x) => x[0]))}` : ' ¡Vas al día!'}`, b: p.map((x) => x[1]) };
  }
  function rVolumen() {
    const v = volumen(est(), lunesDe(hoy()));
    return { t: `Series de esta semana:${lista(v.map((x) => `${x.n}: ${num(x.hechas)} de ${x.plan}`))}`, b: [b('Ver semana', 'ir', { tab: 'rutina', sub: 'semana' })] };
  }
  function rMusculo(s) {
    const casa = modoDe(est(), hoy()) === 'casa', l = Object.keys(EJ).filter((id) => sector(id) === s && (EJ[id].t === 'k' || !!EJ[id].casa === casa)).slice(0, 6);
    return { t: `Ejercicios de ${s.toLowerCase()} para ${casa ? 'casa' : 'el gimnasio'}. Toca uno para ver cómo se hace.`, b: [...l.map((id) => b(EJ[id].n, 'ficha', { id })), b('Ver todos', 'biblioteca', { id: s })] };
  }

  /* Orden importa: primero seguridad, después lo específico y al final lo general. */
  const REGLAS = [
    [/\bdiscos?\b/, (q) => {
      const n = Number(q.match(/\d+([.,]\d+)?/)?.[0].replace(',', '.')), l = est().rutinas.discos;
      if (!n || n > 600) return { t: 'Dime el peso total, por ejemplo “discos para 60 kg”. También está el botón <b>Calcular discos</b> dentro de cada ejercicio con barra.', b: [b('Ver mi rutina', 'ir', { tab: 'rutina', sub: 'hoy' })] };
      if (n < 20) return { t: 'Una barra olímpica vacía ya pesa cerca de 20 kg.' };
      const r = calcularDiscos(n, 20, l), v = (x) => fmt(x, x % 1 ? (x * 10 % 1 ? 2 : 1) : 0);
      return { t: r.exacto ? (r.por.length ? `Para ${num(v(n), ' kg')} con barra de 20 kg, pon por lado: ${num(r.por.map(v).join(' + '), ' kg')}.` : 'Es la barra de 20 kg sola, sin discos.') : `Con tus discos no se arma exacto. Lo más cercano: ${[r.menor, r.mayor].filter((x) => x !== null).map((x) => num(v(x), ' kg')).join(' o ')}.` };
    }],
    [/\brir\b|\brpe\b|esfuerzo|al fallo|reserva/, () => ({ t: 'Al marcar una serie, la app te pregunta cuántas repeticiones más podías hacer. Lo ideal es terminar casi todas con 1 a 3 de reserva: suficiente para progresar sin quedar molido. Es opcional.' })],
    [/dolor (de|en el) pecho|(duele|aprieta|puntada|opresion).*\bpecho|me desmay|desmayo|falta (de|el) aire|no puedo respirar|palpitacion/, () => ({ t: '<b>Para el ejercicio ahora.</b> Dolor de pecho, desmayo o falta de aire necesitan atención médica de inmediato. En Chile llama al <b>131</b> (SAMU) o ve a urgencias.', b: [], tono: 'rojo' })],
    [/vomit|laxante|dejar de comer|no comer nada|ayuno (de )?(\d{2}|largo|total|extremo)|odio mi cuerpo|atracon/, () => ({ t: 'Eso no te ayudaría y puede hacerte daño. Un día difícil se arregla con tu próxima comida normal, no con castigo. Si sientes que la comida o tu cuerpo te están pesando mucho, habla con alguien de confianza y con un profesional. En Chile, Salud Responde atiende en el <b>600 360 7777</b>.', b: [] })],
    [/esteroide|anabolic|testosterona|clembuterol|ozempic|semaglutida|quemador|pastilla|remedio|medicamento/, () => ({ t: `Eso lo tiene que ver un médico contigo. No puedo recomendar medicamentos, hormonas ni quemadores. ${SALUD}`, b: [] })],
    [/\b(me duele|dolor|molestia|lesion|pinchazo|tiron)\b/, () => ({ t: `Si duele, no sigas con ese ejercicio.${lista(['Deja la carga y no pruebes con más peso.', 'Usa un cambio que no moleste, con menos recorrido.', 'Si hay hinchazón, hormigueo o sigue más de unos días, consulta a un kinesiólogo o médico.'])}El cansancio muscular de 1 a 3 días sí es normal.`, b: [b('Cambiar en mi rutina', 'ir', { tab: 'rutina', sub: 'hoy' }), b('Hacer cardio suave', 'modo-ir', { id: 'cardio' })] })],
    [/recordatorio|recuerd|avis(o|a|e)|alarma|notifica/, () => ({ t: 'Puedo dejar avisos en el calendario de tu teléfono para el peso, la creatina, el entreno, las medidas y lo que quieras.', b: [b('Configurar recordatorios', 'recordatorios')] })],
    [/creatina/, () => { const l = est().logs[hoy()]?.habitos?.creatina; return { t: `Toma <b>3 a 5 g al día</b>, todos los días, entrenes o no. La hora da igual y no necesitas fase de carga.${lista(['Mézclala con agua y toma tu agua del día.', 'Puede subir la balanza cerca de 1 kg por agua en el músculo. No es grasa.', 'Si tienes un problema de riñón o tomas medicamentos, pregunta antes a tu médico.'])}${l ? 'Hoy ya la marcaste.' : ''}`, b: l ? [] : [b('Creatina lista', 'asis-habito', { id: 'creatina' })] }; }],
    [/me pase|exced|comi (mucho|de mas|demasiado)|culpa|arrepent/, () => { const a = ajusteSuave(est()); return { t: a.dias.length ? `Tranquilidad, un día no define tu plan. Vas ${num(`+${fmt(a.exceso)}`, ' kcal')} sobre tu meta. Vuelve a tu próxima comida normal, sin ayunos ni castigos. Te armé un ajuste suave para ${a.dias.length} días.` : 'Según lo que anotaste, hoy no hay un exceso que ajustar. Si falta algo, súmalo y lo revisamos.', b: [b(a.dias.length ? 'Ver ajuste suave' : 'Anotar comida', a.dias.length ? 'me-pase' : 'ir', { tab: 'comida', sub: 'registro' })] }; }],
    [/mcdonald|\bmc ?d|break|hamburguesa|big mac|papas fritas/, () => { const n = est().comidas.mcd[lunesDe(hoy())] ?? 0, m = est().config.mcdMax; return { t: n < m ? `Llevas ${num(`${n}/${m}`)} breaks de McDonald's esta semana, así que te ${m - n === 1 ? 'queda 1' : `quedan ${m - n}`}. Anótalo y elige bebida zero.` : `Ya usaste tus ${m} breaks de esta semana. Mejor elige una comida rápida con proteína.`, b: [b("Ver McDonald's", 'ir', { tab: 'comida', sub: 'mcd' }), b('Otra opción', 'preguntar', { q: '¿Qué puedo comer ahora?' })] }; }],
    [/(ocupad|reemplaz|cambi|en vez de|alternativa|no (tengo|hay|esta) .*(maquina|polea|barra|mancuerna|implemento|banco|smith|prensa))/, (q) => { const id = ejercicio(q); return id ? { t: `En vez de <b>${EJ[id].n}</b> puedes hacer:`, b: otras(id).map((a) => b(EJ[a].n, 'ficha', { id: a })) } : { t: 'Cada ejercicio de tu rutina tiene 3 opciones: toca <b>⟳ Cambiar</b> en su tarjeta hasta ver una que puedas hacer. O escríbeme el nombre, por ejemplo: "cambiar press banca".', b: [b('Abrir rutina', 'ir', { tab: 'rutina', sub: 'hoy' })] }; }],
    [/apurad|apretad|poco tiempo|sin tiempo|30 min|rapido|express/, () => ({ t: 'Haz la versión corta: una comida que se prepara en 10 minutos y una rutina de 30 minutos en casa.', b: [b('Abrir plan rápido', 'plan-rapido')] })],
    [/(en|la|mi) casa|plan b|no puedo ir al gim|gimnasio cerrado/, () => ({ t: 'Usa el Plan B: los mismos músculos con pesas y la kettlebell de 16 kg.', b: [b('Usar Plan B hoy', 'modo-ir', { id: 'casa' })] })],
    [/manana/, (q) => (/toca|entren|rutina|ejercicio/.test(q) ? rRutina(sumarDias(hoy(), 1)) : null)],
    [/(que|cual).*(toca|entreno|rutina|ejercicios)( .*)?hoy|rutina de hoy|entreno de hoy|que me toca|que entreno/, () => rRutina(hoy())],
    [/record|mejor (marca|serie)|\bpr\b|(mas|mi) fuerza|mas fuerte/, (q) => {
      const l = records(est()), ver = b('Ver récords', 'ir', { tab: 'progreso', sub: 'records' }), id = ejercicio(q), r = id && record(est(), id);
      if (r) return { t: `Tu mejor serie en <b>${EJ[id].n}</b> es ${num(serieTxt(id, r.mejor))}, del ${fechaLarga(r.f)}.`, b: [ver] };
      if (id) return { t: `Todavía no tienes series hechas en <b>${EJ[id].n}</b>.`, b: [ver] };
      const h = l.flatMap((x) => x.hitos.map((y) => ({ ...y, id: x.id }))).sort((x, y) => y.f.localeCompare(x.f)).slice(0, 3);
      return { t: h.length ? `Tus últimos récords:${lista(h.map((x) => `${EJ[x.id].n}: ${num(serieTxt(x.id, x.serie))}`))}` : l.length ? 'Ya tienes tu punto de partida. Tu primer récord llega cuando subas kilos o repeticiones.' : 'Aún no hay series hechas. Márcalas con ✓ en tu rutina y aquí verás tus récords.', b: [ver] };
    }],
    [/\bgast[oa]|quem[oa]\b|metabolismo|mantener(me)?\b|mantencion/, () => {
      const g = gastoReal(est()), n = (v) => num(fmt(Math.round(v / 50) * 50), ' kcal'), ver = [b('Ver mi gasto', 'ir', { tab: 'progreso', sub: 'peso' })];
      return g.listo ? { t: `Según tus registros gastas cerca de ${n(g.gasto)} al día, con un margen de ±${fmt(g.margen)}. Comes ${num(fmt(g.come), ' kcal')} en promedio.`, b: ver }
        : { t: `Todavía faltan datos para tu gasto real: necesito ${GASTO.dias} días entre pesajes, ${GASTO.pesajes} pesajes y ${GASTO.comidas} días o más con comida anotada. La fórmula lo estima en ${n(metasDia(est(), hoy()).tdee)}.`, b: ver };
    }],
    [/series.*(semana|musculo|llevo)|volumen/, rVolumen],
    [/que (puedo |podria )?(comer|como|almuerzo|ceno|preparo)|hambre|cena|receta|ideas? (de|para) com/, rComer],
    [/proteina/, (q) => { const a = alimento(q); if (a) return rAlimento(a); const e = est(), t = totales(itemsDia(e, hoy())).p, m = proteinaMeta(e), f = Math.round(m - t); return { t: f > 0 ? `Llevas ${num(fmt(t))} de ${fmt(m)} g de proteína. Te faltan ${num(fmt(f), ' g')}. Repártelos en tus próximas comidas: 150 g de pollo cocido aportan cerca de 46 g y una lata de atún, unos 25 g.` : `Listo: ya llegaste a tu proteína de hoy con ${num(fmt(t), ' g')}.`, b: [b('Ideas para comer', 'preguntar', { q: '¿Qué puedo comer ahora?' })] }; }],
    [/\bagua\b|hidrat/, () => { const k = est().config, ml = (est().logs[hoy()]?.agua ?? 0) * k.vasoMl; return { t: ml >= k.aguaMl ? `Ya cumpliste tu agua de hoy: ${num(fmt(ml / 1000, 1), ' L')}.` : `Llevas ${num(fmt(ml / 1000, 1))} de ${fmt(k.aguaMl / 1000, 1)} L. Repártela en el día, sin tomarla toda junta.`, b: ml >= k.aguaMl ? [] : [b(`+${fmt(k.vasoMl)} ml`, 'asis-agua')] }; }],
    [/dormir|sueno|insomnio|cansad|sin energia/, () => ({ t: `Dormir 7 a 8 horas cuida tu músculo y tu hambre.${lista(['Deja la cafeína 8 horas antes de acostarte.', 'Pantallas fuera 30 minutos antes.', 'Pieza fresca y oscura, misma hora cada día.'])}Si hoy vienes con pocas horas, entrena con menos peso o haz cardio suave.`, b: [b('Hacer cardio suave', 'modo-ir', { id: 'cardio' })] })],
    [/alcohol|cerveza|trago|pisco|vino|carrete|fiesta/, () => ({ t: `Puedes salir sin botar tu plan.${lista(['Come proteína antes.', 'Alterna cada trago con un vaso de agua.', 'Elige destilado con bebida zero antes que cerveza.', 'Anótalo y al día siguiente sigue normal.'])}Si tomaste, no manejes y no entrenes pesado.`, b: [b('Buscar y anotar', 'ir', { tab: 'comida', sub: 'buscar' })] })],
    [/padel|caminata|turno|actividad extra|camin[eo]/, () => ({ t: 'Suma esa actividad y tu meta de calorías del día se ajusta sola.', b: [b('Sumar actividad', 'extra', {})] })],
    [/estanc|no bajo|cuando llego|ritmo|proyecci|cuanto (peso|me falta)|voy (bien|mal)|\bmeta\b|mi peso|balanza/, (q) => (ejercicio(q) && /cuanto peso/.test(q) ? null : rPeso())],
    [/boda|matrimonio|cuantos dias/, () => { const d = difDias(hoy(), est().config.meta); return { t: d > 0 ? `Faltan ${num(fmt(d), d === 1 ? ' día' : ' días')} para el ${fechaLarga(est().config.meta)}.` : 'La fecha ya llegó. ¡Disfrútala!', b: [b('Ver plan', 'ir', { tab: 'plan', sub: 'mensual' })] }; }],
    [/racha|motiv|animo|flojera|no quiero|rendir|desanim|triste/, () => { const n = racha(est()), p = pesajes(est()).length; return { t: `${n ? `Llevas ${num(n, n === 1 ? ' día seguido' : ' días seguidos')}. ` : ''}${p ? `Ya tienes ${num(p, p === 1 ? ' pesaje registrado' : ' pesajes registrados')}. ` : ''}No necesitas ganas para partir: haz solo los primeros 10 minutos y después decides. Un día corto también suma.`, b: [b('Versión corta', 'plan-rapido'), b('Ver logros', 'ir', { tab: 'progreso', sub: 'logros' })] }; }],
    [/cintura|flanco|rollo|guata|abdomen|grasa/, () => { const m = medidasActuales(est()); return { t: `No se puede elegir de dónde sale la grasa: baja en todo el cuerpo con el déficit y la fuerza protege tu músculo. Tu cintura va en ${num(kg(m.cintura), ' cm')}. Mídela una vez por semana, a la misma hora.`, b: [b('Registrar medidas', 'medir')] }; }],
    [/progres|subir peso|cuanto peso|que peso/, (q) => { const id = ejercicio(q); return id ? rEjercicio(id) : { t: `Cuando completes todas las series con el máximo de repeticiones, sube un paso: 2,5 kg en la mayoría y 5 a 10 kg en prensa. La app te lo propone en cada ejercicio. Dime cuál quieres revisar.`, b: deHoy().slice(0, 4).map((i) => b(EJ[i].n, 'preguntar', { q: `¿Cómo hago ${EJ[i].n}?` })) }; }],
    [/resumen.*seman|semana pasada|(como (voy|me fue|estuvo|va)|que tal).*semana/, (q) => {
      const e = est(), l0 = lunesDe(hoy()), pasada = /pasada|anterior/.test(q) || !resumenSemana(e, l0).cerrados, l = pasada ? sumarDias(l0, -7) : l0, s = resumenSemana(e, l), ver = [b('Ver mi semana', 'ver-semana', { f: l })];
      if (!s.hay) return { t: `${pasada ? 'La semana pasada' : 'Esta semana'} todavía no tiene registros.`, b: ver };
      const x = [s.cambio === null ? '' : `Tendencia de peso: ${num(`${s.cambio > 0 ? '+' : s.cambio < 0 ? '−' : ''}${fmt(Math.abs(s.cambio), 1)}`, ' kg')}`, s.kcal === null ? '' : `Calorías: ${num(fmt(s.kcal))} al día`, s.prot === null ? '' : `Proteína: ${num(fmt(s.prot), ' g')} al día`, `Entrenos: ${num(s.entrenos)}`, s.records.length ? `Récords nuevos: ${num(s.records.length)}` : ''].filter(Boolean), [t, d] = focoSemana(e, s);
      return { t: `${pasada ? 'Tu semana pasada' : 'Tu semana hasta hoy'}:${lista(x)}<b>${t}.</b> ${d}`, b: ver };
    }],
    [/resumen|como voy|que (me )?falta|que sigue|pendiente/, rResumen],
    [/^(hola|buenas|buenos dias|hey|holi)/, () => ({ t: '¡Hola! ¿En qué te ayudo?', b: [] })],
    [/gracias|genial|bacan|perfecto/, () => ({ t: '¡De nada! Aquí estoy cuando me necesites.', b: [] })]
  ];
  const alimento = (q) => { const m = sinTilde(q).match(/mcdonald/); return m ? null : mejor(q, catalogo().filter((a) => a.fuente !== 'off'), (a) => a.nombre, (a) => (ALIMENTOS.some((x) => x.id === a.id) ? 0.03 : 0)); };
  function responder(texto) {
    const q = sinTilde(texto);
    for (const [re, fn] of REGLAS) if (re.test(q)) { const r = fn(q); if (r) return r; }
    const id = ejercicio(q), a = alimento(q);
    if (a && (/kcal|caloria|comer|tomar|engorda/.test(q) || !id)) return rAlimento(a);
    if (id) return rEjercicio(id);
    const s = SECTORES.find(([n]) => q.includes(sinTilde(n).replace(/s$/, '')));
    if (s) return rMusculo(s[0]);
    return { t: 'Esa no la sé responder. Puedo ayudarte con tu rutina, un ejercicio, qué comer, un alimento, tu peso, agua, sueño o creatina.', b: [] };
  }

  /* ── Conversación ── */
  const IDEAS = ['¿Qué me falta hoy?', '¿Qué me toca hoy?', '¿Qué puedo comer ahora?', '¿Cómo voy con mi peso?', '¿Cómo tomo la creatina?', '¿Cómo hago hip thrust?', 'Ejercicios de espalda', 'Me pasé hoy', 'Tengo poco tiempo'];
  const botones = (l) => (l?.length ? `<div class="botones">${l.map(([n, que, d = {}]) => `<button type="button" class="btn chico" data-accion="asis" data-que="${que}"${Object.entries(d).map(([k, v]) => ` data-${k}="${esc(String(v))}"`).join('')}>${esc(n)}</button>`).join('')}</div>` : '');
  const globo = (m) => (m.yo ? `<p class="globo yo">${esc(m.yo)}</p>` : `<div class="globo${m.tono ? ` ${m.tono}` : ''}"><div>${m.t}</div>${botones(m.b)}</div>`);
  function bajar() { const l = document.querySelectorAll('#charla > *'), u = l[l.length - 1], y = l[l.length - 2]; (y?.classList.contains('yo') ? y : u)?.scrollIntoView({ block: 'start' }); }
  const pintar = () => { $('#charla').innerHTML = charla.map(globo).join(''); bajar(); };
  function abrir(q) {
    ui.ayer = false;                                       // lo que se marque desde aquí es de hoy
    if (!charla.length) { const r = rResumen(); charla.push({ ...r, t: `¡Hola! Respondo con tus registros, sin internet.<br>${r.t}` }); }
    abrirHoja('Asistente', `<div id="charla" class="charla" role="log" aria-live="polite"></div>
      <div class="asis-pie"><div class="filtros ideas">${IDEAS.map((i) => `<button type="button" data-accion="asis" data-que="preguntar" data-q="${esc(i)}">${esc(i)}</button>`).join('')}</div>
      <form data-form="asistente" class="linea" novalidate><input name="q" maxlength="200" autocomplete="off" enterkeyhint="send" aria-label="Escribe tu pregunta" placeholder="Pregúntame algo"><button class="btn pri">Enviar</button></form></div>`);
    if (q) preguntar(q); else pintar();
  }
  function preguntar(texto) {
    const q = texto.trim();
    if (!q) return;
    charla.push({ yo: q }, responder(q));
    if (charla.length > 40) charla.splice(0, charla.length - 40);
    pintar();
  }
  const di = (t) => { charla.push({ t, b: [] }); pintar(); };

  return {
    siguiente,
    ACCIONES: {
      asistente: () => abrir(),
      asis(d, el) {
        const { que } = d;
        if (que === 'preguntar') return preguntar(d.q);
        if (que === 'asis-agua') { app.hacer('mas-agua', {}, el); const k = est().config; return di(`Anotado. Llevas ${num(fmt((est().logs[hoy()]?.agua ?? 0) * k.vasoMl / 1000, 1), ' L')} de agua.`); }
        if (que === 'asis-habito') { if (!est().logs[hoy()]?.habitos?.[d.id]) app.hacer('habito', { id: d.id }, el); return di('¡Marcado en tu checklist!'); }
        hoja.close();
        if (que === 'modo-ir') { app.hacer('modo', { id: d.id }, el); return app.hacer('ir', { tab: 'rutina', sub: 'hoy' }, el); }
        app.hacer(que, d, el);
      }
    },
    FORMS: { asistente(form) { const i = form.elements.q; preguntar(i.value); i.value = ''; i.focus({ preventScroll: true }); } }
  };
}
