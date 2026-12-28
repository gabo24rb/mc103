/* MC103 · Base de entrenamiento (inicial y mínima; se amplía en el bloque Rutina). */

export const REGLAS = { gymMin: 75, gymMax: 80, trasladoMin: 20, topeMin: 120 };

/* tipo = categoría energética que usa el motor (fuerza | cardio | descanso). */
export const MODOS = {
  gym:      { tipo: 'fuerza',   nombre: 'Gymathius', detalle: '75–80 min reales + 20 min de traslado' },
  casa:     { tipo: 'fuerza',   nombre: 'Plan B Casa', detalle: 'Pesas, kettlebell 16 kg y trotadora' },
  cardio:   { tipo: 'cardio',   nombre: 'Cardio Recuperativo', detalle: 'Ritmo suave + movilidad' },
  descanso: { tipo: 'descanso', nombre: 'Descanso Total', detalle: 'Sin sesión hoy' }
};

/* Semana por defecto, índice Date.getDay() (0 = domingo). 5 fuerza + 2 cardio. */
export const SEMANA_BASE = ['cardio', 'fuerza', 'fuerza', 'cardio', 'fuerza', 'fuerza', 'fuerza'];

/* Sesiones de fuerza; se asignan en orden a los días de fuerza de la semana (lun → dom). */
export const SESIONES_GYM = [
  { id: 'empuje', nombre: 'Empuje', foco: 'Pecho, hombro y tríceps', ejercicios: [
    { nombre: 'Press banca', series: 4, reps: '6–8' }, { nombre: 'Press militar', series: 3, reps: '8–10' }, { nombre: 'Extensión de tríceps', series: 3, reps: '10–12' }] },
  { id: 'tiron', nombre: 'Tirón', foco: 'Espalda y bíceps', ejercicios: [
    { nombre: 'Jalón al pecho', series: 4, reps: '8–10' }, { nombre: 'Remo sentado', series: 4, reps: '8–10' }, { nombre: 'Curl de bíceps', series: 3, reps: '10–12' }] },
  { id: 'pierna-a', nombre: 'Pierna A', foco: 'Cuádriceps y gemelo', ejercicios: [
    { nombre: 'Prensa', series: 4, reps: '8–10' }, { nombre: 'Extensión de cuádriceps', series: 3, reps: '12' }, { nombre: 'Elevación de gemelos', series: 4, reps: '12–15' }] },
  { id: 'torso', nombre: 'Torso', foco: 'Pecho, espalda y hombro', ejercicios: [
    { nombre: 'Press inclinado', series: 4, reps: '8–10' }, { nombre: 'Remo con apoyo', series: 4, reps: '8–10' }, { nombre: 'Elevaciones laterales', series: 3, reps: '12–15' }] },
  { id: 'pierna-b', nombre: 'Pierna B', foco: 'Femoral, glúteo y core', ejercicios: [
    { nombre: 'Peso muerto rumano', series: 4, reps: '8' }, { nombre: 'Curl femoral', series: 3, reps: '10–12' }, { nombre: 'Plancha', series: 3, reps: '40 s' }] }
];

export const SESION_CASA = { id: 'casa', nombre: 'Full body en casa', foco: 'Kettlebell 16 kg + trotadora', ejercicios: [
  { nombre: 'Sentadilla goblet', series: 4, reps: '12' }, { nombre: 'Remo con kettlebell', series: 4, reps: '10 por lado' },
  { nombre: 'Flexiones', series: 4, reps: '8–15' }, { nombre: 'Caminata en trotadora', series: 1, reps: '20 min' }] };

export const SESION_CARDIO = { id: 'cardio', nombre: 'Cardio recuperativo', foco: 'Zona suave, debes poder conversar', ejercicios: [
  { nombre: 'Caminata o bicicleta suave', series: 1, reps: '35–45 min' }, { nombre: 'Movilidad de cadera, tobillo y hombro', series: 1, reps: '10–15 min' }] };
