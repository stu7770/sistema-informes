// Estado compartido por todas las pantallas: quién ingresó, en qué pantalla está y los avisos.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, guardarToken, hayToken } from './api.js';

const Contexto = createContext(null);
export const useSesion = () => useContext(Contexto);

export const irA = ruta => { location.hash = ruta; };
const leerRuta = () => location.hash.slice(1);

export function ProveedorSesion({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(hayToken());
  const [ruta, setRuta] = useState(leerRuta());
  const [aviso, setAviso] = useState('');
  const reloj = useRef();

  const avisar = useCallback(texto => {
    setAviso(texto);
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setAviso(''), 5000);
  }, []);

  const salir = useCallback(() => {
    guardarToken(null); setUsuario(null); setAviso(''); irA('ingreso');
  }, []);

  // Muestra el error. Si la sesión venció, vuelve a la pantalla de ingreso.
  const fallo = useCallback(e => {
    if (e.codigo === 401) salir();
    avisar(e.message);
  }, [avisar, salir]);

  const entrar = useCallback(r => {
    guardarToken(r.token); setUsuario(r.usuario); irA(r.usuario.rol === 'admin' ? 'pagos' : 'inicio');
  }, []);

  useEffect(() => {
    const cambio = () => setRuta(leerRuta());
    addEventListener('hashchange', cambio);
    return () => removeEventListener('hashchange', cambio);
  }, []);

  useEffect(() => {
    if (hayToken()) api.perfil().then(setUsuario).catch(fallo).finally(() => setCargando(false));
  }, [fallo]);

  const valor = useMemo(() => ({ usuario, setUsuario, cargando, ruta, aviso, avisar, fallo, entrar, salir }),
    [usuario, cargando, ruta, aviso, avisar, fallo, entrar, salir]);
  return <Contexto value={valor}>{children}</Contexto>;
}
