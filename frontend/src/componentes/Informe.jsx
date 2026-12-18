import { useState } from 'react';
import { api } from '../api.js';
import { irA, useSesion } from '../sesion.jsx';
import { cuenta, fechaLarga, numero, pesos } from '../utilidades.js';
import { Confirmar } from './Dialogo.jsx';

export const Estado = ({ estado }) => estado === 'pagado'
  ? <span className="text-[15px] font-medium whitespace-nowrap text-verde">✓ Pagado</span>
  : <span className="text-[15px] font-medium whitespace-nowrap text-suave">Por pagar</span>;

export const explicar = l => `${numero(l.cantidad)} ${l.cantidad === 1 ? l.unidad : l.plural} a ${pesos(l.precio)}${l.personas > 1 ? `, entre ${l.personas}` : ''}`;

export function TablaDetalle({ lineas }) {
  return (
    <table className="detalle">
      <thead><tr><th>Tarea</th><th>Cantidad</th><th className="max-sm:hidden">Precio</th><th>Personas</th><th>Ganancia</th></tr></thead>
      <tbody>
        {lineas.map(l => (
          <tr key={l.tareaId}><td>{l.nombre}</td><td>{numero(l.cantidad)}</td><td className="max-sm:hidden">{pesos(l.precio)}</td><td>{l.personas}</td><td>{pesos(l.subtotal)}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

// Un renglón que se abre para ver el detalle, editar o eliminar.
export function FilaInforme({ informe, alCambiar }) {
  const { avisar, fallo } = useSesion();
  const [confirmar, setConfirmar] = useState(false);
  async function eliminar() {
    try { await api.eliminarInforme(informe.id); avisar('Informe eliminado.'); } catch (e) { fallo(e); }
    alCambiar();
  }
  return (
    <details className="group border-b border-linea">
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto_14px] items-center gap-x-4 gap-y-0.5 px-1 py-4 hover:bg-[#f8f5fd] sm:grid-cols-[minmax(0,1fr)_100px_130px_20px] [&::-webkit-details-marker]:hidden">
        <span><b className="block font-semibold">{fechaLarga(informe.fecha)}</b><small className="text-[15px] text-suave">{cuenta(informe.lineas.length, 'tarea', 'tareas')}</small></span>
        <span className="max-sm:col-start-1 max-sm:row-start-2"><Estado estado={informe.estado} /></span>
        <span className="text-right font-semibold whitespace-nowrap max-sm:col-start-2 max-sm:row-start-1">{pesos(informe.total)}</span>
        <span aria-hidden="true" className="size-[9px] -translate-y-0.5 rotate-45 border-r-[2.5px] border-b-[2.5px] border-violeta group-open:translate-y-0.5 group-open:rotate-[225deg] max-sm:col-start-3 max-sm:row-start-1" />
      </summary>
      <div className="px-1 pb-4">
        <TablaDetalle lineas={informe.lineas} />
        {informe.estado === 'pendiente' && (
          <div className="flex gap-5.5">
            <button type="button" className="enlace" onClick={() => irA('crear/' + informe.fecha)}>Editar</button>
            <button type="button" className="enlace text-rojo" onClick={() => setConfirmar(true)}>Eliminar</button>
          </div>
        )}
      </div>
      {confirmar && <Confirmar titulo="¿Eliminar este informe?" texto={`${fechaLarga(informe.fecha)}, por ${pesos(informe.total)}. No se puede recuperar.`} accion="Eliminar informe" cerrar={() => setConfirmar(false)} hacer={eliminar} />}
    </details>
  );
}
