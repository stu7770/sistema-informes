import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useSesion } from '../sesion.jsx';
import { calcularGanancia, reglas, soloNumeros, total } from '../utilidades.js';
import Campo from '../componentes/Campo.jsx';
import { useFormulario } from '../componentes/useFormulario.js';
import { LineasTirilla, TotalTirilla } from '../componentes/Tirilla.jsx';

function Ingreso() {
  const { entrar } = useSesion();
  const f = useFormulario({ cedula: '', clave: '' }, { cedula: v => (v ? '' : 'Escribe tu cédula.'), clave: v => (v ? '' : 'Escribe tu contraseña.') },
    async v => entrar(await api.ingresar(v)));
  return (
    <section className="w-full max-w-[440px]">
      <h1 tabIndex="-1" className="mb-6">Ingresa a tu cuenta</h1>
      <form noValidate onSubmit={f.alEnviar}>
        <Campo etiqueta="Cédula" name="cedula" inputMode="numeric" autoComplete="username" {...f.campo('cedula', soloNumeros)} />
        <Campo etiqueta="Contraseña" name="clave" tipo="password" autoComplete="current-password" {...f.campo('clave')} />
        <p role="alert" className="mb-3 font-medium text-rojo empty:hidden">{f.error}</p>
        <button className="boton w-full" disabled={f.ocupado}>Ingresar</button>
      </form>
      <p className="mt-4.5">¿Primera vez aquí? <a href="#registro">Crear perfil</a></p>
    </section>
  );
}

function Registro() {
  const { entrar, avisar } = useSesion();
  const f = useFormulario({ nombre: '', cedula: '', correo: '', telefono: '', clave: '' }, reglas,
    async v => { entrar(await api.registrar(v)); avisar('Perfil creado.'); });
  return (
    <section className="w-full max-w-[440px]">
      <h1 tabIndex="-1" className="mb-6">Crea tu perfil</h1>
      <form noValidate onSubmit={f.alEnviar}>
        <Campo etiqueta="Nombre completo" name="nombre" autoComplete="name" {...f.campo('nombre')} />
        <Campo etiqueta="Cédula" name="cedula" inputMode="numeric" autoComplete="username" {...f.campo('cedula', soloNumeros)} />
        <div className="grid grid-cols-2 gap-4">
          <Campo etiqueta="Correo" name="correo" tipo="email" autoComplete="email" {...f.campo('correo')} />
          <Campo etiqueta="Teléfono" name="telefono" tipo="tel" autoComplete="tel" {...f.campo('telefono', soloNumeros)} />
        </div>
        <Campo etiqueta="Contraseña" name="clave" tipo="password" autoComplete="new-password" ayuda="Mínimo 8 caracteres." {...f.campo('clave')} />
        <p role="alert" className="mb-3 font-medium text-rojo empty:hidden">{f.error}</p>
        <button className="boton w-full" disabled={f.ocupado}>Crear perfil</button>
      </form>
      <p className="mt-4.5">¿Ya tienes perfil? <a href="#ingreso">Ingresar</a></p>
    </section>
  );
}

// Un día de ejemplo con los precios que hay hoy en la base de datos.
function Muestra() {
  const [lineas, setLineas] = useState([]);
  const { fallo } = useSesion();
  useEffect(() => {
    api.productos().then(productos => setLineas([['coser', 2400], ['recoger-x4', 60], ['embolsar-malla-x2', 48]].flatMap(([id, cantidad]) => {
      const p = productos.find(x => x.id === id);
      return p ? [{ ...p, tareaId: id, cantidad, personas: 1, subtotal: calcularGanancia(p.precio, cantidad, 1) }] : [];
    }))).catch(fallo);
  }, [fallo]);
  if (!lineas.length) return null;
  return (
    <div className="tirilla w-full min-[861px]:max-w-[460px]">
      <h2>Un día de ejemplo</h2>
      <LineasTirilla lineas={lineas} conFoto />
      <TotalTirilla valor={total(lineas, 'subtotal')} />
    </div>
  );
}

export default function Acceso({ registro }) {
  return (
    <main className="grid min-[861px]:min-h-svh min-[861px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="grid content-between gap-7 px-[clamp(24px,6vw,88px)] pt-7 pb-10 after:block min-[861px]:gap-10 min-[861px]:pt-10">
        <p className="font-titulo text-[21px]">Sistema de informes</p>
        {registro ? <Registro /> : <Ingreso />}
      </div>
      <div className="grid content-center gap-9 bg-morado px-[clamp(24px,6vw,88px)] py-10 text-white">
        <p className="font-titulo text-[clamp(34px,4.2vw,60px)] leading-[1.1] text-balance">Escribe lo que hiciste hoy. La cuenta sale sola.</p>
        <Muestra />
      </div>
    </main>
  );
}
