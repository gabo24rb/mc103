/* MC103 · Entrenamiento completo: modos, fases, biblioteca de ejercicios y semana 7/7. */

export const REGLAS = { sesionMax: 90, trasladoMin: 20, topeMin: 120 };

/* tipo = categoría energética que usa el motor (fuerza | cardio | descanso). */
export const MODOS = {
  gym:      { tipo: 'fuerza',   nombre: 'Gymathius' },
  casa:     { tipo: 'fuerza',   nombre: 'Plan B Casa' },
  cardio:   { tipo: 'cardio',   nombre: 'Cardio Recuperativo' },
  descanso: { tipo: 'descanso', nombre: 'Descanso Total' }
};

/* Índice Date.getDay() (0 = domingo). */
export const SEMANA_BASE = ['cardio', 'fuerza', 'fuerza', 'cardio', 'fuerza', 'fuerza', 'fuerza'];

/* Esquemas: c = compuesto, a = accesorio. Con el plan por defecto las fechas son
   28 dic–28 ene, 29 ene–4 mar y 5 mar–10 abr; se reparten en proporción si cambian. */
export const FASES = [
  { n: 1, nombre: 'Reactivación', mes: 'Ene', foco: 'Base de fuerza y técnica controlada', detalle: 'Vuelve a mover carga con control. Termina cada serie con 2 o 3 repeticiones en reserva.',
    c: { series: 3, reps: [10, 12], desc: 90 }, a: { series: 3, reps: [10, 12], desc: 90 } },
  { n: 2, nombre: 'Fuerza + volumen', mes: 'Feb', foco: 'Espalda, hombros y brazos: forma en V', detalle: 'Compuestos más pesados y accesorios nuevos. Deja 1 o 2 repeticiones en reserva.',
    c: { series: 4, reps: [8, 10], desc: 75 }, a: { series: 3, reps: [10, 12], desc: 60 } },
  { n: 3, nombre: 'Densidad pre-boda', mes: 'Mar', foco: 'Superseries ágiles y cardio inclinado', detalle: 'Ejercicios en pares: haces A1, pasas directo a A2 y ahí descansas. Mantén el peso todo lo que puedas.',
    c: { series: 4, reps: [12, 15], desc: 60 }, a: { series: 3, reps: [12, 15], desc: 60 } }
];

/* Biblioteca. t: c compuesto, a accesorio, k core. kg: punto de partida editable (0 = peso corporal).
   paso: salto sugerido. r: rango fijo de reps. seg: se mide en segundos. lado: por lado. casa: material en casa. */
