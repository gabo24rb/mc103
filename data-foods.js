/* MC103 · Catálogo offline.
   por: 'g' → valores por 100 g (o 100 ml); por: 'u' → valores por unidad o porción.
   u: [[nombre, gramos], ...] medidas caseras. est: valor aproximado y editable.
   null = dato no informado (se omite en los totales, no se asume 0). */

export const FUENTES = { mcd: "McDonald's Chile" };

const mcd = (id, nombre, corto, kcal, p, c, g, sodio, x = {}) => ({ id, fuente: 'mcd', cat: 'mcd', por: 'u', nombre, corto, kcal, p, c, g, sodio, ...x });
export const COMBOS = [
  mcd('combo-doble-cuarto', 'Combo Doble Cuarto + Papas M + Fanta Zero', 'Combo Doble', 1185, 58, 76, 73, 1480),
  mcd('combo-cuarto', 'Combo Cuarto de Libra + Papas M + Fanta Zero', 'Combo Cuarto', 920, 37, 75, 52, 1290),
  mcd('combo-doble-sin-papas', 'Doble Cuarto + Fanta Zero (sin papas)', 'Doble sin papas', 846, 53, 38, 54, 1230)
];
const MCD = [
  mcd('mcd-doble-cuarto', 'Doble Cuarto de Libra con Queso', 'Doble Cuarto', 845, 53, 38, 54, 1230),
  mcd('mcd-cuarto', 'Cuarto de Libra con Queso', 'Cuarto de Libra', 580, 32, 37, 33, 1040),
  mcd('mcd-papas-m', 'Papas Medianas', 'Papas M', 339, 5, 38, 19, 250),
  mcd('mcd-fanta-zero-m', 'Fanta Zero mediana', 'Fanta Zero', 1, 0, null, null, null),
  mcd('mcd-mcpollo-italiano', 'McPollo Italiano', 'McPollo Italiano', 516, 20, 40, 30, 790)
];

export const CATEGORIAS = [
  ['prot', 'Proteínas'], ['carb', 'Carbohidratos y legumbres'], ['veg', 'Verduras y frutas'],
  ['grasa', 'Grasas y quesos'], ['lacteo', 'Lácteos y snacks'], ['bebida', 'Bebidas sin azúcar'], ['mcd', "McDonald's Chile"]
];

