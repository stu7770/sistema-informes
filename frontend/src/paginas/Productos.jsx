import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useSesion } from '../sesion.jsx';
import { escribirNumero, leerNumero, pesos, sinTildes } from '../utilidades.js';
import Campo from '../componentes/Campo.jsx';
import Dialogo, { Confirmar, Pie } from '../componentes/Dialogo.jsx';
import Foto from '../componentes/Foto.jsx';
import { useFormulario } from '../componentes/useFormulario.js';

const aPlural = t => (!t ? '' : /[aeiouáéó]$/i.test(t) ? t + 's' : /z$/i.test(t) ? t.slice(0, -1) + 'ces' : t + 'es');

// Achica la foto en el navegador: pesa poco y sirve cualquier imagen del celular.
async function achicar(archivo) {
  const img = new Image(), url = URL.createObjectURL(archivo);
  try {
    img.src = url;
    await img.decode();
    const k = Math.min(1, 320 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.86);
  } finally { URL.revokeObjectURL(url); }
}

const REGLAS = {
  nombre: v => (v.trim().length < 2 ? 'Escribe el nombre del producto.' : ''),
  precio: v => (leerNumero(v) > 0 && leerNumero(v) <= 1000000 ? '' : 'Escribe un precio mayor que 0 y de máximo 1.000.000. Por ejemplo: 260 o 10,50.'),
  unidad: v => (v.trim() ? '' : 'Escribe por qué unidad se paga, como paquete o caja.'),
  plural: v => (v.trim() ? '' : 'Escribe la unidad en plural, como paquetes o cajas.'),
};

function FormularioProducto({ producto, cerrar, alGuardar }) {
  const [foto, setFoto] = useState('');
  const f = useFormulario({ nombre: producto?.nombre ?? '', precio: escribirNumero(producto?.precio), unidad: producto?.unidad ?? '', plural: producto?.plural ?? '' }, REGLAS, async v => {
    const datos = { ...v, precio: leerNumero(v.precio), foto: foto || undefined };
    if (producto) await api.cambiarProducto(producto.id, datos); else await api.crearProducto(datos);
    alGuardar(producto ? 'Cambios guardados.' : 'Producto agregado.');
  });
  const precio = leerNumero(f.valores.precio);
  const unidad = f.campo('unidad');
  async function elegirFoto(e) {
    const archivo = e.target.files[0];
    f.setError({ campo: '', texto: '' });
    try { setFoto(archivo ? await achicar(archivo) : ''); } catch { setFoto(''); f.setError({ campo: '', texto: 'Ese archivo no se pudo abrir como foto. Prueba con un JPG o PNG.' }); }
  }
  return (
    <Dialogo titulo={producto ? 'Editar producto' : 'Agregar producto'} cerrar={cerrar}>
      <form noValidate onSubmit={f.alEnviar} className="mt-4.5">
        <Campo etiqueta="Nombre" name="nombre" maxLength="80" autoComplete="off" placeholder="Ej.: Recoger maxiesponja" {...f.campo('nombre')} />
        <Campo etiqueta="Precio en pesos" name="precio" inputMode="decimal" autoComplete="off" placeholder="Ej.: 260 o 10,50" {...f.campo('precio')} />
        <div className="grid grid-cols-2 gap-4">
          <Campo etiqueta="Se paga por cada" name="unidad" maxLength="30" autoComplete="off" placeholder="paquete" {...unidad} cambiar={v => {
            // Propone el plural, salvo que ya lo hayan escrito distinto.
            const propio = f.valores.plural && f.valores.plural !== aPlural(f.valores.unidad.trim());
            unidad.cambiar(v);
            if (!propio) f.setValores(a => ({ ...a, plural: aPlural(v.trim()) }));
          }} />
          <Campo etiqueta="En plural" name="plural" maxLength="30" autoComplete="off" placeholder="paquetes" {...f.campo('plural')} />
        </div>
        <p className="bg-fibra-clara px-4 py-3">{precio > 0 ? `Los trabajadores verán: ${pesos(precio)} por ${f.valores.unidad.trim() || '…'}` : 'Escribe el precio para ver cómo queda.'}</p>
        <div className="my-4 flex items-center gap-4">
          <Foto producto={{ nombre: f.valores.nombre, foto: foto || producto?.foto }} />
          <div className="min-w-0 flex-1"><label className="etiqueta" htmlFor="foto">Foto (opcional)</label>
            <input type="file" id="foto" accept="image/*" onChange={elegirFoto} className="w-full rounded-md border-[1.5px] border-borde p-1.5 text-[15px] file:mr-2.5 file:cursor-pointer file:rounded file:border-0 file:bg-lila file:px-3 file:py-1.5 file:font-medium file:text-violeta" /></div>
        </div>
        <p role="alert" className="font-medium text-rojo empty:hidden">{f.error}</p>
        <Pie>
          <button type="button" className="boton-claro" onClick={cerrar}>Cancelar</button>
          <button className="boton" disabled={f.ocupado}>Guardar producto</button>
        </Pie>
      </form>
    </Dialogo>
  );
}

