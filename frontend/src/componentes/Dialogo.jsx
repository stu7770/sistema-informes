import { useEffect, useRef } from 'react';

export default function Dialogo({ titulo, cerrar, children }) {
  const ref = useRef();
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={titulo} onCancel={e => { e.preventDefault(); cerrar(); }}
      className="max-h-[calc(100dvh-24px)] w-[min(640px,calc(100vw-24px))] rounded-lg p-5 sm:p-7">
      <h2 className="font-titulo text-[30px] font-normal">{titulo}</h2>
      {children}
    </dialog>
  );
}

export const Pie = ({ children }) => <div className="mt-6 flex flex-col justify-end gap-2.5 sm:flex-row">{children}</div>;

export function Confirmar({ titulo, texto, accion, cerrar, hacer }) {
  return (
    <Dialogo titulo={titulo} cerrar={cerrar}>
      <p className="mt-2">{texto}</p>
      <Pie>
        <button type="button" className="boton-claro" onClick={cerrar}>Cancelar</button>
        <button type="button" className="boton" onClick={() => { cerrar(); hacer(); }}>{accion}</button>
      </Pie>
    </Dialogo>
  );
}