const f = (cat, id, nombre, [kcal, p, c, g, sodio], u = [], x = {}) => ({ id, fuente: 'base', cat, por: 'g', est: true, nombre, kcal, p, c, g, sodio, u, ...x });
const ml = { ml: true };
const crudo = { estado: 'Crudo' }, cocido = { estado: 'Cocido' };
export const ALIMENTOS = [
  ...MCD,
  f('prot', 'pollo-crudo', 'Pechuga de pollo', [120, 22.5, 0, 2.6, 45], [['pechuga', 200]], crudo),
  f('prot', 'pollo-cocido', 'Pechuga de pollo a la plancha', [165, 31, 0, 3.6, 74], [['pechuga', 150]], cocido),
  f('prot', 'trutro-crudo', 'Trutro de pollo sin piel', [121, 19.7, 0, 4.1, 95], [['trutro', 120]], crudo),
  f('prot', 'trutro-cocido', 'Trutro de pollo sin piel', [179, 24.8, 0, 8.2, 106], [['trutro', 90]], cocido),
  f('prot', 'molida-cruda', 'Carne molida magra 90%', [175, 20, 0, 10, 66], [], crudo),
  f('prot', 'molida-cocida', 'Carne molida magra 90%', [217, 26, 0, 12, 72], [], cocido),
  f('prot', 'lomo-crudo', 'Lomo liso magro', [135, 22.5, 0, 4.5, 55], [['bistec', 180]], crudo),
  f('prot', 'posta-cruda', 'Posta rosada magra', [125, 22, 0, 3.7, 55], [['bistec', 150]], crudo),
  f('prot', 'posta-cocida', 'Posta o lomo magro a la plancha', [180, 30, 0, 6, 60], [['bistec', 120]], cocido),
  f('prot', 'huevo', 'Huevo entero grande', [143, 12.6, 0.7, 9.5, 142], [['huevo', 50]]),
  f('prot', 'claras', 'Claras de huevo', [52, 10.9, 0.7, 0.2, 166], [['clara', 33]], crudo),
  f('prot', 'atun', 'Atún al agua drenado', [132, 28.2, 0, 1.3, 340], [['lata drenada', 142]], { estado: 'Conserva' }),
  f('prot', 'jurel', 'Jurel en conserva drenado', [156, 23.2, 0, 6.3, 379], [['lata drenada', 280]], { estado: 'Conserva' }),
  f('prot', 'reineta', 'Reineta a la plancha', [125, 24, 0, 3, 80], [['filete', 150]], cocido),
  f('prot', 'salmon', 'Salmón a la plancha', [206, 22, 0, 12.4, 61], [['filete', 150]], cocido),
  f('prot', 'jamon-pavo', 'Jamón de pavo o pollo', [100, 17, 3, 2.2, 950], [['lámina', 20]]),
  f('prot', 'quesillo', 'Quesillo', [175, 13, 4, 12, 350], [['rebanada', 30]]),
  f('prot', 'pasta-pollo', 'Pasta de pollo casera (mayo liviana)', [160, 20, 2, 8, 300], [['porción', 60]], cocido),

  f('carb', 'arroz', 'Arroz blanco', [130, 2.7, 28, 0.3, 1], [['plato', 180], ['taza', 158]], cocido),
  f('carb', 'arroz-integral', 'Arroz integral', [123, 2.7, 25.6, 1, 4], [['plato', 180]], cocido),
  f('carb', 'fideos', 'Fideos o tallarines', [158, 5.8, 30.9, 0.9, 1], [['plato', 220]], cocido),
  f('carb', 'papa', 'Papa cocida', [87, 1.9, 20.1, 0.1, 4], [['papa', 150]], cocido),
  f('carb', 'marraqueta', 'Pan marraqueta', [270, 8.5, 56, 1.2, 550], [['marraqueta', 100]]),
  f('carb', 'hallulla', 'Hallulla', [300, 8.5, 55, 5, 560], [['hallulla', 90]]),
  f('carb', 'molde-integral', 'Pan de molde integral', [247, 12, 41, 3.4, 450], [['rebanada', 30]]),
  f('carb', 'avena-seca', 'Avena tradicional seca', [379, 13.2, 67.7, 6.5, 6], [['media taza', 40]], { estado: 'Seca' }),
  f('carb', 'avena-cocida', 'Avena cocida en agua', [68, 2.4, 12, 1.4, 4], [['plato', 240]], cocido),
  f('carb', 'porotos-riendas', 'Porotos con riendas', [130, 6.5, 20, 2.8, 250], [['plato', 350]], cocido),
  f('carb', 'lentejas', 'Lentejas', [116, 9, 20, 0.4, 2], [['plato', 250]], cocido),
  f('carb', 'panqueque-avena', 'Panqueque de avena y huevo', [180, 10, 20, 6.5, 150], [['panqueque', 60]], cocido),

  f('veg', 'lechuga', 'Lechuga', [15, 1.4, 2.9, 0.2, 28], [['plato', 80]]),
  f('veg', 'tomate', 'Tomate', [18, 0.9, 3.9, 0.2, 5], [['tomate', 130]]),
  f('veg', 'pepino', 'Pepino', [15, 0.7, 3.6, 0.1, 2], [['plato', 120]]),
  f('veg', 'ensalada-chilena', 'Ensalada chilena sin aceite', [26, 1, 5.6, 0.2, 5], [['plato', 200]]),
  f('veg', 'brocoli', 'Brócoli', [35, 2.4, 7.2, 0.4, 41], [['plato', 150]], cocido),
  f('veg', 'zapallo-italiano', 'Zapallo italiano', [17, 1.2, 3.1, 0.3, 8], [['unidad', 200]]),
  f('veg', 'platano', 'Plátano', [89, 1.1, 22.8, 0.3, 1], [['plátano', 118]]),
  f('veg', 'manzana', 'Manzana', [52, 0.3, 13.8, 0.2, 1], [['manzana', 180]]),

  f('grasa', 'palta', 'Palta Hass', [160, 2, 8.5, 14.7, 7], [['palta', 150], ['cucharada', 20]]),
  f('grasa', 'aceite', 'Aceite', [884, 0, 0, 100, 0], [['cdta 5 ml', 4.5], ['cda 15 ml', 13.5]]),
  f('grasa', 'mayo', 'Mayonesa normal', [680, 1, 1.5, 75, 600], [['cda', 14]]),
  f('grasa', 'mayo-light', 'Mayonesa light', [300, 0.8, 8, 30, 750], [['cda', 14]]),
  f('grasa', 'cheddar', 'Queso cheddar', [380, 22, 3, 31, 900], [['lámina', 20]]),
  f('grasa', 'gauda', 'Queso gauda', [356, 25, 2.2, 27.4, 819], [['lámina', 20]]),

  f('lacteo', 'yogur-protein', 'Yogur proteico (tipo Soprole o Colun Protein)', [62, 9.7, 5, 0.4, 50], [['pote', 155]]),
  f('lacteo', 'leche-desc', 'Leche descremada', [34, 3.4, 5, 0.1, 42], [['vaso', 200]], ml),
  f('lacteo', 'leche-semi', 'Leche semidescremada', [46, 3.3, 4.8, 1.6, 44], [['vaso', 200]], ml),
  f('lacteo', 'whey', 'Whey protein', [390, 78, 8, 5, 200], [['scoop', 30]]),
  f('lacteo', 'mani', 'Maní tostado', [585, 24, 21, 50, 6], [['puñado', 30]]),
  f('lacteo', 'nueces', 'Nueces', [654, 15.2, 13.7, 65.2, 2], [['puñado', 30]]),

  f('bebida', 'agua', 'Agua', [0, 0, 0, 0, 0], [['vaso', 250]], { ...ml, est: false }),
  f('bebida', 'coca-sin', 'Coca-Cola Sin Azúcar', [0, 0, 0, 0, 15], [['lata', 350]], ml),
  f('bebida', 'sprite-sin', 'Sprite Sin Azúcar', [0, 0, 0, 0, 15], [['lata', 350]], ml),
  f('bebida', 'fanta-sin', 'Fanta Zero', [0, 0, 0, 0, 15], [['lata', 350]], ml),
  f('bebida', 'pepsi-sin', 'Pepsi Zero', [0, 0, 0, 0, 15], [['lata', 350]], ml)
];

