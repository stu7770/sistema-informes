import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useSesion } from '../sesion.jsx';
import { hoy, nombreMes, pendientes, pesos, restar, total } from '../utilidades.js';
import { FilaInforme } from '../componentes/Informe.jsx';

export default function MisInformes({ parametro }) {
  const { fallo } = useSesion();
  const [informes, setInformes] = useState(null);
  const [mes, setMes] = useState(/^\d{4}-\d\d$/.test(parametro) ? parametro : hoy().slice(0, 7));
  const cargar = useCallback(() => api.misInformes().then(setInformes).catch(fallo), [fallo]);
  useEffect(() => { cargar(); }, [cargar]);

  const todos = informes ?? [];
  const meses = [...new Set([hoy().slice(0, 7), mes, ...todos.map(i => i.fecha.slice(0, 7))])].sort().reverse();
  const lista = todos.filter(i => i.fecha.startsWith(mes));
  const suma = total(lista), debe = total(pendientes(lista));
  return (
    <main className="pagina">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 tabIndex="-1">Mis informes</h1>
        <div className="w-full sm:w-50"><label className="etiqueta" htmlFor="mes">Mes</label>
          <select id="mes" className="campo" value={mes} onChange={e => setMes(e.target.value)}>{meses.map(m => <option key={m} value={m}>{nombreMes(m)}</option>)}</select></div>
      </div>
      <dl className="mt-5 mb-3 flex flex-wrap gap-x-14 gap-y-3 border-b-2 border-morado pb-5">
        {[['Ganado en el mes', suma], ['Pagado', restar(suma, debe)], ['Por cobrar', debe]].map(([t, n]) => <div key={t}><dt className="text-suave">{t}</dt><dd className="font-titulo text-4xl leading-tight">{pesos(n)}</dd></div>)}
      </dl>
      {lista.map(i => <FilaInforme key={i.id} informe={i} alCambiar={cargar} />)}
      {informes && !lista.length && <p className="py-7 text-suave">No hay informes en este mes. <a href="#crear">Crear informe</a></p>}
    </main>
  );
}
