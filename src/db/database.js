const sqlite3 = require('sqlite3').verbose();
const fs = require('node:fs');
const path = require('node:path');
let db;
function initDatabase(file = process.env.DB_FILE || './data/app.db') {
  return new Promise((resolve, reject) => {
    if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    db = new sqlite3.Database(file, async (err) => {
      if (err) return reject(err);
      db.configure('busyTimeout', 5000);
      try {
        await exec('PRAGMA foreign_keys = ON;');
        const version = await get('PRAGMA user_version');
        if (version.user_version > 1) throw new Error('Versión de base de datos no compatible');
        if (version.user_version === 0) {
          await exec('BEGIN IMMEDIATE;');
          try {
            await exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
            await exec('COMMIT;');
          } catch (error) { await exec('ROLLBACK;'); throw error; }
        }
        resolve();
      } catch (error) { db.close(() => reject(error)); }
    });
  });
}
function exec(sql) { return new Promise((resolve,reject)=>db.exec(sql,e=>e?reject(e):resolve())); }
function run(sql, params=[]) { return new Promise((resolve,reject)=>db.run(sql,params,function(e){e?reject(e):resolve({id:this.lastID,changes:this.changes});})); }
function get(sql, params=[]) { return new Promise((resolve,reject)=>db.get(sql,params,(e,row)=>e?reject(e):resolve(row))); }
function all(sql, params=[]) { return new Promise((resolve,reject)=>db.all(sql,params,(e,rows)=>e?reject(e):resolve(rows))); }
function closeDatabase() { return new Promise((resolve,reject)=>db.close(e=>e?reject(e):resolve())); }
module.exports = { initDatabase, run, get, all, closeDatabase };
