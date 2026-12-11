'use strict';
const API='http://127.0.0.1:3000/api/reglas';
const $=id=>document.getElementById(id);
const form=$('regla'), f=form.elements;
let editId=null, busy=false;
const targets={'020':['a','q','z'],'082':['a','b','2'],'100':['a','b','c','d','e','q','u'],'110':['a','b','e'],'111':['a','n','d','c','j'],'245':['a','b','c','n','p'],'260':['a','b','c'],'264':['a','b','c'],'490':['a','v'],'650':['a','x','y','z'],'830':['a','v']};
function msg(text,ok=true){const el=$('mensaje');el.hidden=false;el.className=ok?'ok':'error';el.textContent=text;}
async function request(path='',method='GET',body){const options={method};if(body!==undefined){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body);}
let res;try{res=await fetch(API+path,options);}catch{throw new Error('No se pudo conectar con el backend. Verifica el puerto 3000 y CORS.');}
const raw=await res.text();let data;try{data=raw?JSON.parse(raw):null;}catch{data=raw;}
if(!res.ok){const detail=typeof data==='string'?data:data?.message??data?.mensaje??data?.error??data;throw new Error(`HTTP ${res.status}: ${typeof detail==='string'?detail:JSON.stringify(detail)??res.statusText}`);}
return {data,status:res.status};}
function sync(){const literal=f.operacion.value==='reemplazar_literal';$('buscarBox').hidden=$('reemplazoBox').hidden=!literal;f.buscar.required=literal;if(!literal){f.buscar.value='';f.reemplazo.value='';}}
function reset(){editId=null;form.reset();sync();$('formTitle').textContent='Nueva regla';$('guardar').textContent='Guardar regla';$('cancelar').hidden=true;}
function edit(r){editId=r.id;for(const k of ['nombre','etiqueta','subcampo','operacion','buscar','reemplazo','descripcion']) f[k].value=r[k]??'';f.activa.checked=r.activa===true;$('formTitle').textContent=`Editar regla #${r.id}`;$('guardar').textContent='Actualizar regla';$('cancelar').hidden=false;sync();form.scrollIntoView({behavior:'smooth'});f.nombre.focus();}
function cell(tr,text){const td=document.createElement('td');td.textContent=String(text??'');tr.append(td);return td;}
function render(rows){const tbody=$('filas');tbody.replaceChildren();for(const r of rows){const tr=document.createElement('tr');cell(tr,r.id);cell(tr,r.nombre);cell(tr,`${r.etiqueta}$${r.subcampo}`);cell(tr,r.operacion);cell(tr,r.descripcion);cell(tr,r.activa?'Activa':'Inactiva');const td=cell(tr,'');const e=document.createElement('button');e.textContent='Editar';e.className='secondary';e.onclick=()=>edit(r);const d=document.createElement('button');d.textContent='Eliminar';d.className='danger';d.onclick=()=>remove(r);td.append(e,d);tbody.append(tr);}$('total').textContent=`(${rows.length})`;$('estado').textContent=rows.length?'Datos consultados mediante GET.':'No hay reglas registradas.';}
async function load(){ $('estado').textContent='Cargando…';try{const {data}=await request();if(!Array.isArray(data))throw new Error('La API no devolvió el arreglo esperado.');render(data);}catch(e){$('estado').textContent='No se pudo actualizar el listado.';msg(e.message,false);}}
async function remove(r){if(busy||!confirm(`¿Eliminar la regla ${r.nombre}?`))return;busy=true;try{const {status}=await request('/'+encodeURIComponent(r.id),'DELETE');if(editId===r.id)reset();msg(`HTTP ${status}: regla eliminada.`);await load();}catch(e){msg(e.message,false);}finally{busy=false;}}
form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const body={nombre:f.nombre.value.trim(),etiqueta:f.etiqueta.value,subcampo:f.subcampo.value.trim(),operacion:f.operacion.value,buscar:f.buscar.value,reemplazo:f.reemplazo.value,descripcion:f.descripcion.value.trim(),activa:f.activa.checked};if(!body.nombre||!body.descripcion||!targets[body.etiqueta]?.includes(body.subcampo)||(body.operacion==='reemplazar_literal'&&!body.buscar.trim())){msg('Completa los campos obligatorios y verifica los formatos.',false);return;}
busy=true;$('guardar').disabled=true;const id=editId;try{const {status}=await request(id===null?'':'/'+encodeURIComponent(id),id===null?'POST':'PUT',body);reset();msg(`HTTP ${status}: regla ${id===null?'creada':'actualizada'} correctamente.`);await load();}catch(err){msg(err.message,false);}finally{busy=false;$('guardar').disabled=false;}});
f.operacion.addEventListener('change',sync);$('cancelar').onclick=reset;$('recargar').onclick=load;reset();load();
