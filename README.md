# Sistema de gestión de reglas de limpieza y normalización bibliográfica MARC21

Ricardo Herrera Calero · Ingeniería de Software III · Sesiones 6 y 11.

Este avance administra reglas del proyecto de limpieza de registros MARC21 trabajado con Python, PyMARC, MarcEdit y OpenRefine. La entidad `regla` indica el campo/subcampo, la operación propuesta y si está activa. El CRUD funciona; aún no ejecuta limpieza sobre archivos, importa MARC, reconcilia autoridades, convierte a BIBFRAME ni se conecta a FOLIO.

## Instalación y ejecución (Windows / PowerShell)

Requisitos: Git, Node.js 22 o superior con npm y Python 3. Si se clona el repositorio privado, se requiere acceso autorizado.

```powershell
git clone https://github.com/rherrerac-collab/limpieza-bibliografica-marc21.git
cd limpieza-bibliografica-marc21
```

Si se dispone del proyecto descomprimido, abrir directamente `backend-limpieza` (la carpeta que contiene `package.json`). Desde la raíz, en la **primera terminal**:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd install
npm.cmd start
```

El archivo `.env.example` define PORT=3000 y DB_FILE=./data/app.db. La base SQLite local se inicializa al arrancar el backend mediante `src/db/schema.sql`. No se necesita un servidor SQL independiente. El repositorio no incluye `.env`, `node_modules` ni `data/app.db`; la base nueva estará vacía. Los datos locales se conservan entre reinicios.

Backend: http://127.0.0.1:3000/api/reglas. Mantener esta terminal abierta. En otros sistemas se pueden usar `npm install` y `npm start`.

## Actividad 11: frontend integrado

Abrir una **segunda terminal** desde la raíz del proyecto y ejecutar:

```powershell
cd frontend-marc21
python -m http.server 5500 --bind 127.0.0.1
```

Si Python se invoca mediante `py`, usar `py -m http.server 5500 --bind 127.0.0.1`. Abrir http://127.0.0.1:5500 en el navegador. Mantener ambas terminales abiertas. No abrir `index.html` directamente como archivo local. Para detener cada servidor, usar Ctrl+C en su terminal.

El middleware CORS permite los orígenes locales `http://127.0.0.1:5500` y `http://localhost:5500`. Si se cambian los puertos, ajustar también la configuración de CORS y la URL de la API en el frontend cuando corresponda.

La interfaz usa Fetch y peticiones asíncronas GET, POST, PUT y DELETE. Valida campos, catálogo y búsqueda literal; presenta mensajes HTTP y confirma eliminaciones.

### Demostración funcional

1. Consultar el listado de reglas.
2. Crear una regla de prueba con nombre único, etiqueta 650, subcampo a, operación `compactar_espacios` y descripción. Comprobar el nuevo registro.
3. Editar el nombre o estado de la misma regla y guardar. Comprobar HTTP 200.
4. Intentar enviar un formulario vacío y una regla con nombre duplicado. El formulario bloquea campos obligatorios y el backend rechaza duplicados con HTTP 400.
5. Eliminar únicamente la regla de prueba. Comprobar HTTP 204 y el listado actualizado.
6. Detener y reiniciar el backend sin detener el frontend. Recargar la interfaz y verificar que las reglas restantes persisten y que la eliminada no reaparece.
7. Consultar `/api/reglas/999999` para comprobar la respuesta ante un registro inexistente, si ese ID no está registrado.

Para consultar SQLite directamente, desde la raíz:

```powershell
python -c "import sqlite3; print(sqlite3.connect('data/app.db').execute('SELECT id,nombre,activa FROM reglas').fetchall())"
```

Las pruebas manuales de integración del 10 de diciembre de 2026 mostraron creación, consulta, actualización HTTP 200, eliminación HTTP 204, rechazo de duplicados HTTP 400, validación de campos vacíos, mensaje de registro inexistente, manejo de desconexión y recuperación de las reglas tras reiniciar el backend. Las capturas se conservan localmente como evidencia.

## Arquitectura por capas

- `src/app.js`: Express, JSON, CORS, errores, arranque y cierre.
- `src/routes/reglas.routes.js`: métodos y rutas.
- `src/controllers/reglas.controller.js`: entrada/salida HTTP.
- `src/services/reglas.service.js`: validaciones, catálogo, duplicados y existencia.
- `src/repositories/reglas.repository.js`: SQL parametrizado y booleanos.
- `src/db/database.js`: conexión centralizada y migración versionada.
- `src/db/schema.sql`: tabla y restricciones.
- `data/app.db`: base persistente local.
- `tests/api.test.js`: prueba HTTP con SQLite temporal.
- `evidencias/`: resultados de ejecución conservados localmente, no incluidos en el repositorio inicial.
- `ejemplos/`: cuerpos JSON para las solicitudes.

