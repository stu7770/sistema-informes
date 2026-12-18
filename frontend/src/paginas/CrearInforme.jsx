import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { irA, useSesion } from '../sesion.jsx';
import { calcularGanancia, escribirNumero, fechaLarga, hoy, leerNumero, mayus, pesos, sinTildes, total } from '../utilidades.js';
import Foto from '../componentes/Foto.jsx';
import { LineasTirilla, TotalTirilla } from '../componentes/Tirilla.jsx';

// Lo que se va escribiendo queda en este equipo hasta que se envía.
const borrador = {
  clave: (cedula, fecha) => `informes-borrador|${cedula}|${fecha}`,
  leer(c, f) { try { return JSON.parse(localStorage.getItem(this.clave(c, f))); } catch { return null; } },
  guardar(c, f, v) { try { v ? localStorage.setItem(this.clave(c, f), JSON.stringify(v)) : localStorage.removeItem(this.clave(c, f)); } catch { /* sin borrador */ } },
};

function Tarea({ producto: p, valor, subtotal, bloqueado, cambiar }) {
  const personas = valor?.personas ?? 1;
  const poner = cambio => cambiar({ cantidad: valor?.cantidad ?? '', personas, ...cambio });
  const ponerPersonas = n => poner({ personas: Math.min(Math.max(Math.floor(n) || 1, 1), 99) });
  return (
    <li className={`grid grid-cols-[72px_minmax(0,1fr)_100px] items-center gap-x-3 gap-y-1 border-b border-linea px-1 py-3.5 transition-colors min-[1081px]:grid-cols-[84px_minmax(0,1fr)_132px_142px_108px] min-[1081px]:gap-x-4.5 min-[1081px]:px-2.5 ${subtotal ? 'bg-fibra-clara' : ''}`}>
      <Foto producto={p} className="size-18 mix-blend-multiply min-[1081px]:size-21" />
      <div className="max-[1080px]:col-span-2"><h2 className="text-lg">{p.nombre}</h2><p>{pesos(p.precio)} por {p.unidad}</p></div>
      <div className="grid grid-cols-2 gap-3 max-[1080px]:col-span-2 min-[1081px]:contents">
        <div>
          <label className="etiqueta" htmlFor={'c-' + p.id}>{mayus(p.plural)}</label>
          <input id={'c-' + p.id} className="campo" inputMode="decimal" autoComplete="off" placeholder="0" disabled={bloqueado}
            value={valor?.cantidad ?? ''} onChange={e => poner({ cantidad: e.target.value })}
            onBlur={() => valor && poner({ cantidad: escribirNumero(Math.min(leerNumero(valor.cantidad) || 0, 1000000)) })} />
        </div>
        <div>
          <label className="etiqueta" htmlFor={'p-' + p.id}>Personas</label>
          <div className="grid h-12 grid-cols-[1fr_1fr_1fr] overflow-hidden rounded-md border-[1.5px] border-borde bg-white has-disabled:border-linea has-disabled:bg-[#f3f0f8]">
            <button type="button" className="text-[22px] text-violeta outline-offset-[-3px] hover:bg-[#f3edff] disabled:text-borde" disabled={bloqueado} aria-label={`Una persona menos en ${p.nombre}`} onClick={() => ponerPersonas(personas - 1)}>−</button>
            <input id={'p-' + p.id} className="w-full text-center outline-offset-[-3px]" inputMode="numeric" disabled={bloqueado} value={personas} onFocus={e => e.target.select()} onChange={e => ponerPersonas(Number(e.target.value.slice(0, 2)))} />
            <button type="button" className="text-[22px] text-violeta outline-offset-[-3px] hover:bg-[#f3edff] disabled:text-borde" disabled={bloqueado} aria-label={`Una persona más en ${p.nombre}`} onClick={() => ponerPersonas(personas + 1)}>+</button>
          </div>
        </div>
      </div>
      <output className={`self-end text-right leading-12 whitespace-nowrap ${subtotal ? 'font-semibold' : 'text-suave'}`}>{pesos(subtotal ?? 0)}</output>
    </li>
  );
}

