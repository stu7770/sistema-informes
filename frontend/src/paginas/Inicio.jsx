import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { irA, useSesion } from '../sesion.jsx';
import { cuenta, fechaLarga, hoy, pendientes, pesos, total } from '../utilidades.js';
import { FilaInforme } from '../componentes/Informe.jsx';
import { CuentasTirilla } from '../componentes/Tirilla.jsx';

export default function Inicio() {
  const { usuario, fallo } = useSesion();
  const [informes, setInformes] = useState(null);
  const cargar = useCallback(() => api.misInformes().then(setInformes).catch(fallo), [fallo]);
  useEffect(() => { cargar(); }, [cargar]);

  const deHoy = informes?.find(i => i.fecha === hoy());
  const debe = pendientes(informes ?? []);
  return (
    <main className="pagina">
      <h1 tabIndex="-1">Hola, {usuario.nombre.split(' ')[0]}</h1>
      {informes && (
        <div className="mt-7 grid gap-8 min-[861px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[861px]:gap-12">
          <section className="tirilla">
            <h2>{fechaLarga(hoy())}</h2>
            <p className="cifra">{deHoy ? pesos(deHoy.total) : 'Falta tu informe'}</p>
            <p>{deHoy ? 'Informe de hoy enviado.' : 'Anota lo que hiciste hoy para que te lo paguen.'}</p>
            {deHoy?.estado !== 'pagado' && <button type="button" className="boton" onClick={() => irA('crear/' + hoy())}>{deHoy ? 'Editar informe de hoy' : 'Crear informe de hoy'}</button>}
            <CuentasTirilla cuentas={[['Por cobrar', total(debe), cuenta(debe.length, 'informe', 'informes') + ' sin pagar']]} />
          </section>
          <section>
            <div className="flex items-end justify-between"><h2>Últimos informes</h2><a href="#informes">Ver todos</a></div>
            {informes.slice(0, 5).map(i => <FilaInforme key={i.id} informe={i} alCambiar={cargar} />)}
            {!informes.length && <p className="py-7 text-suave">Aquí aparecerán los informes que envíes.</p>}
          </section>
        </div>
      )}
    </main>
  );
}
