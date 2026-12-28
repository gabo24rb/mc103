# MC103

PWA personal, mobile-first y sin conexión, para seguir peso, comida y entrenamiento hasta una fecha meta.
HTML, CSS y JavaScript puro: sin frameworks, npm ni compilación.

## Publicar

Settings → Pages → *Deploy from a branch* → rama `main`, carpeta `/ (root)`.
En cada publicación sube `VERSION` en `sw.js`; si no, los teléfonos siguen usando la versión guardada.

## Probar en local

```bash
python3 -m http.server 8000
```

Los módulos y el Service Worker no funcionan abriendo `index.html` como archivo.

## Privacidad

Los registros viven en `localStorage` (claves `mc103.*`) y las fotos en IndexedDB, solo en el dispositivo.
La política CSP bloquea cualquier envío a otros dominios. El respaldo se exporta e importa desde Ajustes.
Los valores iniciales de `app.js` (peso, medidas, fechas) sí son parte del código: son visibles si el repositorio o la página son públicos.