Dependencias: rutas → controladores → servicios → repositorios → SQLite. Los controladores no contienen SQL y los repositorios no responden HTTP.

## Endpoints

| Método | Ruta | Respuesta |
|---|---|---|
| GET | /api/reglas | 200 y arreglo JSON |
| GET | /api/reglas/:id | 200 o 404 |
| POST | /api/reglas | 201 o 400 |
| PUT | /api/reglas/:id | 200, 400 o 404 |
| DELETE | /api/reglas/:id | 204 sin cuerpo o 404 |

PUT reemplaza la configuración completa. Requiere nombre, etiqueta, subcampo, operacion y descripcion. No hay PATCH. Los opcionales omitidos vuelven a sus valores predeterminados: buscar/reemplazo vacíos y activa=true. ID inválido: 400. PUT con cuerpo válido e ID inexistente: 404; el cuerpo se valida primero. Error interno: 500 sin detalles SQL. Cuerpo mayor a 32 KB: 413.

## Validaciones de negocio

- nombre: texto no vacío, máximo 100 caracteres; único con NOCASE de SQLite (insensibilidad a mayúsculas ASCII).
- descripcion: texto no vacío, máximo 500 caracteres.
- etiqueta/subcampo: cadenas compatibles con el catálogo cerrado. Conservar ceros iniciales.
- operacion: recortar_espacios, compactar_espacios o reemplazar_literal.
- buscar/reemplazo: texto hasta 500 caracteres. Solo reemplazar_literal admite valores no vacíos; buscar debe contener texto no blanco. Reemplazo vacío representa una futura eliminación literal.
- activa: booleano JSON, no texto; se almacena como 0/1 y se devuelve como true/false.
- Se rechazan campos desconocidos, cuerpos que no sean objetos y JSON mal formado.

Catálogo del prototipo: 020 (a,q,z), 082 (a,b,2), 100 (a,b,c,d,e,q,u), 110 (a,b,e), 111 (a,n,d,c,j), 245 (a,b,c,n,p), 260/264 (a,b,c), 490 (a,v), 650 (a,x,y,z), 830 (a,v). No es una validación integral MARC21. LDR y 008 quedan fuera por su tratamiento posicional. Una configuración activa no aplica cambios automáticamente.

## Demostración cURL

Con el servidor activo, ejecutar desde la raíz del proyecto. En PowerShell usar `curl.exe` en vez de `curl`. Se usan archivos JSON para evitar conflictos de comillas y del signo de subcampo.

Creación exitosa: 201 Created, JSON y encabezado Location.

```sh
curl -i -X POST http://127.0.0.1:3000/api/reglas -H "Content-Type: application/json" --data-binary @ejemplos/regla_valida.json
```

Datos incompletos: 400 Bad Request.

```sh
curl -i -X POST http://127.0.0.1:3000/api/reglas -H "Content-Type: application/json" --data-binary @ejemplos/regla_invalida.json
```

ID inexistente en la base de demostración: 404 Not Found.

```sh
curl -i http://127.0.0.1:3000/api/reglas/999999
```

Completar CRUD: sustituir 1 por el ID devuelto en la creación.

```sh
curl -i http://127.0.0.1:3000/api/reglas
curl -i http://127.0.0.1:3000/api/reglas/1
curl -i -X PUT http://127.0.0.1:3000/api/reglas/1 -H "Content-Type: application/json" --data-binary @ejemplos/regla_actualizada.json
curl -i -X DELETE http://127.0.0.1:3000/api/reglas/1
```

Repetir POST sin eliminar la regla genera 400 por duplicado. En Postman seleccionar método, URL y Body → raw → JSON; copiar el contenido de los archivos de ejemplos.

## Pruebas y evidencia

```powershell
npm.cmd test
```

La suite contempla 21 escenarios HTTP con puerto libre y base temporal; no se modifica data/app.db. Incluyen CRUD, datos incorrectos, duplicados, JSON mal formado, no inserción de solicitudes inválidas y persistencia tras cerrar/reabrir la conexión y el servidor.

Archivos de evidencia del avance anterior, conservados localmente:

- evidencias/resultados.json: solicitudes, respuestas y códigos comprobados.
- evidencias/pruebas.txt: salida de npm test.
- evidencias/curl.txt: tres escenarios ejecutados con cURL sobre una base temporal.

## Próximo avance

Integrar Python/PyMARC mediante una interfaz definida, conservar originales, generar propuestas, aprobar casos ambiguos y exportar MRK/MRC con bitácoras. Incorporar usuarios y autorización antes de compartir el servicio. Este prototipo integra frontend y backend locales, pero todavía no cuenta con autenticación; no es un despliegue de producción. No ejecuta código ni expresiones regulares enviados por los clientes.
