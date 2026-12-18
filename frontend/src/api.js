// Única puerta de salida hacia el servidor. Todas las pantallas usan estas funciones.
const CLAVE = 'informes-token';
const BASE = (import.meta.env?.VITE_API_URL ?? '') + '/api';
let token = null;
try { token = sessionStorage.getItem(CLAVE); } catch { /* queda en memoria */ }

export const hayToken = () => Boolean(token);
export function guardarToken(t) {
  token = t;
  try { t ? sessionStorage.setItem(CLAVE, t) : sessionStorage.removeItem(CLAVE); } catch { /* queda en memoria */ }
}

async function pedir(metodo, ruta, datos) {
  let r;
  try {
    r = await fetch(BASE + ruta, {
      method: metodo,
      headers: { ...(datos && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
      body: datos && JSON.stringify(datos),
    });
  } catch {
    throw new Error('No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.');
  }
  if (r.status === 204) return null;
  const cuerpo = await r.json().catch(() => null);
  if (!r.ok || cuerpo === null) {
    throw Object.assign(new Error(cuerpo?.error ?? 'El servidor no respondió. Revisa que la API esté encendida.'), { codigo: r.status });
  }
  return cuerpo;
}

export const api = {
  registrar: d => pedir('POST', '/auth/registro', d),
  ingresar: d => pedir('POST', '/auth/ingreso', d),
  perfil: () => pedir('GET', '/perfil'),
  guardarPerfil: d => pedir('PUT', '/perfil', d),

  productos: () => pedir('GET', '/productos'),
  todosLosProductos: () => pedir('GET', '/productos/todos'),
  crearProducto: d => pedir('POST', '/productos', d),
  cambiarProducto: (id, d) => pedir('PUT', '/productos/' + encodeURIComponent(id), d),
  mostrarProducto: (id, activa) => pedir('PATCH', '/productos/' + encodeURIComponent(id), { activa }),
  eliminarProducto: id => pedir('DELETE', '/productos/' + encodeURIComponent(id)),

  misInformes: () => pedir('GET', '/informes'),
  informesEntre: (desde, hasta) => pedir('GET', `/informes?desde=${desde}&hasta=${hasta}`),
  crearInforme: d => pedir('POST', '/informes', d),
  cambiarInforme: (id, d) => pedir('PUT', '/informes/' + id, d),
  eliminarInforme: id => pedir('DELETE', '/informes/' + id),
  cambiarEstado: (informes, estado) => pedir('PATCH', '/informes/estado', { estado, informes: informes.map(i => ({ id: i.id, total: i.total })) }),
};
