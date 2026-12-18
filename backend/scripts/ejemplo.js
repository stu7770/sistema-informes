// npm run ejemplo: agrega tres personas inventadas con dos semanas de informes.
// Nadie puede ingresar con esas cuentas porque no tienen una contraseña válida.
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { crearPool } = require('../src/bd');
const { crearRepositorio } = require('../src/repositorio');
const { calcularGanancia, sumar, ahora, hoy } = require('../src/calculos');

const PERSONAS = [['1000001', 'Marcela Ríos'], ['1000002', 'Jhon Cardona'], ['1000003', 'Luz Dary Peña']];
const DIAS = [
  [['coser', 2400, 1], ['despicar', 3100, 1], ['recoger-x4', 60, 1]],
  [['recoger-maxiesponja', 190, 1], ['embolsar-malla-x2', 48, 2]],
  [['plegar-x1', 1800, 1], ['recoger-multiesponja-x1', 165, 1]],
  [['embolsar-malla-x2', 85, 1], ['coser', 900, 1]],
  [['recoger-x4', 240, 2], ['despicar', 4200, 1]],
];

(async () => {
  const pool = crearPool(), repo = crearRepositorio(pool);
  try {
    const productos = new Map((await repo.productos(true)).map(p => [p.id, p]));
    let n = 0;
    for (const [w, [cedula, nombre]] of PERSONAS.entries()) {
      if (await repo.usuarioPorCedula(cedula)) continue;
      const usuarioId = await repo.crearUsuario({ cedula, nombre, correo: 'persona@ejemplo.com', telefono: '3000000000', clave: 'sin-acceso', creadoEn: ahora() });
      const viejos = [];
      for (let d = 1; d <= 14; d++) {
        if ((d + w * 2) % 7 === 3) continue; // algún día sin informe
        const lineas = DIAS[(d + w * 2) % 5].filter(([id]) => productos.has(id)).map(([id, base, personas]) => {
          const p = productos.get(id), cantidad = Math.round(base * (1 + ((d * 3 + w * 5) % 7 - 3) / 25));
          return { tareaId: id, nombre: p.nombre, unidad: p.unidad, plural: p.plural, precio: p.precio, cantidad, personas, subtotal: calcularGanancia(p.precio, cantidad, personas) };
        });
        if (!lineas.length) continue;
        const total = sumar(lineas);
        const id = await repo.crearInforme({ usuarioId, fecha: hoy(new Date(Date.now() - d * 86400000)), total, momento: ahora(), lineas });
        if (d > 7) viejos.push({ id, total });
        n++;
      }
      if (viejos.length) await repo.cambiarEstado(viejos, 'pagado', { momento: ahora(), adminId: null }, () => {});
    }
    console.log(n ? `${n} informes de ejemplo agregados.` : 'Los datos de ejemplo ya estaban.');
  } finally { await pool.end(); }
})().catch(e => { console.error(e.code || e.message); process.exitCode = 1; });