const e = (n, m, t, kg, tips, err, alt, x = {}) => ({ n, m, t, kg, tips, err, alt, paso: 2.5, ...x });
export const EJ = {
  // ── Pierna ──
  prensa: e('Prensa de piernas', 'Cuádriceps', 'c', 100, ['Pies al ancho de hombros, a media plataforma.', 'Baja hasta que la cadera quiera despegarse y ahí sube.', 'Empuja con todo el pie.'], 'Bloquear las rodillas de golpe arriba.', ['hack', 'smith_sent'], { paso: 10 }),
  hack: e('Sentadilla hack', 'Cuádriceps', 'c', 40, ['Espalda pegada al respaldo todo el recorrido.', 'Baja en 3 segundos.'], 'Dejar que las rodillas se vayan hacia adentro.', ['prensa', 'smith_sent'], { paso: 5 }),
  smith_sent: e('Sentadilla en Smith', 'Cuádriceps', 'c', 40, ['Pies un poco adelante de la barra.', 'Pecho alto y abdomen firme al bajar.'], 'Levantar los talones.', ['prensa', 'hack'], { paso: 5 }),
  ext_cuad: e('Extensión de cuádriceps', 'Cuádriceps', 'a', 35, ['Alinea la rodilla con el eje de la máquina.', 'Aprieta 1 segundo arriba.'], 'Lanzar el peso con impulso.', ['zancada', 'bulgara'], { paso: 5 }),
  zancada: e('Zancada con mancuernas', 'Glúteo y cuádriceps', 'a', 10, ['Da un paso largo y baja recto.', 'Empuja con el talón de adelante.'], 'Inclinar el tronco y cargar la espalda.', ['bulgara', 'step_up'], { lado: true }),
  bulgara: e('Sentadilla búlgara', 'Glúteo y cuádriceps', 'a', 8, ['Pie trasero sobre el banco, solo de apoyo.', 'Inclina un poco el tronco para sentir el glúteo.'], 'Poner el pie delantero muy cerca del banco.', ['zancada', 'step_up'], { lado: true }),
  step_up: e('Subida al cajón', 'Glúteo y cuádriceps', 'a', 8, ['Sube con la pierna de arriba, sin rebotar abajo.', 'Baja lento y controlado.'], 'Impulsarte con el pie del suelo.', ['zancada', 'bulgara'], { lado: true }),
  hip_thrust: e('Hip thrust', 'Glúteos', 'c', 50, ['Apoya las escápulas en el banco y lleva el mentón al pecho.', 'Aprieta el glúteo 1 segundo arriba.'], 'Arquear la zona lumbar al subir.', ['puente_smith', 'patada_polea'], { paso: 5 }),
  puente_smith: e('Puente de glúteo en Smith', 'Glúteos', 'c', 40, ['Barra sobre la cadera con almohadilla.', 'Canillas verticales arriba.'], 'Empujar con la punta de los pies.', ['hip_thrust', 'patada_polea'], { paso: 5 }),
  patada_polea: e('Patada de glúteo en polea', 'Glúteos', 'a', 10, ['Tronco inclinado y abdomen firme.', 'Lleva el talón atrás sin girar la cadera.'], 'Usar la espalda para subir más la pierna.', ['hip_thrust', 'puente_smith'], { lado: true }),
  gem_pie: e('Gemelos de pie', 'Gemelos', 'a', 50, ['Estira abajo 1 segundo.', 'Sube al máximo sobre el dedo gordo.'], 'Rebotar con recorrido corto.', ['gem_prensa', 'gem_sent'], { r: [12, 15], paso: 5 }),
  gem_sent: e('Gemelos sentado', 'Gemelos', 'a', 25, ['Rodillas a 90° y peso sobre la punta.', 'Pausa arriba y abajo.'], 'Ayudarte empujando con los brazos.', ['gem_pie', 'gem_prensa'], { r: [12, 15] }),
  gem_prensa: e('Gemelos en prensa', 'Gemelos', 'a', 70, ['Apoya solo la punta de los pies.', 'Rodillas casi estiradas, sin bloquear.'], 'Quitar los seguros sin tener el pie firme.', ['gem_pie', 'gem_sent'], { r: [12, 15], paso: 10 }),
  rdl: e('Peso muerto rumano', 'Femorales', 'c', 50, ['Lleva la cadera atrás con las rodillas semiflexionadas.', 'La barra baja pegada a las piernas.', 'Para cuando sientas estirar el femoral.'], 'Redondear la espalda por bajar más.', ['rdl_manc', 'hiperext'], { paso: 5 }),
  rdl_manc: e('Rumano con mancuernas', 'Femorales', 'c', 18, ['Mancuernas rozando los muslos.', 'Cuello alineado con la espalda.'], 'Convertirlo en sentadilla.', ['rdl', 'hiperext']),
  hiperext: e('Hiperextensión 45°', 'Femorales y glúteo', 'a', 0, ['Dobla desde la cadera, no desde la espalda.', 'Sube hasta quedar en línea recta.'], 'Pasarte de largo arriba y arquear.', ['rdl_manc', 'curl_fem_tum']),
  curl_fem_tum: e('Curl femoral tumbado', 'Femorales', 'a', 30, ['Cadera pegada al banco.', 'Baja en 3 segundos.'], 'Levantar la cadera para ayudarte.', ['curl_fem_sent', 'hiperext'], { paso: 5 }),
  curl_fem_sent: e('Curl femoral sentado', 'Femorales', 'a', 35, ['Ajusta bien el soporte sobre los muslos.', 'Aprieta 1 segundo abajo.'], 'Soltar el peso al volver.', ['curl_fem_tum', 'hiperext'], { paso: 5 }),
  aductor: e('Aductores en máquina', 'Aductores', 'a', 35, ['Espalda apoyada y movimiento lento.', 'Abre solo hasta donde controles.'], 'Partir con demasiada apertura.', ['aductor_polea', 'sumo'], { paso: 5 }),
  aductor_polea: e('Aducción en polea', 'Aductores', 'a', 8, ['Agárrate firme y cruza la pierna por delante.', 'Mantén la cadera quieta.'], 'Balancear el cuerpo.', ['aductor', 'sumo'], { lado: true }),
  sumo: e('Sentadilla sumo con mancuerna', 'Aductores y glúteo', 'c', 24, ['Pies abiertos y puntas hacia afuera.', 'Rodillas siguen la dirección de los pies.'], 'Cerrar las rodillas al subir.', ['aductor', 'aductor_polea']),
  // ── Empuje ──
  banca: e('Press banca', 'Pecho', 'c', 50, ['Escápulas juntas y pies firmes.', 'Baja al pecho medio con los codos a unos 45°.'], 'Rebotar la barra en el pecho.', ['press_maq', 'press_manc'], { paso: 2.5 }),
  press_manc: e('Press plano con mancuernas', 'Pecho', 'c', 20, ['Baja hasta sentir estirar el pecho.', 'Sube juntando sin chocar.'], 'Abrir los codos a 90°.', ['banca', 'press_maq'], { paso: 2 }),
  press_maq: e('Press de pecho en máquina', 'Pecho', 'c', 40, ['Agarres a la altura del pecho medio.', 'Vuelve lento hasta estirar.'], 'Despegar los hombros del respaldo.', ['banca', 'press_manc'], { paso: 5 }),
  inc_manc: e('Press inclinado con mancuernas', 'Pecho superior', 'c', 18, ['Banco a unos 30°.', 'Codos bajo las muñecas.'], 'Inclinar tanto el banco que trabaje solo el hombro.', ['inc_smith', 'inc_maq'], { paso: 2 }),
  inc_smith: e('Press inclinado en Smith', 'Pecho superior', 'c', 35, ['La barra baja a la clavícula.', 'Pausa breve abajo.'], 'Poner el banco muy atrás.', ['inc_manc', 'inc_maq']),
  inc_maq: e('Press inclinado en máquina', 'Pecho superior', 'c', 35, ['Asiento bajo para empujar hacia arriba.', 'Hombros abajo y atrás.'], 'Recorrido a medias.', ['inc_manc', 'inc_smith'], { paso: 5 }),
  cruce: e('Cruce de poleas', 'Pecho', 'a', 10, ['Codos semiflexionados y fijos.', 'Junta las manos y aprieta 1 segundo.'], 'Convertirlo en un press.', ['pec_deck', 'press_maq']),
  pec_deck: e('Pec deck', 'Pecho', 'a', 35, ['Pecho alto contra el respaldo.', 'Abre hasta la línea del hombro.'], 'Abrir de más y forzar el hombro.', ['cruce', 'press_maq'], { paso: 5 }),
  militar: e('Press de hombro con mancuernas', 'Hombro', 'c', 14, ['Costillas abajo y glúteo firme.', 'Sube en línea con las orejas.'], 'Arquear la espalda al empujar.', ['militar_maq', 'militar_smith'], { paso: 2 }),
  militar_maq: e('Press de hombro en máquina', 'Hombro', 'c', 30, ['Agarres a la altura de las orejas.', 'Baja controlado.'], 'Subir los hombros hacia las orejas.', ['militar', 'militar_smith'], { paso: 5 }),
  militar_smith: e('Press de hombro en Smith', 'Hombro', 'c', 25, ['Banco casi vertical.', 'La barra baja hasta el mentón.'], 'Bajar detrás de la nuca.', ['militar', 'militar_maq']),
  lat_manc: e('Elevación lateral con mancuernas', 'Hombro lateral', 'a', 8, ['Sube hasta la altura del hombro.', 'Guía con el codo, no con la mano.'], 'Balancear el tronco.', ['lat_polea', 'lat_maq'], { paso: 1 }),
  lat_polea: e('Elevación lateral en polea', 'Hombro lateral', 'a', 5, ['La polea pasa por detrás o delante del cuerpo.', 'Baja en 3 segundos.'], 'Subir encogiendo el trapecio.', ['lat_manc', 'lat_maq'], { lado: true }),
  lat_maq: e('Elevación lateral en máquina', 'Hombro lateral', 'a', 20, ['Codos pegados a las almohadillas.', 'Pausa corta arriba.'], 'Despegarte del respaldo.', ['lat_manc', 'lat_polea']),
  tri_polea: e('Tríceps en polea con cuerda', 'Tríceps', 'a', 18, ['Codos pegados al cuerpo.', 'Abre la cuerda al final.'], 'Mover los codos adelante y atrás.', ['tri_cabeza', 'fondos_maq']),
  tri_cabeza: e('Tríceps sobre la cabeza en polea', 'Tríceps', 'a', 15, ['Codos apuntando al frente.', 'Estira completo atrás.'], 'Abrir los codos.', ['tri_polea', 'fondos_maq']),
  fondos_maq: e('Fondos en máquina', 'Tríceps', 'a', 35, ['Hombros abajo.', 'Tronco recto para cargar el tríceps.'], 'Encoger los hombros al bajar.', ['tri_polea', 'tri_cabeza'], { paso: 5 }),
  // ── Tirón ──
  jalon: e('Jalón al pecho', 'Dorsal', 'c', 50, ['Agarre un poco más ancho que los hombros.', 'Lleva los codos hacia los bolsillos.'], 'Tirar con el cuerpo hacia atrás.', ['jalon_neutro', 'dominada'], { paso: 5 }),
  jalon_neutro: e('Jalón agarre neutro', 'Dorsal', 'c', 50, ['Pecho alto hacia el agarre.', 'Estira completo arriba.'], 'Cortar el recorrido arriba.', ['jalon', 'dominada'], { paso: 5 }),
  dominada: e('Dominada asistida', 'Dorsal', 'c', 40, ['El peso es la ayuda: menos es más difícil.', 'Baja hasta estirar los brazos.'], 'Soltarte de golpe abajo.', ['jalon', 'jalon_neutro'], { ayuda: true, paso: 5 }),
  pullover: e('Pullover en polea', 'Dorsal', 'a', 18, ['Brazos casi estirados.', 'Baja la barra a los muslos con el dorsal.'], 'Doblar los codos y usar tríceps.', ['jalon_neutro', 'remo_manc']),
  remo_sent: e('Remo sentado en polea', 'Espalda media', 'c', 45, ['Tronco quieto y pecho alto.', 'Lleva el agarre al ombligo.'], 'Hamacarse para mover más peso.', ['remo_apoyo', 'remo_manc'], { paso: 5 }),
  remo_apoyo: e('Remo con apoyo en pecho', 'Espalda media', 'c', 35, ['Pecho pegado al apoyo.', 'Junta las escápulas 1 segundo.'], 'Levantar el pecho del apoyo.', ['remo_sent', 'remo_manc'], { paso: 5 }),
  remo_manc: e('Remo con mancuerna', 'Espalda media', 'c', 22, ['Espalda plana y mano firme en el banco.', 'Codo hacia la cadera.'], 'Girar el tronco para subir.', ['remo_sent', 'remo_apoyo'], { lado: true, paso: 2 }),
  encog: e('Encogimientos con mancuernas', 'Trapecio', 'a', 22, ['Sube recto hacia las orejas.', 'Pausa 1 segundo arriba.'], 'Girar los hombros en círculo.', ['encog_smith', 'encog_polea'], { paso: 2 }),
  encog_smith: e('Encogimientos en Smith', 'Trapecio', 'a', 50, ['Barra delante de los muslos.', 'Brazos largos todo el tiempo.'], 'Doblar los codos.', ['encog', 'encog_polea'], { paso: 5 }),
  encog_polea: e('Encogimientos en polea', 'Trapecio', 'a', 40, ['Un paso atrás de la polea baja.', 'Controla la bajada.'], 'Adelantar la cabeza.', ['encog', 'encog_smith'], { paso: 5 }),
  face_pull: e('Face pull', 'Hombro posterior', 'a', 15, ['Tira la cuerda hacia la frente.', 'Termina con las manos detrás de los codos.'], 'Usar tanto peso que se arquee la espalda.', ['reverse_deck', 'pajaro']),
  reverse_deck: e('Pec deck inverso', 'Hombro posterior', 'a', 25, ['Pecho apoyado y brazos casi rectos.', 'Abre hasta la línea del cuerpo.'], 'Juntar escápulas y perder el hombro.', ['face_pull', 'pajaro']),
  pajaro: e('Pájaros con mancuernas', 'Hombro posterior', 'a', 6, ['Tronco inclinado y cuello largo.', 'Abre con los meñiques arriba.'], 'Balancear para subir.', ['face_pull', 'reverse_deck'], { paso: 1 }),
  curl_barra: e('Curl con barra Z', 'Bíceps', 'a', 20, ['Codos quietos al costado.', 'Baja en 3 segundos.'], 'Echar la espalda atrás.', ['curl_polea', 'curl_inc']),
  curl_polea: e('Curl en polea', 'Bíceps', 'a', 18, ['Tensión constante, sin soltar abajo.', 'Aprieta arriba.'], 'Adelantar los codos.', ['curl_barra', 'curl_martillo']),
  curl_inc: e('Curl inclinado con mancuernas', 'Bíceps', 'a', 8, ['Banco a 45–60° y brazos colgando.', 'Gira la palma hacia arriba al subir.'], 'Levantar los hombros del banco.', ['curl_barra', 'curl_martillo'], { paso: 1 }),
  curl_martillo: e('Curl martillo', 'Bíceps y antebrazo', 'a', 12, ['Pulgares hacia arriba.', 'Codos pegados.'], 'Alternar con impulso.', ['curl_polea', 'curl_inc'], { paso: 1 }),
  // ── Más ejercicios de gimnasio ──
  sent_barra: e('Sentadilla con barra', 'Cuádriceps', 'c', 40, ['Barra sobre los trapecios, nunca en el cuello.', 'Baja con el pecho alto y los talones firmes.'], 'Entrar sin los topes de seguridad puestos.', ['smith_sent', 'hack'], { paso: 5 }),
  prensa_cerrada: e('Prensa con pies juntos', 'Cuádriceps', 'c', 80, ['Pies juntos y abajo en la plataforma.', 'Baja lento, sin despegar la cadera.'], 'Cargar lo mismo que en la prensa normal.', ['prensa', 'ext_cuad'], { paso: 10 }),
  sent_manc: e('Sentadilla con mancuernas', 'Cuádriceps', 'a', 12, ['Mancuernas a los lados, brazos largos.', 'Baja hasta donde mantengas la espalda recta.'], 'Inclinarte hacia adelante.', ['sumo', 'prensa'], { paso: 2 }),
  zancada_camina: e('Zancada caminando', 'Glúteo y cuádriceps', 'a', 8, ['Paso largo y rodilla trasera cerca del suelo.', 'Avanza sin perder el equilibrio.'], 'Dar pasos muy cortos.', ['zancada', 'step_up'], { lado: true, paso: 2 }),
  abductor: e('Abductores en máquina', 'Glúteo medio', 'a', 35, ['Abre hasta sentir el costado del glúteo.', 'Vuelve en 3 segundos.'], 'Rebotar al cerrar.', ['patada_polea', 'aductor'], { r: [12, 15], paso: 5 }),
  fem_pie: e('Curl femoral de pie', 'Femorales', 'a', 12, ['Cadera pegada al apoyo.', 'Lleva el talón al glúteo sin impulso.'], 'Adelantar la rodilla al subir.', ['curl_fem_tum', 'curl_fem_sent'], { lado: true }),
  peso_muerto: e('Peso muerto con barra', 'Femorales y espalda baja', 'c', 60, ['Barra pegada a las canillas y espalda firme.', 'Empuja el suelo y termina con la cadera.'], 'Tirar con la espalda redondeada.', ['rdl', 'hiperext'], { paso: 5 }),
  inc_barra: e('Press inclinado con barra', 'Pecho superior', 'c', 35, ['Banco a 30°.', 'Baja a la parte alta del pecho.'], 'Despegar la cadera del banco.', ['inc_smith', 'inc_manc']),
  inc_neutro: e('Press inclinado agarre neutro', 'Pecho superior', 'c', 14, ['Palmas enfrentadas, cómodo para el hombro.', 'Baja hasta el costado del pecho.'], 'Chocar las mancuernas arriba.', ['inc_manc', 'inc_maq'], { paso: 2 }),
  decl_maq: e('Press declinado en máquina', 'Pecho inferior', 'c', 40, ['Hombros abajo y atrás.', 'Empuja hacia adelante y abajo.'], 'Encoger los hombros.', ['press_maq', 'fondos'], { paso: 5 }),
  aperturas: e('Aperturas con mancuernas', 'Pecho', 'a', 8, ['Codos un poco doblados todo el recorrido.', 'Baja hasta la altura del pecho.'], 'Estirar los brazos con mucho peso.', ['pec_deck', 'cruce'], { paso: 1 }),
  cruce_inc: e('Aperturas inclinadas en polea', 'Pecho superior', 'a', 7.5, ['Banco inclinado entre dos poleas bajas.', 'Junta las manos sobre el pecho.'], 'Doblar los codos y convertirlo en press.', ['cruce', 'aperturas']),
  fondos: e('Fondos en paralelas', 'Pecho y tríceps', 'c', 0, ['Tronco un poco inclinado para usar el pecho.', 'Baja hasta que el codo llegue a 90°.'], 'Bajar de más y cargar el hombro.', ['fondos_maq', 'decl_maq'], { r: [6, 10] }),
  militar_barra: e('Press de hombro con barra', 'Hombro', 'c', 25, ['Sentado, con respaldo firme.', 'Baja a la altura del mentón.'], 'Arquear la espalda.', ['militar', 'militar_smith']),
  arnold: e('Press Arnold', 'Hombro', 'c', 10, ['Parte con las palmas hacia ti y gira al subir.', 'Baja lento por el mismo camino.'], 'Girar con impulso.', ['militar', 'militar_maq'], { paso: 2 }),
  frontal: e('Elevación frontal', 'Hombro anterior', 'a', 6, ['Sube hasta la altura de los ojos.', 'Baja en 3 segundos.'], 'Balancear el tronco.', ['lat_manc', 'arnold'], { paso: 1 }),
  pajaro_polea: e('Pájaro en polea a un brazo', 'Hombro posterior', 'a', 5, ['Tronco inclinado y polea baja del lado contrario.', 'Abre el brazo hasta la altura del hombro.'], 'Rotar el tronco para subir.', ['pajaro', 'reverse_deck'], { lado: true }),
  jalon_supino: e('Jalón con palmas hacia ti', 'Dorsal', 'c', 45, ['Manos al ancho de hombros.', 'Lleva los codos a las costillas.'], 'Balancear el tronco.', ['jalon', 'jalon_neutro'], { paso: 5 }),
  dominada_supina: e('Dominada con palmas hacia ti', 'Dorsal y bíceps', 'c', 0, ['Parte colgado y con los hombros activos.', 'Sube hasta pasar el mentón.'], 'Bajar a medias.', ['dominada', 'jalon_supino'], { r: [4, 8] }),
  remo_barra: e('Remo con barra', 'Espalda media', 'c', 40, ['Cadera atrás y espalda plana.', 'Lleva la barra al ombligo.'], 'Enderezarte en cada repetición.', ['remo_t', 'remo_sent'], { paso: 5 }),
  remo_t: e('Remo en barra T', 'Espalda media', 'c', 30, ['Pecho alto y rodillas semiflexionadas.', 'Junta las escápulas arriba.'], 'Tirar solo con los brazos.', ['remo_apoyo', 'remo_barra'], { paso: 5 }),
  remo_inv: e('Remo invertido en barra', 'Espalda media', 'c', 0, ['Cuerpo recto bajo la barra.', 'Lleva el pecho a la barra.'], 'Dejar caer la cadera.', ['remo_sent', 'remo_manc']),
  predicador: e('Curl predicador', 'Bíceps', 'a', 15, ['Axilas apoyadas en el banco.', 'Baja casi hasta estirar.'], 'Despegar los codos.', ['curl_maq', 'curl_barra']),
  curl_maq: e('Curl en máquina', 'Bíceps', 'a', 20, ['Codos alineados con el eje.', 'Aprieta arriba 1 segundo.'], 'Soltar el peso al bajar.', ['predicador', 'curl_polea']),
  concentrado: e('Curl concentrado', 'Bíceps', 'a', 8, ['Codo apoyado en el muslo.', 'Gira el meñique hacia arriba.'], 'Mover el hombro.', ['curl_inc', 'predicador'], { lado: true, paso: 1 }),
  martillo_cuerda: e('Curl martillo con cuerda', 'Bíceps y antebrazo', 'a', 15, ['Codos quietos al costado.', 'Separa la cuerda arriba.'], 'Echar el cuerpo atrás.', ['curl_martillo', 'curl_polea']),
  tri_v: e('Tríceps en polea con barra V', 'Tríceps', 'a', 20, ['Codos pegados al cuerpo.', 'Estira completo y pausa.'], 'Inclinarte sobre la barra.', ['tri_polea', 'tri_maq']),
  tri_maq: e('Extensión de tríceps en máquina', 'Tríceps', 'a', 25, ['Codos apoyados y alineados con el eje.', 'Vuelve lento.'], 'Despegar los codos.', ['tri_v', 'fondos_maq']),
  tri_patada: e('Patada de tríceps', 'Tríceps', 'a', 6, ['Brazo pegado al cuerpo, paralelo al suelo.', 'Estira y pausa 1 segundo.'], 'Mover todo el brazo.', ['tri_v', 'tri_cabeza'], { lado: true, paso: 1 }),
  tri_frances: e('Press francés', 'Tríceps', 'a', 15, ['Baja la barra hacia la frente, lento.', 'Codos apuntando al techo.'], 'Abrir los codos.', ['tri_cabeza', 'tri_polea']),
  crunch_polea: e('Abdominal en polea', 'Core', 'k', 20, ['Lleva las costillas hacia la cadera.', 'Bota todo el aire abajo.'], 'Tirar con los brazos.', ['crunch', 'elev_rodillas'], { r: [12, 15] }),
  crunch: e('Abdominal corto con pies en banco', 'Core', 'k', 0, ['Despega solo los omóplatos.', 'Mira al techo.'], 'Tirar del cuello con las manos.', ['crunch_polea', 'bicicleta_abd'], { r: [15, 20] }),
  elev_rodillas: e('Elevación de cadera acostado', 'Core', 'k', 0, ['Lleva las rodillas al pecho y despega la cadera.', 'Baja sin apoyar los pies.'], 'Usar impulso.', ['elev_piernas', 'crunch']),
  elev_piernas: e('Elevación de piernas', 'Core', 'k', 0, ['Zona lumbar pegada al suelo.', 'Baja solo hasta donde no se arquee.'], 'Dejar caer las piernas.', ['elev_rodillas', 'deadbug']),
  bicicleta_abd: e('Bicicleta abdominal', 'Core', 'k', 0, ['Codo hacia la rodilla contraria.', 'Movimiento lento.'], 'Hacerlo rápido y tirando el cuello.', ['crunch', 'elev_rodillas'], { lado: true }),
  rueda: e('Rueda abdominal de rodillas', 'Core', 'k', 0, ['Glúteo y abdomen apretados.', 'Avanza poco y vuelve sin arquearte.'], 'Hundir la zona lumbar.', ['plancha', 'elev_rodillas'], { r: [6, 10] }),
  superman: e('Superman', 'Core y espalda baja', 'k', 0, ['Levanta brazos y piernas a la vez.', 'Pausa 2 segundos arriba.'], 'Tirar la cabeza hacia atrás.', ['bird_dog', 'plancha'], { r: [12, 15] }),
  // ── Core (foco anti-rotación y estabilidad) ──
  pallof: e('Press Pallof', 'Core anti-rotación', 'k', 8, ['De lado a la polea, manos al pecho.', 'Estira los brazos sin dejar que te gire.'], 'Rotar la cadera hacia la polea.', ['plancha_toque', 'bird_dog'], { lado: true }),
  plancha: e('Plancha frontal', 'Core', 'k', 0, ['Codos bajo los hombros.', 'Aprieta glúteos y abdomen.'], 'Dejar caer la cadera.', ['deadbug', 'plancha_toque'], { seg: true, r: [30, 45] }),
  plancha_lat: e('Plancha lateral', 'Oblicuos', 'k', 0, ['Cuerpo en línea recta.', 'Empuja el suelo con el antebrazo.'], 'Girar el pecho hacia el suelo.', ['maleta', 'pallof'], { seg: true, lado: true, r: [25, 40] }),
  plancha_toque: e('Plancha con toque de hombro', 'Core anti-rotación', 'k', 0, ['Pies abiertos para más estabilidad.', 'Toca lento, sin mover la cadera.'], 'Balancearte de lado a lado.', ['pallof', 'bird_dog'], { lado: true }),
  maleta: e('Caminata de maleta', 'Oblicuos', 'k', 20, ['Carga en una sola mano y camina recto.', 'Hombros nivelados.'], 'Inclinarte hacia el peso.', ['plancha_lat', 'pallof'], { seg: true, lado: true, r: [30, 40], paso: 2 }),
  deadbug: e('Dead bug', 'Core', 'k', 0, ['Zona lumbar pegada al suelo.', 'Baja brazo y pierna contrarios botando el aire.'], 'Arquear la espalda.', ['bird_dog', 'plancha'], { lado: true }),
  bird_dog: e('Bird dog', 'Core anti-rotación', 'k', 0, ['Estira brazo y pierna contrarios.', 'Pausa 2 segundos sin girar.'], 'Subir la pierna más que la cadera.', ['deadbug', 'plancha_toque'], { lado: true }),
  // ── Casa (pesas, kettlebell 16 kg) ──
  c_goblet: e('Sentadilla goblet', 'Cuádriceps', 'c', 16, ['Kettlebell pegada al pecho.', 'Baja en 3 segundos y pausa abajo.'], 'Levantar los talones.', ['c_bulgara', 'c_sumo'], { casa: true }),
  c_bulgara: e('Búlgara en silla', 'Glúteo y cuádriceps', 'c', 16, ['Silla firme contra la pared.', 'Baja recto y controla.'], 'Empujar con el pie trasero.', ['c_zancada', 'c_goblet'], { casa: true, lado: true }),
  c_zancada: e('Zancada atrás', 'Glúteo y cuádriceps', 'a', 16, ['Paso largo hacia atrás.', 'Sube con el talón de adelante.'], 'Chocar la rodilla en el suelo.', ['c_bulgara', 'c_goblet'], { casa: true, lado: true }),
  c_puente: e('Puente de glúteo a una pierna', 'Glúteos', 'a', 0, ['Talón cerca del glúteo.', 'Pausa 2 segundos arriba.'], 'Subir con la espalda.', ['c_swing', 'c_rdl'], { casa: true, lado: true }),
  c_gemelo: e('Gemelos a una pierna en escalón', 'Gemelos', 'a', 16, ['Baja el talón bajo el escalón.', 'Sostente de la pared.'], 'Hacerlo rápido y corto.', ['c_gemelo2', 'c_saltos'], { casa: true, lado: true, r: [12, 15] }),
  c_gemelo2: e('Gemelos de pie con peso', 'Gemelos', 'a', 16, ['Pausa 2 segundos arriba.', 'Rodillas estiradas.'], 'Rebotar.', ['c_gemelo', 'c_saltos'], { casa: true, r: [15, 20] }),
  c_saltos: e('Elevación rápida de talones', 'Gemelos', 'a', 0, ['Sin despegar del suelo, para cuidar las rodillas.', 'Ritmo parejo.'], 'Saltar con impacto.', ['c_gemelo', 'c_gemelo2'], { casa: true, r: [20, 25] }),
  c_rdl: e('Rumano a una pierna', 'Femorales', 'c', 16, ['Cadera atrás y espalda larga.', 'Apoya la punta trasera si pierdes equilibrio.'], 'Abrir la cadera hacia el lado.', ['c_swing', 'c_curlfem'], { casa: true, lado: true }),
  c_swing: e('Swing con kettlebell', 'Femorales y glúteo', 'c', 16, ['El impulso sale de la cadera.', 'Brazos relajados, hasta el pecho.'], 'Hacer sentadilla y levantar con los brazos.', ['c_rdl', 'c_puente'], { casa: true, r: [15, 20] }),
  c_curlfem: e('Curl femoral deslizante', 'Femorales', 'a', 0, ['Talones sobre una toalla en piso liso.', 'Cadera arriba todo el tiempo.'], 'Bajar la cadera al estirar.', ['c_puente', 'c_rdl'], { casa: true }),
  c_sumo: e('Sentadilla sumo', 'Aductores y glúteo', 'c', 16, ['Pies abiertos y puntas afuera.', 'Pausa 2 segundos abajo.'], 'Cerrar las rodillas.', ['c_goblet', 'c_zancada'], { casa: true }),
  c_flexion: e('Flexiones', 'Pecho', 'c', 0, ['Cuerpo recto como tabla.', 'Codos a unos 45°.'], 'Hundir la cadera.', ['c_floor', 'c_flex_inc'], { casa: true }),
  c_flex_inc: e('Flexiones con manos elevadas', 'Pecho', 'c', 0, ['Manos en una mesa o silla firme.', 'Más alto es más fácil.'], 'Adelantar la cabeza.', ['c_flexion', 'c_floor'], { casa: true }),
  c_floor: e('Press en el suelo', 'Pecho', 'c', 16, ['Acostado, codo toca el suelo suave.', 'Muñeca recta.'], 'Rebotar el codo.', ['c_flexion', 'c_flex_inc'], { casa: true, lado: true }),
  c_press: e('Press de hombro con kettlebell', 'Hombro', 'c', 16, ['Glúteo y abdomen firmes.', 'Termina con el brazo junto a la oreja.'], 'Inclinarte hacia un lado.', ['c_pike', 'c_lateral'], { casa: true, lado: true }),
  c_pike: e('Flexión pike', 'Hombro', 'c', 0, ['Cadera alta, en V invertida.', 'Baja la cabeza entre las manos.'], 'Bajar la cadera.', ['c_press', 'c_lateral'], { casa: true }),
  c_lateral: e('Elevación lateral', 'Hombro lateral', 'a', 5, ['Mancuernas livianas o botellas.', 'Sube hasta el hombro.'], 'Balancear.', ['c_press', 'c_pike'], { casa: true, paso: 1 }),
  c_remo: e('Remo con kettlebell', 'Espalda media', 'c', 16, ['Mano firme en una silla.', 'Codo hacia la cadera, pausa arriba.'], 'Girar el tronco.', ['c_remo2', 'c_pullover'], { casa: true, lado: true }),
  c_remo2: e('Remo inclinado a dos manos', 'Espalda media', 'c', 16, ['Cadera atrás y espalda plana.', 'Lleva la pesa al ombligo.'], 'Enderezarte al tirar.', ['c_remo', 'c_pullover'], { casa: true }),
  c_pullover: e('Pullover en el suelo', 'Dorsal', 'a', 16, ['Brazos casi rectos por sobre la cabeza.', 'Costillas abajo.'], 'Arquear la espalda.', ['c_remo', 'c_remo2'], { casa: true }),
  c_encog: e('Encogimientos a un brazo', 'Trapecio', 'a', 16, ['Sube recto y pausa 2 segundos.', 'Tronco derecho.'], 'Inclinarte hacia la pesa.', ['c_remo2', 'c_pajaro'], { casa: true, lado: true }),
  c_pajaro: e('Pájaros', 'Hombro posterior', 'a', 5, ['Tronco inclinado, mancuernas livianas.', 'Abre lento.'], 'Usar impulso.', ['c_remo2', 'c_encog'], { casa: true, paso: 1 }),
  c_curl: e('Curl de bíceps', 'Bíceps', 'a', 10, ['Codos quietos.', 'Baja en 3 segundos.'], 'Echar la espalda atrás.', ['c_curlkb', 'c_remo2'], { casa: true, paso: 1 }),
  c_curlkb: e('Curl con kettlebell a dos manos', 'Bíceps', 'a', 16, ['Toma la kettlebell por los lados.', 'Aprieta arriba.'], 'Adelantar los codos.', ['c_curl', 'c_remo2'], { casa: true }),
  c_triceps: e('Tríceps sobre la cabeza', 'Tríceps', 'a', 10, ['Codos al frente.', 'Baja hasta sentir el estiramiento.'], 'Abrir los codos.', ['c_diamante', 'c_flex_inc'], { casa: true, paso: 1 }),
  c_diamante: e('Flexión diamante', 'Tríceps', 'a', 0, ['Manos juntas bajo el pecho.', 'Apoya las rodillas si hace falta.'], 'Abrir los codos hacia afuera.', ['c_triceps', 'c_flex_inc'], { casa: true }),
  // ── Más ejercicios en casa ──
  c_sent_manc: e('Sentadilla con mancuernas', 'Cuádriceps', 'c', 10, ['Mancuernas a los lados.', 'Baja en 3 segundos.'], 'Levantar los talones.', ['c_goblet', 'c_sumo'], { casa: true, paso: 1 }),
  c_flex_decl: e('Flexiones con pies elevados', 'Pecho superior', 'c', 0, ['Pies en una silla firme contra la pared.', 'Cuerpo recto como tabla.'], 'Hundir la cadera.', ['c_flexion', 'c_floor'], { casa: true }),
  c_fondos: e('Fondos en silla', 'Tríceps', 'a', 0, ['Silla firme contra la pared.', 'Baja hasta que el codo llegue a 90°.'], 'Alejar la cadera de la silla.', ['c_diamante', 'c_triceps'], { casa: true }),
  c_patada: e('Patada de tríceps', 'Tríceps', 'a', 5, ['Tronco inclinado y brazos pegados.', 'Estira y pausa.'], 'Balancear los brazos.', ['c_triceps', 'c_fondos'], { casa: true, paso: 1 }),
  c_concentrado: e('Curl concentrado', 'Bíceps', 'a', 8, ['Codo apoyado en el muslo.', 'Baja en 3 segundos.'], 'Mover el hombro.', ['c_curl', 'c_curlkb'], { casa: true, lado: true, paso: 1 }),
  c_crunch_cruz: e('Abdominal cruzado', 'Core', 'k', 0, ['Lleva el hombro hacia la rodilla contraria.', 'Zona lumbar pegada al suelo.'], 'Tirar del cuello.', ['bicicleta_abd', 'crunch'], { casa: true, lado: true })
};

