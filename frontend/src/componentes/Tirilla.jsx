import { pesos } from '../utilidades.js';
import { explicar } from './Informe.jsx';
import Foto from './Foto.jsx';

// Lista de tareas con su valor, como una tirilla de pago.
export function LineasTirilla({ lineas, conFoto }) {
  return (
    <ul className="mt-3.5 border-t-2 border-dashed border-morado">
      {lineas.map(l => (
        <li key={l.tareaId} className="flex items-center gap-4 border-b border-morado/25 py-2.5">
          {conFoto && <Foto producto={l} className="size-14 bg-white" />}
          <span className="flex-1"><b className="font-semibold">{l.nombre}</b><small className="block text-[15px]">{explicar(l)}</small></span>
          <b className="self-start font-semibold whitespace-nowrap">{pesos(l.subtotal)}</b>
        </li>
      ))}
    </ul>
  );
}

export const TotalTirilla = ({ valor }) => (
  <div className="flex flex-wrap items-baseline justify-between gap-3 pt-3"><b className="font-semibold">Total del día</b><span className="cifra text-[clamp(36px,4vw,46px)]">{pesos(valor)}</span></div>
);

// Renglones sueltos: [['Por cobrar', 1000, 'nota'], ...]
export const CuentasTirilla = ({ cuentas }) => (
  <ul className="mt-3.5 border-t-2 border-dashed border-morado">
    {cuentas.map(([texto, valor, nota]) => (
      <li key={texto} className="border-b border-morado/25 py-2.5"><span className="flex justify-between gap-4 font-semibold"><span>{texto}</span><span>{pesos(valor)}</span></span>{nota && <small className="text-[15px]">{nota}</small>}</li>
    ))}
  </ul>
);
