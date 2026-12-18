// npm run admin -- 1020304050: vuelve administrador a alguien que ya creó su perfil.
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { crearPool } = require('../src/bd');
const { crearRepositorio } = require('../src/repositorio');

(async () => {
  const cedula = process.argv[2];
  if (!cedula) throw new Error('Escribe la cédula. Ejemplo: npm run admin -- 1020304050');
  const pool = crearPool();
  try {
    const n = await crearRepositorio(pool).cambiarRol(cedula, 'admin');
    console.log(n ? `Listo: ${cedula} es administrador. Recarga la página.` : 'Nadie tiene esa cédula. Crea primero el perfil en la página.');
  } finally { await pool.end(); }
})().catch(e => { console.error(e.code || e.message); process.exitCode = 1; });
