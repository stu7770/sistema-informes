// npm run preparar: crea el archivo .env (si falta) y las tablas.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const env = path.join(__dirname, '..', '.env');
if (!fs.existsSync(env)) {
  const base = fs.readFileSync(env + '.example', 'utf8');
  fs.writeFileSync(env, base.replace(/^JWT_SECRETO=.*$/m, 'JWT_SECRETO=' + crypto.randomBytes(32).toString('hex')));
  console.log('Archivo .env creado.');
}
require('dotenv').config({ path: env });
const mysql = require('mysql2/promise');
const { datosConexion } = require('../src/bd');

(async () => {
  const con = await mysql.createConnection({ ...datosConexion(), multipleStatements: true });
  await con.query(fs.readFileSync(path.join(__dirname, '..', 'sql', 'crear.sql'), 'utf8'));
  await con.end();
  console.log('Base de datos "informes" lista.');
})().catch(e => {
  console.error('No se pudo preparar la base de datos:', e.code || e.message);
  console.error('Revisa que MySQL esté encendido en XAMPP y los datos BD_ del archivo .env.');
  process.exitCode = 1;
});
