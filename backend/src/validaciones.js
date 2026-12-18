// Revisa todo lo que llega del navegador. Si algo está mal, responde 400.
const { ErrorApi } = require('./errores');
const { redondear, hoy } = require('./calculos');

const texto = v => (typeof v === 'string' ? v.trim() : '');
const largo = t => [...t].length;
const malo = mensaje => { throw new ErrorApi(400, mensaje); };

function contacto(d = {}) {
  const r = { nombre: texto(d.nombre), correo: texto(d.correo), telefono: texto(d.telefono) };
  if (largo(r.nombre) < 3 || largo(r.nombre) > 100) malo('Escribe tu nombre completo.');
  if (r.correo.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.correo)) malo('Escribe un correo válido, como nombre@correo.com.');
  if (!/^\d{7,10}$/.test(r.telefono)) malo('El teléfono debe tener entre 7 y 10 números.');
  return r;
}

function cedula(v) {
  if (!/^\d{6,10}$/.test(texto(v))) malo('La cédula debe tener entre 6 y 10 números, sin puntos.');
  return texto(v);
}

function clave(v) {
  if (typeof v !== 'string' || largo(v) < 8) malo('La contraseña debe tener mínimo 8 caracteres.');
  if (Buffer.byteLength(v) > 72) malo('La contraseña es demasiado larga. Usa máximo 72 caracteres.');
  return v;
}

function fecha(v) {
  const d = /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + 'T00:00:00Z') : null;
  if (!d || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) malo('La fecha no es válida.');
  return v;
}

function fechaTrabajada(v) {
  if (fecha(v) > hoy()) malo('Elige una fecha de hoy o anterior.');
  return v;
}

function producto(d = {}) {
  const r = { nombre: texto(d.nombre), precio: d.precio, unidad: texto(d.unidad), plural: texto(d.plural) };
  if (largo(r.nombre) < 2 || largo(r.nombre) > 80) malo('Escribe el nombre del producto, de 2 a 80 letras.');
  if (typeof r.precio !== 'number' || !(redondear(r.precio) > 0) || r.precio > 1000000) malo('Escribe un precio mayor que 0 y de máximo 1.000.000.');
  if (!r.unidad || largo(r.unidad) > 30 || !r.plural || largo(r.plural) > 30) malo('Escribe por qué unidad se paga, en singular y en plural.');
  r.precio = redondear(r.precio);
  return r;
}

function lineas(v) {
  if (!Array.isArray(v) || !v.length) malo('Escribe la cantidad de al menos una tarea.');
  const vistas = new Set();
  return v.map(l => {
    const cantidad = typeof l?.cantidad === 'number' ? redondear(l.cantidad) : 0;
    const bien = typeof l?.tareaId === 'string' && !vistas.has(l.tareaId)
      && cantidad > 0 && cantidad <= 1000000
      && Number.isInteger(l.personas) && l.personas >= 1 && l.personas <= 99;
    if (!bien) malo('Revisa las cantidades del informe.');
    vistas.add(l.tareaId);
    return { tareaId: l.tareaId, cantidad, personas: l.personas };
  });
}

function id(v) {
  if (!/^\d{1,9}$/.test(String(v))) throw new ErrorApi(404, 'Ese informe no existe.');
  return Number(v);
}

module.exports = { texto, contacto, cedula, clave, fecha, fechaTrabajada, producto, lineas, id };
