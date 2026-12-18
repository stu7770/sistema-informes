import { api } from '../api.js';
import { useSesion } from '../sesion.jsx';
import { reglas, soloNumeros } from '../utilidades.js';
import Campo from '../componentes/Campo.jsx';
import { useFormulario } from '../componentes/useFormulario.js';

export default function Perfil() {
  const { usuario, setUsuario, avisar, fallo } = useSesion();
  const f = useFormulario({ nombre: usuario.nombre, correo: usuario.correo, telefono: usuario.telefono, claveActual: '', claveNueva: '' },
    v => ({
      nombre: reglas.nombre, correo: reglas.correo, telefono: reglas.telefono,
      ...((v.claveActual || v.claveNueva) && { claveActual: x => (x ? '' : 'Escribe tu contraseña actual.'), claveNueva: reglas.clave }),
    }),
    async v => {
      try { setUsuario(await api.guardarPerfil(v)); } catch (e) { if (e.codigo === 401) return fallo(e); throw e; }
      f.setValores(a => ({ ...a, claveActual: '', claveNueva: '' }));
      avisar('Cambios guardados.');
    });
  return (
    <main className="pagina max-w-[688px]">
      <h1 tabIndex="-1" className="mb-6">Mi perfil</h1>
      <form noValidate onSubmit={f.alEnviar}>
        <Campo etiqueta="Cédula" disabled valor={usuario.cedula} cambiar={() => {}} />
        <Campo etiqueta="Nombre completo" name="nombre" autoComplete="name" {...f.campo('nombre')} />
        <div className="grid grid-cols-2 gap-4">
          <Campo etiqueta="Correo" name="correo" tipo="email" autoComplete="email" {...f.campo('correo')} />
          <Campo etiqueta="Teléfono" name="telefono" tipo="tel" autoComplete="tel" {...f.campo('telefono', soloNumeros)} />
        </div>
        <fieldset className="mt-2 border-t border-linea pt-5">
          <legend className="float-left w-full font-semibold">Cambiar contraseña</legend>
          <p className="clear-both mb-3 text-[15px] text-suave">Deja estos campos vacíos para conservar la actual.</p>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Campo etiqueta="Contraseña actual" name="claveActual" tipo="password" autoComplete="current-password" {...f.campo('claveActual')} />
            <Campo etiqueta="Contraseña nueva" name="claveNueva" tipo="password" autoComplete="new-password" {...f.campo('claveNueva')} />
          </div>
        </fieldset>
        <p role="alert" className="mb-3 font-medium text-rojo empty:hidden">{f.error}</p>
        <button className="boton w-full" disabled={f.ocupado}>Guardar cambios</button>
      </form>
    </main>
  );
}