export default function Productos() {
  const { avisar, fallo } = useSesion();
  const [productos, setProductos] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [editando, setEditando] = useState(null); // null: cerrado, {}: nuevo, producto: editar
  const [confirmar, setConfirmar] = useState(null);
  const cargar = useCallback(() => api.todosLosProductos().then(setProductos).catch(fallo), [fallo]);
  useEffect(() => { cargar(); }, [cargar]);

  const hacer = (accion, mensaje) => async () => {
    try { await accion(); avisar(mensaje); } catch (e) { fallo(e); }
    cargar();
  };
  const quitar = p => setConfirmar({ titulo: `¿Quitar ${p.nombre}?`, texto: 'Los trabajadores dejarán de verlo. Los informes ya enviados no cambian y puedes volver a mostrarlo cuando quieras.', accion: 'Quitar producto', hacer: hacer(() => api.mostrarProducto(p.id, false), `${p.nombre} ya no aparece para los trabajadores.`) });
  const eliminar = p => setConfirmar({ titulo: `¿Eliminar ${p.nombre}?`, texto: 'Se borra del todo y no se puede recuperar.', accion: 'Eliminar producto', hacer: hacer(() => api.eliminarProducto(p.id), 'Producto eliminado.') });

  const fila = p => (
    <div key={p.id} className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-x-5 gap-y-1 border-b border-linea px-1 py-3 min-[701px]:grid-cols-[72px_minmax(0,1fr)_190px_auto]">
      <Foto producto={p} className={`size-18 max-[700px]:row-span-3 max-[700px]:self-start ${p.activa ? '' : 'opacity-50'}`} />
      <h3 className="text-lg leading-tight font-semibold">{p.nombre}</h3>
      <p className="font-semibold">{pesos(p.precio)} <small className="text-[15px] font-normal text-suave">por {p.unidad}</small></p>
      <div className="flex gap-5.5 min-[701px]:justify-end">
        <button type="button" className="enlace" aria-label={`Editar ${p.nombre}`} onClick={() => setEditando(p)}>Editar</button>
        {p.activa && <button type="button" className="enlace text-rojo" aria-label={`Quitar ${p.nombre}`} onClick={() => quitar(p)}>Quitar</button>}
        {!p.activa && <button type="button" className="enlace" aria-label={`Volver a mostrar ${p.nombre}`} onClick={hacer(() => api.mostrarProducto(p.id, true), `${p.nombre} vuelve a estar disponible.`)}>Volver a mostrar</button>}
        {!p.activa && !p.usada && <button type="button" className="enlace text-rojo" aria-label={`Eliminar ${p.nombre}`} onClick={() => eliminar(p)}>Eliminar</button>}
      </div>
    </div>
  );
  const lista = (productos ?? []).filter(p => sinTildes(p.nombre).includes(sinTildes(buscar.trim())));
  const activos = lista.filter(p => p.activa), quitados = lista.filter(p => !p.activa);
  return (
    <main className="pagina">
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 tabIndex="-1">Productos</h1><button type="button" className="boton" onClick={() => setEditando({})}>Agregar producto</button></div>
      <p className="mt-2.5 max-w-[66ch] text-suave">Esto es lo que ven los trabajadores al crear un informe. Un precio nuevo vale desde que lo guardas; los informes ya enviados conservan el suyo.</p>
      <input type="search" className="campo mt-4.5 mb-2" aria-label="Buscar producto" placeholder="Buscar producto" value={buscar} onChange={e => setBuscar(e.target.value)} />
      {activos.map(fila)}
      {productos && !activos.length && <p className="py-7 text-suave">{buscar ? 'Ningún producto disponible tiene ese nombre.' : 'No hay productos disponibles. Agrega el primero para que los trabajadores puedan crear informes.'}</p>}
      {quitados.length > 0 && <><h2 className="mt-10">Quitados</h2><p className="mb-1 text-suave">Los trabajadores no los ven.</p>{quitados.map(fila)}</>}
      {editando && <FormularioProducto producto={editando.id ? editando : null} cerrar={() => setEditando(null)} alGuardar={t => { setEditando(null); avisar(t); cargar(); }} />}
      {confirmar && <Confirmar {...confirmar} cerrar={() => setConfirmar(null)} />}
    </main>
  );
}
