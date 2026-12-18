import { useId, useState } from 'react';

// Etiqueta + casilla. Si es una contraseña, agrega el botón para verla.
export default function Campo({ etiqueta, tipo = 'text', ayuda, error, className = 'mb-4', valor, cambiar, ...resto }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const clave = tipo === 'password';
  return (
    <div className={className}>
      <label className="etiqueta" htmlFor={id}>{etiqueta}</label>
      <div className="relative">
        <input id={id} type={clave && visible ? 'text' : tipo} value={valor} onChange={e => cambiar(e.target.value)}
          className={`campo ${clave ? 'pr-21' : ''}`} aria-invalid={error ? true : undefined} aria-describedby={ayuda ? id + 'a' : undefined} {...resto} />
        {clave && <button type="button" className="absolute top-0.5 right-0.5 h-11 w-19 font-medium text-violeta" onClick={() => setVisible(!visible)}>{visible ? 'Ocultar' : 'Ver'}</button>}
      </div>
      {ayuda && <p id={id + 'a'} className="mt-1 text-[15px] text-suave">{ayuda}</p>}
    </div>
  );
}
