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

/* [id, nombre, ícono, color] en el orden de la grilla. */
export const CATEGORIAS = [
  ['carnes', 'Pollo y carnes', '🍗', 'rojo'],
  ['pescados', 'Pescados y huevos', '🐟', 'verde'],
  ['almidon', 'Arroz, fideos y papas', '🍚', 'amarillo'],
  ['panes', 'Panes y masas', '🍞', 'beige'],
  ['verduras', 'Verduras y frutas', '🥦', 'verde'],
  ['lacteos', 'Lácteos y proteína', '🥛', 'beige'],
  ['salsas', 'Salsas y grasas', '🥑', 'amarillo'],
  ['bebidas', 'Bebidas Zero', '🥤', 'verde'],
  ['mcd', "McDonald's Chile", '🍔', 'rojo'],
  ['platos', 'Platos caseros chilenos', '🍲', 'amarillo'],
  ['snacks', 'Snacks y antojos', '🍫', 'rojo']
];

const f = (cat, id, nombre, [kcal, p, c, g, sodio], u = [], x = {}) => ({ id, fuente: 'base', cat, por: 'g', est: true, nombre, kcal, p, c, g, sodio, u, ...x });
const ml = { ml: true };
const crudo = { estado: 'Crudo' }, cocido = { estado: 'Cocido' }, conserva = { estado: 'Conserva' };
export const ALIMENTOS = [
  ...MCD,
  f('carnes', 'pollo-crudo', 'Pechuga de pollo', [120, 22.5, 0, 2.6, 45], [['pechuga', 200]], crudo),
  f('carnes', 'pollo-cocido', 'Pechuga de pollo a la plancha', [165, 31, 0, 3.6, 74], [['pechuga', 150]], cocido),
  f('carnes', 'trutro-crudo', 'Trutro de pollo sin piel', [121, 19.7, 0, 4.1, 95], [['trutro', 120]], crudo),
  f('carnes', 'trutro-cocido', 'Trutro de pollo sin piel', [179, 24.8, 0, 8.2, 106], [['trutro', 90]], cocido),
  f('carnes', 'molida-cruda', 'Carne molida magra 90%', [175, 20, 0, 10, 66], [], crudo),
  f('carnes', 'molida-cocida', 'Carne molida magra 90%', [217, 26, 0, 12, 72], [], cocido),
  f('carnes', 'lomo-crudo', 'Lomo liso magro', [135, 22.5, 0, 4.5, 55], [['bistec', 180]], crudo),
  f('carnes', 'posta-cruda', 'Posta rosada magra', [125, 22, 0, 3.7, 55], [['bistec', 150]], crudo),
  f('carnes', 'posta-cocida', 'Posta o lomo magro a la plancha', [180, 30, 0, 6, 60], [['bistec', 120]], cocido),
  f('carnes', 'filete-cocido', 'Filete de vacuno a la plancha', [190, 29, 0, 8, 58], [['medallón', 150]], cocido),
  f('carnes', 'cerdo-crudo', 'Lomo de cerdo magro', [130, 21.5, 0, 4.5, 52], [['chuleta sin hueso', 150]], crudo),
  f('carnes', 'cerdo-cocido', 'Lomo de cerdo a la plancha', [175, 28, 0, 6.5, 58], [['chuleta sin hueso', 115]], cocido),
  f('carnes', 'pavo-cocido', 'Pechuga de pavo asada', [147, 30, 0, 2.1, 99], [['porción', 150]], cocido),
  f('carnes', 'jamon-pavo', 'Jamón de pavo o pollo', [100, 17, 3, 2.2, 950], [['lámina', 20]]),
  f('carnes', 'vienesa', 'Vienesa tradicional', [275, 11.5, 3.5, 24, 900], [['vienesa', 45]], cocido),
  f('carnes', 'longaniza', 'Longaniza', [300, 16, 2, 25, 950], [['longaniza', 80]], cocido),

  f('pescados', 'huevo', 'Huevo entero grande', [143, 12.6, 0.7, 9.5, 142], [['huevo', 50]], crudo),
  f('pescados', 'huevo-duro', 'Huevo duro', [155, 12.6, 1.1, 10.6, 124], [['huevo', 50]], cocido),
  f('pescados', 'huevo-frito', 'Huevo frito', [196, 13.6, 0.8, 14.8, 207], [['huevo', 46]], cocido),
  f('pescados', 'claras', 'Claras de huevo', [52, 10.9, 0.7, 0.2, 166], [['clara', 33]], crudo),
  f('pescados', 'atun', 'Atún al agua drenado', [132, 28.2, 0, 1.3, 340], [['lata drenada', 142]], conserva),
  f('pescados', 'jurel', 'Jurel en conserva drenado', [156, 23.2, 0, 6.3, 379], [['lata drenada', 280]], conserva),
  f('pescados', 'reineta', 'Reineta a la plancha', [125, 24, 0, 3, 80], [['filete', 150]], cocido),
  f('pescados', 'merluza', 'Merluza al horno', [95, 19.5, 0, 1.5, 90], [['filete', 140]], cocido),
  f('pescados', 'salmon', 'Salmón a la plancha', [206, 22, 0, 12.4, 61], [['filete', 150]], cocido),
  f('pescados', 'camarones', 'Camarones', [99, 24, 0.2, 0.3, 111], [['porción', 120]], cocido),

  f('almidon', 'arroz', 'Arroz blanco', [130, 2.7, 28, 0.3, 1], [['plato', 180], ['taza', 158]], cocido),
  f('almidon', 'arroz-crudo', 'Arroz blanco', [360, 6.6, 79, 0.6, 1], [['media taza', 90]], crudo),
  f('almidon', 'arroz-integral', 'Arroz integral', [123, 2.7, 25.6, 1, 4], [['plato', 180]], cocido),
  f('almidon', 'fideos', 'Fideos o tallarines', [158, 5.8, 30.9, 0.9, 1], [['plato', 220]], cocido),
  f('almidon', 'fideos-crudos', 'Fideos o tallarines secos', [365, 12.5, 74, 1.5, 5], [['porción', 80]], crudo),
  f('almidon', 'papa', 'Papa cocida', [87, 1.9, 20.1, 0.1, 4], [['papa', 150]], cocido),
  f('almidon', 'pure', 'Puré de papas casero', [105, 2, 16, 3.8, 300], [['plato', 220]], cocido),
  f('almidon', 'papas-fritas', 'Papas fritas caseras', [270, 3.4, 35, 13, 200], [['porción', 150]], cocido),
  f('almidon', 'camote', 'Camote al horno', [90, 2, 20.7, 0.2, 36], [['camote', 150]], cocido),
  f('almidon', 'choclo', 'Choclo', [96, 3.4, 21, 1.5, 1], [['choclo', 100]], cocido),
  f('almidon', 'quinoa', 'Quinoa', [120, 4.4, 21.3, 1.9, 7], [['plato', 180]], cocido),
  f('almidon', 'lentejas', 'Lentejas', [116, 9, 20, 0.4, 2], [['plato', 250]], cocido),
  f('almidon', 'avena-seca', 'Avena tradicional seca', [379, 13.2, 67.7, 6.5, 6], [['media taza', 40]], crudo),
  f('almidon', 'avena-cocida', 'Avena cocida en agua', [68, 2.4, 12, 1.4, 4], [['plato', 240]], cocido),

  f('panes', 'marraqueta', 'Pan marraqueta', [270, 8.5, 56, 1.2, 550], [['marraqueta', 100]]),
  f('panes', 'hallulla', 'Hallulla', [300, 8.5, 55, 5, 560], [['hallulla', 90]]),
  f('panes', 'molde-integral', 'Pan de molde integral', [247, 12, 41, 3.4, 450], [['rebanada', 30]]),
  f('panes', 'pan-pita', 'Pan pita', [275, 9, 55.7, 1.2, 536], [['pita', 60]]),
  f('panes', 'pan-papa', 'Pan de papa para hamburguesa', [280, 8.5, 49, 5, 430], [['pan', 80]]),
  f('panes', 'tortilla-trigo', 'Tortilla de trigo para wrap', [305, 8, 50, 8, 650], [['tortilla', 45]]),
  f('panes', 'sopaipilla', 'Sopaipilla frita', [330, 5.5, 42, 15.5, 420], [['sopaipilla', 60]], cocido),
  f('panes', 'empanada-pino', 'Empanada de pino al horno', [260, 9.5, 29, 12, 450], [['empanada', 180]], cocido),

  f('verduras', 'lechuga', 'Lechuga', [15, 1.4, 2.9, 0.2, 28], [['plato', 80]]),
  f('verduras', 'tomate', 'Tomate', [18, 0.9, 3.9, 0.2, 5], [['tomate', 130]]),
  f('verduras', 'pepino', 'Pepino', [15, 0.7, 3.6, 0.1, 2], [['plato', 120]]),
  f('verduras', 'ensalada-chilena', 'Ensalada chilena sin aceite', [26, 1, 5.6, 0.2, 5], [['plato', 200]]),
  f('verduras', 'brocoli', 'Brócoli', [35, 2.4, 7.2, 0.4, 41], [['plato', 150]], cocido),
  f('verduras', 'zapallo-italiano', 'Zapallo italiano', [17, 1.2, 3.1, 0.3, 8], [['zapallo', 200]]),
  f('verduras', 'zanahoria', 'Zanahoria', [41, 0.9, 9.6, 0.2, 69], [['zanahoria', 80]], crudo),
  f('verduras', 'champinon', 'Champiñones', [22, 3.1, 3.3, 0.3, 5], [['plato', 100]], crudo),
  f('verduras', 'espinaca', 'Espinaca', [23, 2.9, 3.6, 0.4, 79], [['plato', 60]], crudo),
  f('verduras', 'platano', 'Plátano', [89, 1.1, 22.8, 0.3, 1], [['plátano', 118]]),
  f('verduras', 'manzana', 'Manzana', [52, 0.3, 13.8, 0.2, 1], [['manzana', 180]]),
  f('verduras', 'naranja', 'Naranja', [47, 0.9, 11.8, 0.1, 0], [['naranja', 150]]),
  f('verduras', 'frutillas', 'Frutillas', [32, 0.7, 7.7, 0.3, 1], [['taza', 150]]),

  f('lacteos', 'yogur-protein', 'Yogur proteico (tipo Soprole o Colun Protein)', [62, 9.7, 5, 0.4, 50], [['pote', 155]]),
  f('lacteos', 'yogur-griego', 'Yogur griego natural descremado', [59, 10.2, 3.6, 0.4, 36], [['pote', 150]]),
  f('lacteos', 'leche-protein', 'Leche proteica (tipo Protein+)', [52, 6.5, 4.8, 0.8, 55], [['vaso', 200]], ml),
  f('lacteos', 'leche-desc', 'Leche descremada', [34, 3.4, 5, 0.1, 42], [['vaso', 200]], ml),
  f('lacteos', 'leche-semi', 'Leche semidescremada', [46, 3.3, 4.8, 1.6, 44], [['vaso', 200]], ml),
  f('lacteos', 'whey', 'Whey protein', [390, 78, 8, 5, 200], [['scoop', 30]]),
  f('lacteos', 'quesillo', 'Quesillo', [175, 13, 4, 12, 350], [['rebanada', 30]]),
  f('lacteos', 'cottage', 'Queso cottage light', [82, 11.5, 4, 2.2, 350], [['porción', 100]]),
  f('lacteos', 'cheddar', 'Queso cheddar', [380, 22, 3, 31, 900], [['lámina', 20]]),
  f('lacteos', 'gauda', 'Queso gauda', [356, 25, 2.2, 27.4, 819], [['lámina', 20]]),

  f('salsas', 'palta', 'Palta Hass', [160, 2, 8.5, 14.7, 7], [['palta', 150], ['cucharada', 20]]),
  f('salsas', 'aceite', 'Aceite', [884, 0, 0, 100, 0], [['cdta 5 ml', 4.5], ['cda 15 ml', 13.5]]),
  f('salsas', 'mayo', 'Mayonesa normal', [680, 1, 1.5, 75, 600], [['cda', 14]]),
  f('salsas', 'mayo-light', 'Mayonesa light', [300, 0.8, 8, 30, 750], [['cda', 14]]),
  f('salsas', 'mantequilla', 'Mantequilla', [717, 0.9, 0.1, 81, 600], [['cdta', 5]]),
  f('salsas', 'ketchup', 'Kétchup', [105, 1.2, 26, 0.1, 900], [['cda', 17]]),
  f('salsas', 'mostaza', 'Mostaza', [66, 4, 5.5, 3.5, 1100], [['cda', 15]]),
  f('salsas', 'pebre', 'Pebre', [45, 1.2, 6, 2, 350], [['cda', 20]]),
  f('salsas', 'salsa-tomate', 'Salsa de tomate', [40, 1.4, 7.5, 0.6, 400], [['porción', 100]]),

  f('bebidas', 'agua', 'Agua', [0, 0, 0, 0, 0], [['vaso', 250], ['botella', 500]], { ...ml, est: false }),
  f('bebidas', 'coca-sin', 'Coca-Cola Sin Azúcar', [0, 0, 0, 0, 15], [['lata', 350]], ml),
  f('bebidas', 'fanta-sin', 'Fanta Zero', [0, 0, 0, 0, 15], [['lata', 350]], ml),
  f('bebidas', 'sprite-sin', 'Sprite Sin Azúcar', [0, 0, 0, 0, 15], [['lata', 350]], ml),
  f('bebidas', 'pepsi-sin', 'Pepsi Zero', [0, 0, 0, 0, 15], [['lata', 350]], ml),
  f('bebidas', 'cafe-solo', 'Café sin azúcar', [2, 0.1, 0, 0, 2], [['taza', 200]], ml),
  f('bebidas', 'te-solo', 'Té o infusión sin azúcar', [1, 0, 0.2, 0, 3], [['taza', 200]], ml),

  f('platos', 'pollo-arroz-ensalada', 'Pollo a la plancha con arroz y ensalada chilena', [107, 10, 11.4, 2, 60], [['plato', 535]], cocido),
  f('platos', 'porotos-riendas', 'Porotos con riendas', [130, 6.5, 20, 2.8, 250], [['plato', 350]], cocido),
  f('platos', 'lentejas-caseras', 'Lentejas caseras', [125, 7.5, 17, 3, 280], [['plato', 350]], cocido),
  f('platos', 'pasta-pollo', 'Pasta de pollo casera (mayo liviana)', [160, 20, 2, 8, 300], [['porción', 60]], cocido),
  f('platos', 'panqueque-avena', 'Panqueque de avena y huevo', [180, 10, 20, 6.5, 150], [['panqueque', 60]], cocido),
  f('platos', 'hamburguesa-casera', 'Hamburguesa casera en pan de papa', [243, 18.8, 17.6, 10.8, 330], [['hamburguesa', 245]], cocido),
  f('platos', 'completo-italiano', 'Completo italiano casero', [236, 6.3, 23.3, 13.5, 480], [['completo', 245]], cocido),
  f('platos', 'papas-mayo', 'Papas mayo caseras', [160, 1.8, 16, 10, 220], [['porción', 200]], cocido),
  f('platos', 'lasana', 'Lasaña casera', [150, 8.5, 13, 7, 350], [['porción', 300]], cocido),
  f('platos', 'sopa-pollo', 'Sopa de pollo con fideos', [50, 4.5, 5.5, 1, 300], [['plato', 400]], cocido),
  f('platos', 'cazuela-pollo', 'Cazuela de pollo', [65, 5.5, 7, 1.7, 250], [['plato', 500]], cocido),
  f('platos', 'cazuela-vacuno', 'Cazuela de vacuno', [70, 6, 6.5, 2.3, 250], [['plato', 500]], cocido),
  f('platos', 'pastel-choclo', 'Pastel de choclo', [155, 8, 17, 6.5, 300], [['porción', 350]], cocido),
  f('platos', 'charquican', 'Charquicán', [95, 5.5, 11, 3.3, 260], [['plato', 350]], cocido),

  f('snacks', 'mani', 'Maní tostado', [585, 24, 21, 50, 6], [['puñado', 30]]),
  f('snacks', 'nueces', 'Nueces', [654, 15.2, 13.7, 65.2, 2], [['puñado', 30]]),
  f('snacks', 'almendras', 'Almendras', [579, 21, 21.6, 50, 1], [['puñado', 30]]),
  f('snacks', 'barra-protein', 'Barra de proteína', [350, 33, 35, 11, 250], [['barra', 45]]),
  f('snacks', 'chocolate-bitter', 'Chocolate bitter 70%', [580, 8, 43, 41, 20], [['cuadrito', 10]]),
  f('snacks', 'papas-bolsa', 'Papas fritas de bolsa', [536, 7, 53, 34, 525], [['porción', 30]]),
  f('snacks', 'galletas', 'Galletas dulces', [470, 6, 68, 19, 350], [['galleta', 10]]),
  f('snacks', 'alfajor', 'Alfajor de chocolate', [430, 5, 62, 18, 180], [['alfajor', 45]]),
  f('snacks', 'helado', 'Helado de crema', [207, 3.5, 24, 11, 80], [['bola', 65]]),
  f('snacks', 'manjar', 'Manjar', [315, 6.5, 55, 7.5, 130], [['cda', 20]])
];

