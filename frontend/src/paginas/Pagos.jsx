import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useSesion } from '../sesion.jsx';
import { cuenta, fechaCorta, fechaISO, fechaLarga, pendientes, pesos, restar, sinTildes, total } from '../utilidades.js';
import Dialogo, { Pie } from '../componentes/Dialogo.jsx';
import { Estado, TablaDetalle } from '../componentes/Informe.jsx';
import { CuentasTirilla } from '../componentes/Tirilla.jsx';

const PERIODOS = { hoy: 'Hoy', semana: 'Esta semana', quincena: 'Esta quincena', mes: 'Este mes' };
function fechasDe(periodo) {
  const d = new Date(), a = d.getFullYear(), m = d.getMonth(), n = d.getDate(), lunes = n - ((d.getDay() + 6) % 7);
  const [desde, hasta] = {
    hoy: [d, d],
    semana: [new Date(a, m, lunes), new Date(a, m, lunes + 6)],
    quincena: n <= 15 ? [new Date(a, m, 1), new Date(a, m, 15)] : [new Date(a, m, 16), new Date(a, m + 1, 0)],
    mes: [new Date(a, m, 1), new Date(a, m + 1, 0)],
  }[periodo].map(fechaISO);
  return { periodo, desde, hasta };
}

// Junta los informes por persona y por día.
function agrupar(informes, texto) {
  const lista = informes.filter(i => sinTildes(i.trabajador.nombre + ' ' + i.trabajador.cedula).includes(sinTildes(texto.trim())));
  const personas = new Map();
  for (const i of [...lista].sort((x, y) => x.fecha.localeCompare(y.fecha))) {
    const { cedula } = i.trabajador;
    if (!personas.has(cedula)) personas.set(cedula, { ...i.trabajador, informes: [] });
    personas.get(cedula).informes.push(i);
  }
  return { lista, dias: [...new Set(lista.map(i => i.fecha))].sort(), filas: [...personas.values()].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')) };
}

function DetallePersona({ persona, dia, cerrar, cambiar }) {
  const lista = persona.informes.filter(i => !dia || i.fecha === dia), debe = pendientes(lista);
  return (
    <Dialogo titulo={persona.nombre} cerrar={cerrar}>
      <p>Tel. {persona.telefono}</p>
      {lista.map(i => (
        <div key={i.id} className="mt-5">
          <h3 className="flex justify-between gap-3 font-semibold"><span>{fechaLarga(i.fecha)}</span><Estado estado={i.estado} /></h3>
          <TablaDetalle lineas={i.lineas} />
        </div>
      ))}
      <dl className="mt-5 flex gap-12 border-b-2 border-morado pb-4">
        {[['Total', total(lista)], ['Por pagar', total(debe)]].map(([t, n]) => <div key={t}><dt className="text-suave">{t}</dt><dd className="font-titulo text-4xl leading-tight">{pesos(n)}</dd></div>)}
      </dl>
      <Pie>
        <button type="button" className="boton-claro" onClick={cerrar}>Cerrar</button>
        {debe.length
          ? <button type="button" className="boton" onClick={() => cambiar(debe, 'pagado', `Pago de ${pesos(total(debe))} a ${persona.nombre} registrado.`)}>Marcar {pesos(total(debe))} como pagado</button>
          : <button type="button" className="boton-claro" onClick={() => cambiar(lista, 'pendiente', `Los informes de ${persona.nombre} quedaron por pagar.`)}>Volver a “por pagar”</button>}
      </Pie>
    </Dialogo>
  );
}

export default function Pagos() {
  const { avisar, fallo } = useSesion();
  const [rango, setRango] = useState(() => fechasDe('quincena'));
  const [informes, setInformes] = useState(null);
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(null);
  const pedido = useRef(0);

  const cargar = useCallback(async () => {
    const n = ++pedido.current;
    try {
      const r = await api.informesEntre(rango.desde, rango.hasta);
      if (n === pedido.current) setInformes(r); // si ya se pidió otro período, este se descarta
    } catch (e) { fallo(e); }
  }, [rango.desde, rango.hasta, fallo]);
  useEffect(() => {
    cargar();
    addEventListener('focus', cargar); // al volver a la ventana, trae lo nuevo
    return () => removeEventListener('focus', cargar);
  }, [cargar]);

  function ponerFecha(cual, v) {
    if (!v) return;
    const r = { ...rango, periodo: '', [cual]: v };
    if (r.desde > r.hasta) r.desde = r.hasta = v;
    setRango(r);
  }
  async function cambiar(cuales, estado, mensaje) {
    setAbierto(null);
    try { await api.cambiarEstado(cuales, estado); avisar(mensaje); } catch (e) { fallo(e); }
    cargar();
  }

  const { lista, dias, filas } = agrupar(informes ?? [], texto);
  const debe = pendientes(lista);

  async function copiar() {
    const num = n => String(n).replace('.', ',');
    const celda = t => (/^[=+\-@\t\r]/.test(t) ? "'" : '') + t.replace(/[\t\r\n]+/g, ' '); // un nombre nunca se vuelve fórmula
    const tabla = [['Trabajador', 'Cédula', ...dias, 'Total', 'Por pagar'], ...filas.map(f => [celda(f.nombre), f.cedula,
      ...dias.map(d => num(f.informes.find(i => i.fecha === d)?.total ?? '')), num(total(f.informes)), num(total(pendientes(f.informes)))])];
    try { await navigator.clipboard.writeText(tabla.map(r => r.join('\t')).join('\n')); avisar('Tabla copiada. Pégala en Excel o en Google Sheets.'); }
    catch { avisar('El navegador no permitió copiar. Selecciona la tabla y cópiala a mano.'); }
  }

  const th = 'border-b border-linea px-3 py-2.5 text-[15px] font-medium whitespace-nowrap';
  const td = 'border-b border-linea px-3 text-right whitespace-nowrap';
  const fija = 'sticky left-0 min-w-34 bg-white text-left shadow-[1px_0_var(--color-linea)] sm:min-w-48';
  return (
    <main className="pagina">
      <div className="mb-10 grid gap-8 min-[861px]:grid-cols-[minmax(0,1fr)_360px] min-[861px]:gap-12">
        <div>
          <h1 tabIndex="-1">Pagos</h1>
          <div role="group" aria-label="Período" className="my-5 flex flex-wrap gap-2">
            {Object.entries(PERIODOS).map(([id, t]) => <button key={id} type="button" aria-pressed={rango.periodo === id} onClick={() => setRango(fechasDe(id))}
              className="min-h-11 rounded-md border-[1.5px] border-borde bg-white px-4 hover:border-violeta aria-pressed:border-morado aria-pressed:bg-morado aria-pressed:text-white">{t}</button>)}
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-[1fr_1fr_1.3fr]">
            <div><label className="etiqueta" htmlFor="desde">Desde</label><input type="date" id="desde" className="campo" value={rango.desde} onChange={e => ponerFecha('desde', e.target.value)} /></div>
            <div><label className="etiqueta" htmlFor="hasta">Hasta</label><input type="date" id="hasta" className="campo" value={rango.hasta} onChange={e => ponerFecha('hasta', e.target.value)} /></div>
            <div className="max-sm:col-span-2"><label className="etiqueta" htmlFor="persona">Nombre o cédula</label><input type="search" id="persona" className="campo" value={texto} onChange={e => setTexto(e.target.value)} /></div>
          </div>
        </div>
        <section className="tirilla">
          <h2>Por pagar</h2>
          <p className="cifra">{pesos(total(debe))}</p>
          <p>{debe.length ? `${cuenta(debe.length, 'informe', 'informes')} de ${cuenta(new Set(debe.map(i => i.trabajador.cedula)).size, 'persona', 'personas')}` : 'No hay pagos pendientes en este período.'}</p>
          <CuentasTirilla cuentas={[['Ya pagado', restar(total(lista), total(debe))], ['Total del período', total(lista)]]} />
        </section>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4"><h2>Ganancia por día</h2><button type="button" className="boton-claro" disabled={!filas.length} onClick={copiar}>Copiar para Excel</button></div>
      <p className="mt-2.5 max-w-[66ch] text-suave">Toca un valor para ver el informe de ese día, o un nombre para ver el período completo y pagarlo.</p>
      {informes && !filas.length && <p className="py-7 text-suave">{texto ? 'Nadie con ese nombre o cédula envió informes en este período.' : 'Nadie ha enviado informes en este período. Prueba con otras fechas.'}</p>}
      {filas.length > 0 && (
        <>
          <div className="mt-4 overflow-x-auto border-t-2 border-morado" tabIndex="0" role="region" aria-label="Ganancia por día">
            <table className="w-full border-separate border-spacing-0">
              <thead><tr><th scope="col" className={`${th} ${fija}`}>Trabajador</th><th scope="col" className={`${th} text-right`}>Por pagar</th>{dias.map(d => <th key={d} scope="col" className={`${th} text-right`}>{fechaCorta(d)}</th>)}<th scope="col" className={`${th} text-right`}>Total</th></tr></thead>
              <tbody>
                {filas.map(f => (
                  <tr key={f.cedula}>
                    <th scope="row" className={`${th} ${fija} whitespace-normal`}><button type="button" className="py-1.5 text-left text-[17px] font-semibold text-violeta underline underline-offset-3" onClick={() => setAbierto({ cedula: f.cedula })}>{f.nombre}</button><small className="block text-sm font-normal text-suave">CC {f.cedula}</small></th>
                    <td className={`${td} bg-fibra-clara font-semibold`}>{pesos(total(pendientes(f.informes)))}</td>
                    {dias.map(d => {
                      const i = f.informes.find(x => x.fecha === d);
                      return <td key={d} className={`${td} ${i ? 'px-1' : 'text-suave'}`}>{i ? <button type="button" className={`h-11.5 rounded px-2 hover:bg-lila ${i.estado === 'pagado' ? 'text-verde' : ''}`} aria-label={`${f.nombre}, ${fechaCorta(d)}: ${pesos(i.total)}, ${i.estado}`} onClick={() => setAbierto({ cedula: f.cedula, dia: d })}>{i.estado === 'pagado' && '✓ '}{pesos(i.total)}</button> : '–'}</td>;
                    })}
                    <td className={td}>{pesos(total(f.informes))}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr className="font-semibold"><th scope="row" className={`${fija} px-3 py-3.5`}>Total</th><td className="px-3 text-right whitespace-nowrap">{pesos(total(debe))}</td>{dias.map(d => <td key={d} className="px-3 text-right whitespace-nowrap">{pesos(total(lista.filter(i => i.fecha === d)))}</td>)}<td className="px-3 text-right whitespace-nowrap">{pesos(total(lista))}</td></tr></tfoot>
            </table>
          </div>
          <p className="mt-3 text-[15px] text-suave"><b className="font-medium text-verde">✓ En verde</b>: ya pagado. Un guion indica que no hubo informe ese día.</p>
        </>
      )}
      {abierto && filas.some(f => f.cedula === abierto.cedula) && <DetallePersona persona={filas.find(f => f.cedula === abierto.cedula)} dia={abierto.dia} cerrar={() => setAbierto(null)} cambiar={cambiar} />}
    </main>
  );
}
