import { useSesion } from '../sesion.jsx';

// En computador es una barra arriba; en celular las pestañas quedan abajo, al alcance del pulgar.
export default function Barra({ menu, actual }) {
  const { usuario, salir } = useSesion();
  return (
    <header className="flex min-h-14 items-center justify-between gap-8 bg-morado px-4 text-white min-[861px]:min-h-16 min-[861px]:px-[max(24px,calc(50vw-590px))]">
      <p className="font-titulo text-[21px]">Sistema de informes</p>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-10 flex h-15 bg-morado min-[861px]:static min-[861px]:h-16 min-[861px]:flex-1 min-[861px]:gap-1">
        {menu.map(([id, texto]) => (
          <a key={id} href={'#' + id} aria-current={id === actual ? 'page' : undefined}
            className="flex flex-1 items-center justify-center border-t-4 border-transparent px-1 text-base font-normal text-white no-underline outline-offset-[-4px] hover:border-[#7d63b8] focus-visible:outline-fibra aria-[current]:border-fibra min-[861px]:flex-none min-[861px]:border-t-0 min-[861px]:border-b-4 min-[861px]:px-3.5 min-[861px]:pt-1 min-[861px]:text-[17px]">{texto}</a>
        ))}
      </nav>
      <div className="flex items-center gap-4.5">
        <span className="hidden min-[861px]:inline">{usuario.nombre}</span>
        <button type="button" className="py-2.5 font-medium underline underline-offset-3 focus-visible:outline-fibra" onClick={salir}>Salir</button>
      </div>
    </header>
  );
}
