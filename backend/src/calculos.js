// Reglas de dinero y de fechas. No dependen de Express ni de la base de datos,
// por eso se pueden probar solas (tests/calculos.test.js).

const redondear = n => Math.round(n * 100) / 100;

// Si la tarea la hicieron varias personas, el valor se divide en partes iguales.
const calcularGanancia = (precio, cantidad, personas) => redondear((precio * cantidad) / personas);

const sumar = lineas => redondear(lineas.reduce((s, l) => s + l.subtotal, 0));

// Fecha y hora de Colombia, aunque el servidor esté en otro país.
function ahora(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}
const hoy = d => ahora(d).slice(0, 10);

module.exports = { redondear, calcularGanancia, sumar, ahora, hoy };