export default function CrearInforme({ parametro }) {
  const { usuario, avisar, fallo } = useSesion();
  const [fecha, setFecha] = useState(/^\d{4}-\d\d-\d\d$/.test(parametro) && parametro <= hoy() ? parametro : hoy());
  const [productos, setProductos] = useState(null);
  const [existente, setExistente] = useState(null);
  const [valores, setValores] = useState({});
  const [buscar, setBuscar] = useState('');
  const [ocupado, setOcupado] = useState(false);

  // Trae los precios de ahora y, si ya hay un informe de ese día, lo abre para editarlo.
  const cargar = useCallback(async () => {
    const [lista, informes] = await Promise.all([api.productos(), api.misInformes()]);
    const inf = informes.find(i => i.fecha === fecha) ?? null;
    const guardado = inf?.estado === 'pagado' ? null : borrador.leer(usuario.cedula, fecha);
    setProductos(lista); setExistente(inf);
    setValores(guardado ?? Object.fromEntries((inf?.lineas ?? []).map(l => [l.tareaId, { cantidad: escribirNumero(l.cantidad), personas: l.personas }])));
  }, [fecha, usuario.cedula]);
  useEffect(() => { cargar().catch(fallo); }, [cargar, fallo]);

  const bloqueado = existente?.estado === 'pagado';
  // Un informe pagado se muestra con los precios con los que se pagó.
  const lineas = bloqueado ? existente.lineas : (productos ?? []).flatMap(p => {
    const v = valores[p.id], cantidad = Math.min(leerNumero(v?.cantidad ?? '') || 0, 1000000);
    return cantidad ? [{ ...p, tareaId: p.id, cantidad, personas: v.personas, subtotal: calcularGanancia(p.precio, cantidad, v.personas) }] : [];
  });
  const suma = total(lineas, 'subtotal');
  const quieto = bloqueado || ocupado || !lineas.length;
  const accion = existente ? 'Guardar cambios' : 'Enviar informe';
  const faltan = !bloqueado && productos && existente?.lineas.some(l => !productos.some(p => p.id === l.tareaId));
  const visibles = (productos ?? []).filter(p => sinTildes(p.nombre).includes(sinTildes(buscar.trim())));

  function cambiar(id, v) {
    const nuevos = { ...valores, [id]: v };
    setValores(nuevos); borrador.guardar(usuario.cedula, fecha, nuevos);
  }
  function vaciar() { setValores({}); borrador.guardar(usuario.cedula, fecha, {}); }

  async function enviar() {
    setOcupado(true);
    const datos = { fecha, total: suma, lineas: lineas.map(({ tareaId, cantidad, personas }) => ({ tareaId, cantidad, personas })) };
    try {
      const inf = existente ? await api.cambiarInforme(existente.id, datos) : await api.crearInforme(datos);
      borrador.guardar(usuario.cedula, fecha, null);
      irA('informes/' + fecha.slice(0, 7));
      avisar(`${existente ? 'Cambios guardados' : 'Informe enviado'}: ${pesos(inf.total)}.`);
    } catch (e) {
      if (e.codigo === 409 || e.codigo === 404) await cargar().catch(() => {});
      fallo(e); setOcupado(false);
    }
  }

  return (
    <main className="pagina grid gap-8 pb-44 min-[861px]:grid-cols-[minmax(0,1fr)_360px] min-[861px]:gap-12">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 tabIndex="-1">Crear informe</h1>
          <div className="w-full sm:w-50"><label className="etiqueta" htmlFor="fecha">Día trabajado</label>
            <input type="date" id="fecha" className="campo" max={hoy()} value={fecha} onChange={e => { if (e.target.value && e.target.value <= hoy()) setFecha(e.target.value); }} /></div>
        </div>
        {existente && (
          <p className="mt-4 bg-fibra-clara px-4 py-3">
            {bloqueado ? 'El informe de este día ya está pagado y no se puede cambiar. Elige otro día.' : 'Ya enviaste el informe de este día. Si lo cambias, el nuevo reemplaza al anterior.'}
            {faltan && ' Ojo: tiene una tarea que ya no está disponible y se quitará al guardar.'}
          </p>
        )}
        <p className="mt-3.5 mb-4.5 max-w-[66ch] text-suave">Escribe la cantidad de cada tarea que hiciste. Si la hicieron entre varias personas, cambia el número y el valor se divide en partes iguales.</p>
        <input type="search" className="campo" aria-label="Buscar tarea" placeholder="Buscar tarea" value={buscar} onChange={e => setBuscar(e.target.value)} />
        <ul className="mt-3">
          {visibles.map(p => <Tarea key={p.id} producto={p} valor={valores[p.id]} subtotal={lineas.find(l => l.tareaId === p.id)?.subtotal} bloqueado={bloqueado} cambiar={v => cambiar(p.id, v)} />)}
        </ul>
        {productos && !visibles.length && <p className="py-7 text-suave">{buscar ? 'Ninguna tarea tiene ese nombre. Prueba con otra palabra.' : 'Administración todavía no ha agregado productos.'}</p>}
      </div>
      <aside>
        <section aria-label="Resumen del informe" className="tirilla min-[861px]:sticky min-[861px]:top-6 min-[861px]:max-h-[calc(100vh-48px)] min-[861px]:overflow-y-auto">
          <h2>{fechaLarga(fecha)}</h2>
          {lineas.length ? <LineasTirilla lineas={lineas} /> : <p>Las tareas aparecen aquí cuando escribas una cantidad.</p>}
          <TotalTirilla valor={suma} />
          <button type="button" className="boton max-[860px]:hidden" disabled={quieto} onClick={enviar}>{accion}</button>
          {!quieto && <button type="button" className="enlace mx-auto mt-1 block text-morado" onClick={vaciar}>Vaciar cantidades</button>}
        </section>
      </aside>
      <div className="fixed inset-x-0 bottom-15 z-9 flex items-center justify-between gap-4 bg-fibra px-4 py-2.5 min-[861px]:hidden">
        <div><span className="block text-sm leading-tight">Total del día</span><strong className="font-titulo text-[26px] leading-[1.1] font-normal">{pesos(suma)}</strong></div>
        <button type="button" className="boton bg-morado disabled:bg-morado/15 disabled:text-morado" disabled={quieto} onClick={enviar}>{accion}</button>
      </div>
    </main>
  );
}
