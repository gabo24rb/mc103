/* MC103 · Catálogo de alimentos.
   kcal; p/c/g = proteína, carbohidratos y grasas en gramos; sodio en mg.
   null = dato no informado (se omite en los totales, no se asume 0). */

export const FUENTES = { mcd: "McDonald's Chile" };

export const ALIMENTOS = [
  { id: 'mcd-doble-cuarto', fuente: 'mcd', nombre: 'Doble Cuarto de Libra con Queso', kcal: 845, p: 53, c: 38, g: 54, sodio: 1230 },
  { id: 'mcd-cuarto', fuente: 'mcd', nombre: 'Cuarto de Libra con Queso', kcal: 580, p: 32, c: 37, g: 33, sodio: 1040 },
  { id: 'mcd-papas-m', fuente: 'mcd', nombre: 'Papas Medianas', kcal: 339, p: 5, c: 38, g: 19, sodio: 250 },
  { id: 'mcd-fanta-zero-m', fuente: 'mcd', nombre: 'Fanta Zero mediana', kcal: 1, p: 0, c: null, g: null, sodio: null },
  { id: 'mcd-mcpollo-italiano', fuente: 'mcd', nombre: 'McPollo Italiano', kcal: 516, p: 20, c: 40, g: 30, sodio: 790 }
];

/* Atajos de combo. El sodio es la suma de los componentes con dato (sin la Fanta). */
export const COMBOS = [
  { id: 'combo-doble-cuarto', fuente: 'mcd', corto: 'Combo Doble', nombre: 'Combo Doble Cuarto + Papas M + Fanta Zero', kcal: 1185, p: 58, c: 76, g: 73, sodio: 1480, items: ['mcd-doble-cuarto', 'mcd-papas-m', 'mcd-fanta-zero-m'] },
  { id: 'combo-cuarto', fuente: 'mcd', corto: 'Combo Cuarto', nombre: 'Combo Cuarto de Libra + Papas M + Fanta Zero', kcal: 920, p: 37, c: 75, g: 52, sodio: 1290, items: ['mcd-cuarto', 'mcd-papas-m', 'mcd-fanta-zero-m'] }
];

export const COMIDAS = [
  { id: 'almuerzo', nombre: 'Almuerzo', opcional: false },
  { id: 'once', nombre: 'Once', opcional: false },
  { id: 'desayuno', nombre: 'Desayuno', opcional: true }
];
