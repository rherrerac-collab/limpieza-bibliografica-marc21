require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const {initDatabase, closeDatabase} = require('./db/database');
const app = express();
app.use(cors({origin: ['http://127.0.0.1:5500', 'http://localhost:5500']})); // Frontend local, actividad 11.
app.use(express.json({limit: '32kb'}));
app.use('/api/reglas',require('./routes/reglas.routes'));
app.use((req,res)=>res.status(404).json({error:'Ruta no encontrada'}));
app.use((err,req,res,next)=>{
  if (err.type === 'entity.parse.failed') return res.status(400).json({error:'JSON mal formado'});
  if (err.type === 'entity.too.large') return res.status(413).json({error:'El cuerpo supera 32 KB'});
  const status=err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({error:status === 500 ? 'Error interno del servidor' : err.message});
});
if (require.main === module) {
  initDatabase().then(()=>{
    const server=app.listen(Number(process.env.PORT || 3000),'127.0.0.1',()=>console.log(`API disponible en http://127.0.0.1:${process.env.PORT || 3000}`));
    server.on('error',async e=>{console.error(e.message); await closeDatabase(); process.exitCode=1;});
    for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(async()=>{await closeDatabase(); process.exit(0);}));
  }).catch(e=>{console.error('No se pudo iniciar SQLite:',e.message); process.exitCode=1;});
}
module.exports=app;
