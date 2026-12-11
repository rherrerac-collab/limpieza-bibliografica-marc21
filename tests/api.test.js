const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {once} = require('node:events');
const app = require('../src/app');
const db = require('../src/db/database');
test('CRUD HTTP, validaciones y persistencia SQLite', async () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'marc-api-'));
  const file=path.join(dir,'test.db');
  await db.initDatabase(file);
  let server=app.listen(0,'127.0.0.1'); await once(server,'listening');
  let base=`http://127.0.0.1:${server.address().port}/api/reglas`;
  const evidence=[];
  async function check(label,method,suffix,body,status) {
    const options={method,headers:{'Content-Type':'application/json'}};
    if(body!==undefined) options.body=typeof body==='string'?body:JSON.stringify(body);
    const response=await fetch(base+suffix,options);
    const text=await response.text();
    assert.equal(response.status,status,label+': '+text);
    evidence.push({escenario:label,metodo:method,ruta:'/api/reglas'+suffix,esperado:status,obtenido:response.status,respuesta:text?JSON.parse(text):null});
    return text?JSON.parse(text):null;
  }
  const valid=JSON.parse(fs.readFileSync(path.join(__dirname,'../ejemplos/regla_valida.json'),'utf8'));
  try {
    assert.deepEqual(await check('Listado vacío','GET','',undefined,200),[]);
    const created=await check('Creación válida','POST','',valid,201); const id=created.id;
    assert.equal(typeof created.activa,'boolean');
    await check('Datos incompletos','POST','',{nombre:'Incompleta'},400);
    await check('ID inexistente','GET','/999999',undefined,404);
    await check('Consulta creada','GET',`/${id}`,undefined,200);
    await check('Nombre duplicado','POST','',valid,400);
    await check('Etiqueta fuera de catálogo','POST','',{...valid,nombre:'Otra',etiqueta:'999'},400);
    await check('Subcampo inválido','POST','',{...valid,nombre:'Otra',subcampo:'9'},400);
    await check('Booleano incorrecto','POST','',{...valid,nombre:'Otra',activa:'false'},400);
    await check('ID inválido','GET','/abc',undefined,400);
    await check('JSON mal formado','POST','','{"nombre":',400);
    await check('Campo inesperado','POST','',{...valid,id:500},400);
    await check('Reemplazo sin búsqueda','POST','',{...valid,nombre:'Otra',operacion:'reemplazar_literal'},400);
    const updated=await check('Actualización completa','PUT',`/${id}`,{...valid,activa:false},200);
    assert.equal(updated.activa,false);
    await check('Actualización incompleta','PUT',`/${id}`,{activa:true},400);
    await check('Actualizar inexistente','PUT','/999999',valid,404);
    assert.equal((await check('Listado sin inserciones inválidas','GET','',undefined,200)).length,1);
    await new Promise(resolve=>server.close(resolve)); await db.closeDatabase();
    await db.initDatabase(file);
    server=app.listen(0,'127.0.0.1'); await once(server,'listening');
    base=`http://127.0.0.1:${server.address().port}/api/reglas`;
    const persisted=await check('Persistencia tras cerrar y reabrir','GET',`/${id}`,undefined,200);
    assert.equal(persisted.activa,false);
    await check('Eliminar existente','DELETE',`/${id}`,undefined,204);
    await check('Eliminar inexistente','DELETE',`/${id}`,undefined,404);
    assert.deepEqual(await check('Listado final vacío','GET','',undefined,200),[]);
    fs.mkdirSync(path.join(__dirname,'../evidencias'),{recursive:true});
    fs.writeFileSync(path.join(__dirname,'../evidencias/resultados.json'),JSON.stringify({fecha:new Date().toISOString(),node:process.version,total:evidence.length,casos:evidence},null,2));
    console.log(`${evidence.length} escenarios HTTP verificados. Evidencias en evidencias/resultados.json`);
  } finally {
    await new Promise(resolve=>server.close(resolve)); await db.closeDatabase(); fs.rmSync(dir,{recursive:true,force:true});
  }
});