/* Comidas salvadoras: listas en 10 minutos o menos. min = minutos de preparación. */
export const RAPIDAS = [
  { id: 'r-wrap', min: 8, nombre: 'Wraps de pollo', items: [['tortilla-trigo', 90], ['pollo-cocido', 150], ['lechuga', 40], ['tomate', 65], ['mayo-light', 14]] },
  { id: 'r-pollo-arroz', min: 10, nombre: 'Pollo ya cocido con arroz y tomate', items: [['pollo-cocido', 200], ['arroz', 180], ['tomate', 130]] },
  { id: 'r-jurel', min: 6, nombre: 'Jurel con arroz y ensalada chilena', items: [['jurel', 140], ['arroz', 150], ['ensalada-chilena', 150]] },
  { id: 'r-omelette', min: 8, nombre: 'Omelette de pavo con tostadas', items: [['huevo', 150], ['jamon-pavo', 60], ['molde-integral', 60], ['aceite', 4.5]] },
  { id: 'r-atun-pan', min: 5, nombre: 'Atún, ensalada chilena y media marraqueta', items: [['atun', 142], ['ensalada-chilena', 200], ['marraqueta', 50]] },
  { id: 'r-batido', min: 3, nombre: 'Batido de whey, plátano y leche proteica', items: [['leche-protein', 300], ['whey', 30], ['platano', 118]] },
  { id: 'r-pavo', min: 4, nombre: 'Tostadas con pavo, quesillo y tomate', items: [['molde-integral', 60], ['jamon-pavo', 80], ['quesillo', 30], ['tomate', 65]] },
  { id: 'r-yogur', min: 2, nombre: 'Yogur proteico con whey y frutillas', items: [['yogur-protein', 155], ['whey', 30], ['frutillas', 100]] },
  { id: 'r-atun', min: 4, nombre: 'Ensalada de atún', items: [['atun', 142], ['lechuga', 80], ['tomate', 130]] },
  { id: 'r-claras', min: 6, nombre: 'Claras revueltas con pavo y tomate', items: [['claras', 200], ['jamon-pavo', 40], ['tomate', 65]] },
  { id: 'r-cottage', min: 2, nombre: 'Queso cottage con frutillas', items: [['cottage', 150], ['frutillas', 100]] }
];