/* Ilustraciones de ejercicios/<archivo>.webp: dos posiciones en una sola imagen.
   Sin entrada = archivo con el mismo id. '~' = muestra un movimiento equivalente. */
const IMG = {
  puente_smith: '~hip_thrust', militar_smith: '~militar_barra', lat_polea: '~lat_manc', lat_maq: '~lat_manc', reverse_deck: '~pajaro', remo_apoyo: '~remo_t', dominada: '~dominada', tri_cabeza: '~tri_cabeza', pajaro: 'pajaro',
  c_bulgara: '~bulgara', c_saltos: 'c_gemelo2', c_sumo: 'sumo', c_lateral: 'lat_manc', c_remo: 'remo_manc', c_encog: '~encog', c_pajaro: '~pajaro', c_curlkb: '~c_curl', c_sent_manc: 'sent_manc', c_concentrado: 'concentrado', rueda: '~rueda'
};
export const imagenDe = (id) => { const x = IMG[id] ?? id; return { src: `ejercicios/${x.replace('~', '')}.webp`, equivale: x[0] === '~' }; };
export const IMAGENES = [...new Set([...Object.keys(EJ), 'caminata', 'mov_cadera'].map((id) => imagenDe(id).src))];

/* f1/f2: lista de ejercicios. f3: pares de superserie. cardio.f = indicación por fase. */
export const SESIONES = {
  'pierna-a': { dia: 1, nombre: 'Pierna A', foco: 'Cuádriceps, glúteos y gemelos',
    f1: ['prensa', 'hip_thrust', 'ext_cuad', 'zancada', 'gem_pie', 'plancha', 'abductor'],
    f2: ['hack', 'hip_thrust', 'bulgara', 'ext_cuad', 'gem_sent', 'gem_prensa', 'deadbug'],
    f3: [['prensa', 'gem_prensa'], ['hip_thrust', 'plancha'], ['zancada', 'gem_pie'], ['ext_cuad', 'patada_polea']],
    casa: ['c_goblet', 'c_bulgara', 'c_puente', 'c_zancada', 'c_gemelo', 'plancha', 'c_sent_manc'],
    mas: ['step_up', 'sent_manc', 'elev_rodillas'], masCasa: ['c_sumo', 'c_saltos', 'elev_rodillas'],
    cardio: { min: 20, f: ['Caminata a 5–5,5 km/h con inclinación 4–6%', 'Caminata con inclinación 6–8%', 'Caminata inclinada 8–10%, sin sujetarte'] } },
  'torso-a': { dia: 2, nombre: 'Torso A', foco: 'Pecho, espalda, hombro lateral y core anti-rotación',
    f1: ['banca', 'remo_sent', 'inc_manc', 'jalon', 'lat_manc', 'pallof', 'face_pull'],
    f2: ['inc_smith', 'remo_apoyo', 'jalon_neutro', 'cruce', 'lat_polea', 'pallof', 'face_pull'],
    f3: [['press_maq', 'remo_sent'], ['inc_manc', 'jalon'], ['cruce', 'lat_manc'], ['lat_polea', 'plancha_toque']],
    casa: ['c_flexion', 'c_remo', 'c_floor', 'c_pullover', 'c_lateral', 'plancha_toque', 'c_remo2'],
    mas: ['aperturas', 'curl_polea', 'tri_v'], masCasa: ['c_flex_decl', 'c_curl', 'c_patada'],
    cardio: { min: 15, f: ['Bicicleta o elíptica a ritmo cómodo', 'Elíptica a ritmo medio', 'Caminata inclinada 8%'] } },
  'cardio-mie': { dia: 3, nombre: 'Cardio suave', foco: 'Corazón, movilidad y core ligero', cardioSolo: true,
    bloques: [['Calentamiento', 5], ['Cardio suave', 35], ['Movilidad', 10], ['Core ligero', 8]],
    pasos: [
      { id: 'cardio', n: 'Caminata inclinada o trote suave', min: 35, img: 'caminata', d: 'Entre 30 y 40 minutos a un ritmo que te permita conversar. Trotadora con inclinación 5–8%, o calle.' },
      { id: 'movilidad', n: 'Movilidad', min: 10, img: 'mov_cadera', d: 'Cadera 90/90, tobillo contra la pared, gato-camello y apertura de pecho. Un minuto por lado.' },
      { id: 'core', n: 'Core ligero', min: 8, img: 'deadbug', d: 'Dead bug, bird dog y plancha lateral. Dos vueltas, sin llegar al fallo.' }] },
  'pierna-b': { dia: 4, nombre: 'Pierna B', foco: 'Femorales, glúteos, aductores y gemelos',
    f1: ['rdl', 'curl_fem_tum', 'hip_thrust', 'aductor', 'gem_sent', 'bird_dog', 'fem_pie'],
    f2: ['rdl', 'puente_smith', 'curl_fem_sent', 'sumo', 'gem_pie', 'maleta', 'patada_polea'],
    f3: [['rdl_manc', 'gem_sent'], ['hip_thrust', 'deadbug'], ['curl_fem_tum', 'aductor'], ['hiperext', 'gem_pie']],
    casa: ['c_rdl', 'c_swing', 'c_sumo', 'c_curlfem', 'c_gemelo2', 'bird_dog', 'c_puente'],
    mas: ['abductor', 'superman', 'crunch_polea'], masCasa: ['c_zancada', 'superman', 'c_crunch_cruz'],
    cardio: { min: 20, f: ['Bicicleta suave', 'Caminata con inclinación 6–8%', 'Caminata inclinada 8–10%'] } },
  push: { dia: 5, nombre: 'Push + oblicuos', foco: 'Pecho, hombro, tríceps y estabilidad lateral',
    f1: ['inc_manc', 'militar_maq', 'press_maq', 'lat_manc', 'tri_polea', 'plancha_lat', 'pec_deck'],
    f2: ['banca', 'militar', 'pec_deck', 'lat_maq', 'tri_cabeza', 'tri_polea', 'maleta'],
    f3: [['inc_manc', 'lat_manc'], ['militar_maq', 'plancha_lat'], ['pec_deck', 'tri_polea'], ['lat_polea', 'tri_cabeza']],
    casa: ['c_flexion', 'c_press', 'c_floor', 'c_lateral', 'c_triceps', 'plancha_lat', 'c_pike'],
    mas: ['lat_polea', 'tri_frances', 'fondos'], masCasa: ['c_flex_decl', 'c_fondos', 'bicicleta_abd'],
    cardio: { min: 18, f: ['Caminata con inclinación 5%', 'Elíptica: 2 min medio, 1 min fuerte', 'Intervalos: 1 min rápido, 1 min suave'] } },
  pull: { dia: 6, nombre: 'Pull + forma en V', foco: 'Dorsal, trapecio, hombro posterior y bíceps',
    f1: ['jalon', 'remo_apoyo', 'pullover', 'face_pull', 'encog', 'curl_barra', 'curl_martillo'],
    f2: ['dominada', 'remo_sent', 'pullover', 'reverse_deck', 'encog_smith', 'curl_inc', 'curl_martillo'],
    f3: [['jalon', 'face_pull'], ['remo_sent', 'curl_polea'], ['pullover', 'encog'], ['reverse_deck', 'curl_martillo']],
    casa: ['c_remo', 'c_pullover', 'c_remo2', 'c_pajaro', 'c_encog', 'c_curl', 'c_curlkb'],
    mas: ['jalon_supino', 'concentrado', 'rueda'], masCasa: ['c_concentrado', 'superman', 'c_remo2'],
    cardio: { min: 20, f: ['Trotadora: 2 min caminata, 1 min trote suave', 'Intervalos: 90 s suave, 60 s rápido', 'Intervalos: 1 min rápido, 1 min suave'] } },
  'cardio-dom': { dia: 0, nombre: 'Cardio + chequeo', foco: 'Ritmo suave, movilidad y control semanal', cardioSolo: true, chequeo: true,
    bloques: [['Calentamiento', 5], ['Cardio suave', 35], ['Movilidad', 10], ['Chequeo', 5]],
    pasos: [
      { id: 'cardio', n: 'Caminata o trote suave', min: 35, img: 'caminata', d: 'Entre 30 y 40 minutos a ritmo de conversación. Idealmente al aire libre.' },
      { id: 'movilidad', n: 'Movilidad de cuerpo completo', min: 10, img: 'mov_cadera', d: 'Cadera, espalda alta, hombros y tobillos. Respira lento en cada posición.' }] }
};
export const CARDIO_CASA = 'Trotadora con inclinación o trote suave en la calle, a ritmo de conversación';
export const CALENTAMIENTO = '5 minutos de bicicleta o caminata, más 1 o 2 series livianas del primer ejercicio.';
export const ESTIRAMIENTO = '5 minutos suaves de los músculos de hoy, 30 segundos cada uno y sin rebotar.';
