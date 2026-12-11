# Actividad 11 – Frontend MARC21

Este frontend consume la API REST del backend de limpieza bibliográfica anterior. No reemplaza ni contiene el backend.

1. En la raíz del backend (carpeta con package.json), ejecutar `npm install`, verificar CORS en `src/app.js` y ejecutar `npm start`.
2. Verificar `http://127.0.0.1:3000/api/reglas` en el navegador. Debe devolver un arreglo JSON.
3. Abrir otra terminal en esta carpeta y ejecutar `python -m http.server 5500 --bind 127.0.0.1` (en Windows también `py -m http.server 5500 --bind 127.0.0.1`).
4. Abrir `http://127.0.0.1:5500` y mantener ambas terminales abiertas.
5. Crear una regla con etiqueta 245, subcampo a, recortar_espacios, nombre y descripción. Editar la descripción, recargar y eliminar. Verificar el listado y las respuestas HTTP 201, 200 y 204.

El navegador valida campos requeridos y formatos; el backend valida las combinaciones permitidas y los duplicados. CORS debe admitir el origen http://127.0.0.1:5500. No se modifican registros MARC reales. Para evidenciar persistencia, consultar la tabla de reglas en data/app.db con un visor SQLite antes y después de los cambios.
