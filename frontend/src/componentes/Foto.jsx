// La foto del producto o, si no tiene, su inicial.
export default function Foto({ producto, className = 'size-18' }) {
  return producto?.foto
    ? <img src={producto.foto.startsWith('data:') ? producto.foto : '/' + producto.foto} alt="" className={`${className} object-contain`} />
    : <span aria-hidden="true" className={`${className} grid place-items-center bg-lila font-titulo text-3xl`}>{[...(producto?.nombre ?? '')][0]?.toUpperCase()}</span>;
}
