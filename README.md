# MC103

PWA personal, mobile-first y sin conexión, para seguir peso, comida y entrenamiento hasta una fecha meta.
HTML, CSS y JavaScript puro: sin frameworks, npm ni compilación.

## Publicar

Settings → Pages → *Deploy from a branch* → rama `main`, carpeta `/ (root)`.
En cada publicación sube el número de `CACHE` en `sw.js` (`mc103-v12` → `mc103-v13`, y el mismo valor en `VERSION` de `app.js`); si no, los teléfonos siguen usando la versión guardada.

## Probar en local

```bash
python3 -m http.server 8000
```

Los módulos y el Service Worker no funcionan abriendo `index.html` como archivo.

## Privacidad

Los registros viven en `localStorage` (claves `mc103.*`) y las fotos en IndexedDB, solo en el dispositivo.
La única conexión externa es Open Food Facts, que recibe el texto o código que buscas y solo al presionar el botón; la política CSP bloquea el resto. El respaldo se exporta e importa desde Ajustes.
Los valores iniciales de `app.js` (peso, medidas, fechas) sí son parte del código: son visibles si el repositorio o la página son públicos.

## Archivos

- `motor.js`: fechas, persistencia, cálculos, fases y cumplimiento.
- `esquemas.js`: esferas, gráfico y piezas visuales.
- `recordatorios.js`: avisos en el calendario del teléfono (archivo .ics) y aviso de respaldo.
- `extras.js`: fotos privadas, plan rápido, ajuste suave, actividad extra, tendencia, medallas y lista de compras.
- `app.js`: vistas, acciones y buscador.
- `asistente.js`: asistente por reglas; responde con los datos del teléfono, sin internet.
- `data-workouts.js` / `data-foods.js`: contenido.
- `ejercicios/`: ilustraciones, dos posiciones por archivo. Si cambias una ya publicada, sube `IMAGENES` en `sw.js`.

Datos de productos: [Open Food Facts](https://world.openfoodfacts.org), licencia ODbL.
Ilustraciones: [Everkinetic](https://github.com/everkinetic/data), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es); recortadas, unidas en pares y pasadas a WebP. Las figuras de línea simple (plancha, bird dog, swing y otras) son propias. Toda la carpeta `ejercicios/` se comparte con esa misma licencia.
