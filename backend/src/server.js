const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { crearApp } = require('./app');
const { crearPool } = require('./bd');
const { crearRepositorio } = require('./repositorio');

if (!process.env.JWT_SECRETO) {
  console.error('Falta el archivo .env. Ejecuta primero: npm run preparar');
  process.exit(1);
}

const puerto = Number(process.env.PUERTO || 3000);
const app = crearApp({
  repo: crearRepositorio(crearPool()),
  secreto: process.env.JWT_SECRETO,
  origenes: (process.env.ORIGENES || '').split(',').map(o => o.trim()).filter(Boolean),
});
app.listen(puerto, () => console.log(`API lista en http://localhost:${puerto}/api/salud`));
