const redondear = n => Math.round(n * 100) / 100;
export const pesos = n => '$\u00a0' + n.toLocaleString('es-CO', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
export const numero = n => n.toLocaleString('es-CO', { maximumFractionDigits: 2 });
export const cuenta = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const mayus = t => t[0].toUpperCase() + t.slice(1);
export const sinTildes = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Sirve para mostrar la cuenta mientras se escribe. La que vale es la del servidor.
export const calcularGanancia = (precio, cantidad, personas) => redondear((precio * cantidad) / personas);
export const total = (lista, campo = 'total') => redondear(lista.reduce((s, x) => s + x[campo], 0));
export const pendientes = lista => lista.filter(i => i.estado === 'pendiente');
export const restar = (a, b) => redondear(a - b);

// Entiende números como se escriben en Colombia: 1.500 es mil quinientos y 10,5 es diez y medio.
export function leerNumero(t) {
  t = String(t).replace(/[\s$]/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d*)?$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? redondear(Number(t)) : NaN;
}
export const escribirNumero = n => (n ? String(n).replace('.', ',') : '');

// Fechas locales como AAAA-MM-DD (toISOString usaría la hora de Londres).
export const fechaISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hoy = () => fechaISO(new Date());
const aFecha = iso => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
export const fechaLarga = iso => mayus(aFecha(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }));
export const fechaCorta = iso => `${aFecha(iso).toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '')} ${aFecha(iso).getDate()}/${aFecha(iso).getMonth() + 1}`;
export const nombreMes = mes => mayus(aFecha(mes + '-01').toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }));

// Las mismas reglas que revisa el servidor, para avisar antes de enviar.
export const reglas = {
  nombre: v => (v.trim().length < 3 ? 'Escribe tu nombre completo.' : ''),
  cedula: v => (/^\d{6,10}$/.test(v) ? '' : 'La cédula debe tener entre 6 y 10 números, sin puntos.'),
  correo: v => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Escribe un correo válido, como nombre@correo.com.'),
  telefono: v => (/^\d{7,10}$/.test(v) ? '' : 'El teléfono debe tener entre 7 y 10 números.'),
  clave: v => (v.length < 8 ? 'La contraseña debe tener mínimo 8 caracteres.' : ''),
};
export const soloNumeros = v => v.replace(/[\s.\-]/g, '');
