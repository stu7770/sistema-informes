import { useEffect } from 'react';
import { useSesion } from './sesion.jsx';
import Barra from './componentes/Barra.jsx';
import Acceso from './paginas/Acceso.jsx';
import Inicio from './paginas/Inicio.jsx';
import CrearInforme from './paginas/CrearInforme.jsx';
import MisInformes from './paginas/MisInformes.jsx';
import Pagos from './paginas/Pagos.jsx';
import Productos from './paginas/Productos.jsx';
import Perfil from './paginas/Perfil.jsx';

// Las pantallas de cada rol. La primera es la de entrada.
const PANTALLAS = {
  trabajador: { inicio: ['Inicio', Inicio], crear: ['Crear', CrearInforme], informes: ['Informes', MisInformes], perfil: ['Perfil', Perfil] },
  admin: { pagos: ['Pagos', Pagos], productos: ['Productos', Productos], perfil: ['Perfil', Perfil] },
};

export default function App() {
  const { usuario, cargando, ruta, aviso } = useSesion();
  const [pedida, parametro] = ruta.split('/');
  const menu = usuario && PANTALLAS[usuario.rol];
  const actual = menu && (menu[pedida] ? pedida : Object.keys(menu)[0]);
  const Pantalla = menu?.[actual][1];

  useEffect(() => {
    scrollTo(0, 0);
    document.querySelector('h1')?.focus({ preventScroll: true });
  }, [actual, pedida]);

  if (cargando) return <p className="p-10 text-suave">Cargando…</p>;
  return (
    <>
      {usuario
        ? <><Barra menu={Object.entries(menu).map(([id, [texto]]) => [id, texto])} actual={actual} /><Pantalla key={parametro} parametro={parametro} /></>
        : <Acceso registro={pedida === 'registro'} />}
      <div role="status" className={`fixed inset-x-4 z-20 mx-auto w-fit rounded-md border-2 border-white bg-morado px-5 py-3.5 text-white empty:hidden min-[861px]:bottom-6 ${actual === 'crear' ? 'bottom-36' : 'bottom-19'}`}>{aviso}</div>
    </>
  );
}
