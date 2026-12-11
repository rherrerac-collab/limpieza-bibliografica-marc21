CREATE TABLE IF NOT EXISTS reglas (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 nombre TEXT NOT NULL UNIQUE COLLATE NOCASE,
 etiqueta TEXT NOT NULL CHECK(length(etiqueta)=3),
 subcampo TEXT NOT NULL CHECK(length(subcampo)=1),
 operacion TEXT NOT NULL CHECK(operacion IN ('recortar_espacios','compactar_espacios','reemplazar_literal')),
 buscar TEXT NOT NULL DEFAULT '',
 reemplazo TEXT NOT NULL DEFAULT '',
 descripcion TEXT NOT NULL,
 activa INTEGER NOT NULL DEFAULT 1 CHECK(activa IN (0,1)),
 creada_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 actualizada_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
PRAGMA user_version = 1;
