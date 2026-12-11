const db = require('../db/database');
const columns = ['nombre','etiqueta','subcampo','operacion','buscar','reemplazo','descripcion','activa'];
const map = row => row ? {...row, activa: Boolean(row.activa)} : undefined;
const values = r => columns.map(c => c === 'activa' ? Number(r[c]) : r[c]);
exports.list = async () => (await db.all('SELECT * FROM reglas ORDER BY id')).map(map);
exports.find = async id => map(await db.get('SELECT * FROM reglas WHERE id = ?', [id]));
exports.findByName = async name => map(await db.get('SELECT * FROM reglas WHERE nombre = ? COLLATE NOCASE', [name]));
exports.create = async r => {
  const result = await db.run('INSERT INTO reglas (nombre,etiqueta,subcampo,operacion,buscar,reemplazo,descripcion,activa) VALUES (?,?,?,?,?,?,?,?)',values(r));
  return exports.find(result.id);
};
exports.update = async (id,r) => {
  const result = await db.run("UPDATE reglas SET nombre=?,etiqueta=?,subcampo=?,operacion=?,buscar=?,reemplazo=?,descripcion=?,activa=?,actualizada_en=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?",[...values(r),id]);
  return result.changes ? exports.find(id) : undefined;
};
exports.remove = async id => (await db.run('DELETE FROM reglas WHERE id=?',[id])).changes;