export const COMIDAS = [
  { id: 'almuerzo', nombre: 'Almuerzo', opcional: false },
  { id: 'once', nombre: 'Once', opcional: false },
  { id: 'desayuno', nombre: 'Desayuno', opcional: true }
];

/* Ejemplos de la Guía: [id, gramos]. Los macros se calculan desde el catálogo. */
export const EJEMPLOS = [
  { id: 'ej-pollo-arroz', comida: 'almuerzo', nombre: 'Pollo, arroz y ensalada', items: [['pollo-cocido', 200], ['arroz', 180], ['ensalada-chilena', 200], ['aceite', 4.5]] },
  { id: 'ej-carne-papa', comida: 'almuerzo', nombre: 'Posta, papas cocidas y brócoli', items: [['posta-cocida', 200], ['papa', 250], ['brocoli', 150], ['aceite', 4.5]] },
  { id: 'ej-lentejas', comida: 'almuerzo', nombre: 'Lentejas con pollo', items: [['lentejas', 250], ['pollo-cocido', 150], ['ensalada-chilena', 150]] },
  { id: 'ej-marraqueta', comida: 'once', nombre: 'Marraqueta con pollo y palta', items: [['marraqueta', 100], ['pollo-cocido', 150], ['palta', 40], ['tomate', 80]] },
  { id: 'ej-atun', comida: 'once', nombre: 'Tostadas con atún y huevo', items: [['molde-integral', 60], ['atun', 142], ['huevo', 100], ['mayo-light', 14]] },
  { id: 'ej-bowl', comida: 'once', nombre: 'Yogur proteico, whey, avena y plátano', items: [['yogur-protein', 310], ['whey', 30], ['avena-seca', 40], ['platano', 118]] }
];