/* Lista de compras: secciones del supermercado y qué se compra para cada alimento del catálogo. */
export const SECCIONES = [
  ['carnes', 'Carnes y pescados', '🍗'], ['huevos', 'Huevos y lácteos', '🥚'], ['verduras', 'Frutas y verduras', '🥦'], ['panes', 'Panadería', '🍞'],
  ['abarrotes', 'Abarrotes y conservas', '🍚'], ['bebidas', 'Bebidas', '🥤'], ['otros', 'Otros', '🛒']
];
export const SECCION_DE = { carnes: 'carnes', pescados: 'carnes', almidon: 'abarrotes', panes: 'panes', verduras: 'verduras', lacteos: 'huevos', salsas: 'abarrotes', bebidas: 'bebidas', snacks: 'abarrotes' };
/* producto: [nombre, sección]; en COMPRA, alimento → productos. Lo que no aparece usa su propio nombre y categoría. */
export const PRODUCTOS = {
  pollo: ['Pechuga de pollo', 'carnes'], trutro: ['Trutro de pollo', 'carnes'], molida: ['Carne molida magra', 'carnes'], posta: ['Posta o lomo magro', 'carnes'], filete: ['Filete de vacuno', 'carnes'], cerdo: ['Lomo de cerdo', 'carnes'], pavo: ['Pechuga de pavo', 'carnes'],
  vienesa: ['Vienesas', 'carnes'], reineta: ['Reineta', 'carnes'], merluza: ['Merluza', 'carnes'], salmon: ['Salmón', 'carnes'], huevo: ['Huevos', 'huevos'], atun: ['Atún al agua', 'abarrotes'], jurel: ['Jurel en conserva', 'abarrotes'],
  arroz: ['Arroz', 'abarrotes'], fideos: ['Fideos', 'abarrotes'], papa: ['Papas', 'verduras'], camote: ['Camote', 'verduras'], choclo: ['Choclo', 'verduras'], avena: ['Avena', 'abarrotes'], lentejas: ['Lentejas', 'abarrotes'], porotos: ['Porotos', 'abarrotes'], harina: ['Harina', 'abarrotes'], pasta: ['Láminas de lasaña', 'abarrotes'],
  lechuga: ['Lechuga', 'verduras'], tomate: ['Tomates', 'verduras'], cebolla: ['Cebolla', 'verduras'], zapallo: ['Zapallo', 'verduras'], zanahoria: ['Zanahorias', 'verduras'], brocoli: ['Brócoli', 'verduras'], palta: ['Paltas', 'verduras'], platano: ['Plátanos', 'verduras'], cilantro: ['Cilantro', 'verduras'],
  panpapa: ['Pan de papa', 'panes'], pancompleto: ['Pan de completo', 'panes'], yogur: ['Yogur proteico', 'huevos'], cheddar: ['Queso cheddar', 'huevos'], gauda: ['Queso gauda', 'huevos'], jamon: ['Jamón de pavo', 'huevos'], mayo: ['Mayonesa light', 'abarrotes'], salsa: ['Salsa de tomate', 'abarrotes'], zero: ['Bebidas zero', 'bebidas']
};
export const COMPRA = {
  'pollo-crudo': ['pollo'], 'pollo-cocido': ['pollo'], 'trutro-crudo': ['trutro'], 'trutro-cocido': ['trutro'], 'molida-cruda': ['molida'], 'molida-cocida': ['molida'], 'lomo-crudo': ['posta'], 'posta-cruda': ['posta'], 'posta-cocida': ['posta'], 'filete-cocido': ['filete'],
  'cerdo-crudo': ['cerdo'], 'cerdo-cocido': ['cerdo'], 'pavo-cocido': ['pavo'], 'jamon-pavo': ['jamon'], vienesa: ['vienesa'], huevo: ['huevo'], 'huevo-duro': ['huevo'], 'huevo-frito': ['huevo'], claras: ['huevo'], atun: ['atun'], jurel: ['jurel'], reineta: ['reineta'], merluza: ['merluza'], salmon: ['salmon'],
  arroz: ['arroz'], 'arroz-crudo': ['arroz'], fideos: ['fideos'], 'fideos-crudos': ['fideos'], papa: ['papa'], pure: ['papa'], 'papas-fritas': ['papa'], camote: ['camote'], choclo: ['choclo'], lentejas: ['lentejas'], 'avena-seca': ['avena'], 'avena-cocida': ['avena'], 'pan-papa': ['panpapa'],
  tomate: ['tomate'], lechuga: ['lechuga'], zanahoria: ['zanahoria'], platano: ['platano'], brocoli: ['brocoli'], 'ensalada-chilena': ['tomate', 'cebolla'], palta: ['palta'], pebre: ['tomate', 'cebolla', 'cilantro'], 'salsa-tomate': ['salsa'], 'mayo-light': ['mayo'], 'yogur-protein': ['yogur'], cheddar: ['cheddar'], gauda: ['gauda'],
  agua: [], 'coca-sin': ['zero'], 'fanta-sin': ['zero'], 'sprite-sin': ['zero'], 'pepsi-sin': ['zero'],
  'pollo-arroz-ensalada': ['pollo', 'arroz', 'tomate', 'cebolla'], 'porotos-riendas': ['porotos', 'fideos', 'zapallo', 'cebolla'], 'lentejas-caseras': ['lentejas', 'zanahoria', 'cebolla'], 'pasta-pollo': ['pollo', 'mayo'], 'panqueque-avena': ['avena', 'huevo'],
  'hamburguesa-casera': ['panpapa', 'molida', 'tomate', 'lechuga'], 'completo-italiano': ['pancompleto', 'vienesa', 'tomate', 'palta', 'mayo'], 'papas-mayo': ['papa', 'mayo'], lasana: ['pasta', 'molida', 'salsa', 'gauda'], 'sopa-pollo': ['pollo', 'fideos', 'zanahoria'],
  'cazuela-pollo': ['trutro', 'papa', 'zapallo', 'choclo', 'arroz'], 'cazuela-vacuno': ['posta', 'papa', 'zapallo', 'choclo', 'arroz'], 'pastel-choclo': ['choclo', 'molida', 'pollo', 'huevo', 'cebolla'], charquican: ['posta', 'papa', 'zapallo', 'cebolla']
};
export const BASICOS = [['pollo', '1,5 a 2 kg'], ['huevo', '1 bandeja'], ['atun', '4 latas'], ['arroz', '1 kg'], ['lechuga', '2 unidades'], ['tomate', '1 kg'], ['brocoli', '2 unidades'], ['palta', '3 o 4'], ['yogur', '7 potes'], ['zero', '1 pack']];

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
