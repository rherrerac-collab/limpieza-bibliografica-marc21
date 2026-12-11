const repo = require('../repositories/reglas.repository');
function fail(status,message) { const e = new Error(message); e.status = status; throw e; }
function idValue(value) {
  if (!/^[1-9][0-9]*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) fail(400,'El ID debe ser un entero positivo válido');
  return Number(value);
}
// Catálogo acotado del prototipo. No pretende validar todo MARC21.
const targets = {'020':['a','q','z'],'082':['a','b','2'],'100':['a','b','c','d','e','q','u'],
 '110':['a','b','e'],'111':['a','n','d','c','j'],'245':['a','b','c','n','p'],
 '260':['a','b','c'],'264':['a','b','c'],'490':['a','v'],'650':['a','x','y','z'],'830':['a','v']};
function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400,'Se requiere un objeto JSON');
  const allowed = ['nombre','etiqueta','subcampo','operacion','buscar','reemplazo','descripcion','activa'];
  if (Object.keys(body).some(k=>!allowed.includes(k))) fail(400,'El cuerpo contiene campos no permitidos');
  const r = {...body};
  for (const [key,max] of [['nombre',100],['descripcion',500],['etiqueta',3],['subcampo',1],['operacion',40]]) {
    if (typeof r[key] !== 'string' || !r[key].trim() || r[key].length > max) fail(400,`El campo ${key} es obligatorio y admite hasta ${max} caracteres`);
    r[key]=r[key].trim();
  }
  if (!targets[r.etiqueta]?.includes(r.subcampo)) fail(400,'Etiqueta o subcampo fuera del catálogo del prototipo');
  if (!['recortar_espacios','compactar_espacios','reemplazar_literal'].includes(r.operacion)) fail(400,'Operación no permitida');
  for (const key of ['buscar','reemplazo']) {
    r[key] = r[key] ?? '';
    if (typeof r[key] !== 'string' || r[key].length > 500) fail(400,`${key} debe ser texto de hasta 500 caracteres`);
  }
  if (r.operacion === 'reemplazar_literal' && !r.buscar.trim()) fail(400,'La operación reemplazar_literal requiere un texto de búsqueda');
  if (r.operacion !== 'reemplazar_literal' && (r.buscar !== '' || r.reemplazo !== '')) fail(400,'Solo reemplazar_literal admite buscar y reemplazo');
  r.activa = r.activa ?? true;
  if (typeof r.activa !== 'boolean') fail(400,'activa debe ser true o false');
  return r;
}
async function unique(r,id) {
  const existing = await repo.findByName(r.nombre);
  if (existing && existing.id !== id) fail(400,'Ya existe una regla con ese nombre');
}
async function write(operation) {
  try { return await operation(); }
  catch(e) { if(e.code === 'SQLITE_CONSTRAINT' && e.message.includes('reglas.nombre')) fail(400,'Ya existe una regla con ese nombre'); throw e; }
}
exports.list = () => repo.list();
exports.find = async raw => {
  const record = await repo.find(idValue(raw));
  if (!record) fail(404,'Regla no encontrada');
  return record;
};
exports.create = async body => { const r=validate(body); await unique(r); return write(()=>repo.create(r)); };
exports.update = async (raw,body) => {
  const id=idValue(raw), r=validate(body);
  await exports.find(id); await unique(r,id);
  const result=await write(()=>repo.update(id,r));
  if (!result) fail(404,'Regla no encontrada');
  return result;
};
exports.remove = async raw => { if (!await repo.remove(idValue(raw))) fail(404,'Regla no encontrada'); };
