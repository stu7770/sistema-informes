// Hace lo mismo que src/repositorio.js, pero guarda en memoria.
// Así las pruebas no necesitan MySQL ni tocan los datos reales.
function repositorioMemoria() {
  let usuarios = [], informes = [], intentos = [], n = 0;
  let productos = [
    { id: 'coser', nombre: 'Coser', precio: 11.25, unidad: 'esponja', plural: 'esponjas', foto: '', activa: true },
    { id: 'embolsar', nombre: 'Embolsar', precio: 600, unidad: 'paquete', plural: 'paquetes', foto: '', activa: true },
  ];
  const copia = x => (x ? structuredClone(x) : undefined);
  const conUso = p => p && { ...p, usada: informes.some(i => i.lineas.some(l => l.tareaId === p.id)) };
  const conPersona = i => i && { ...copia(i), trabajador: { cedula: usuarios.find(u => u.id === i.usuarioId)?.cedula } };
  const repetido = () => Object.assign(new Error('repetido'), { code: 'ER_DUP_ENTRY' });

  return {
    async probar() {},
    async usuarioPorId(id) { return copia(usuarios.find(u => u.id === id)); },
    async usuarioPorCedula(c) { return copia(usuarios.find(u => u.cedula === c)); },
    async crearUsuario(u) {
      if (usuarios.some(x => x.cedula === u.cedula)) throw repetido();
      usuarios.push({ ...u, id: ++n, rol: 'trabajador' });
      return n;
    },
    async actualizarUsuario(id, u) { Object.assign(usuarios.find(x => x.id === id), u); },
    async cambiarRol(c, rol) { usuarios.find(u => u.cedula === c).rol = rol; return 1; },
    async contarIntentos(llave, desde) { return intentos.filter(i => i.llave === llave && i.momento >= desde).length; },
    async anotarIntento(llave, momento) { intentos.push({ llave, momento }); },
    async borrarIntentos(llave) { intentos = intentos.filter(i => i.llave !== llave); },
    async productos(todos) { return productos.filter(p => todos || p.activa).map(conUso); },
    async productoPorId(id) { return conUso(productos.find(p => p.id === id)); },
    async productoPorNombre(x) { return conUso(productos.find(p => p.nombre.toLowerCase() === x.toLowerCase())); },
    async crearProducto(p) { productos.push({ ...p, activa: true }); },
    async actualizarProducto(id, p) { Object.assign(productos.find(x => x.id === id), p); },
    async activarProducto(id, activa) { productos.find(p => p.id === id).activa = activa; },
    async eliminarProducto(id) { productos = productos.filter(p => p.id !== id); },
    async informesDe(id) { return informes.filter(i => i.usuarioId === id).map(conPersona); },
    async informesEntre(a, b) { return informes.filter(i => i.fecha >= a && i.fecha <= b).map(conPersona); },
    async informePorId(id) { return conPersona(informes.find(i => i.id === id)); },
    async crearInforme(inf) {
      if (informes.some(i => i.usuarioId === inf.usuarioId && i.fecha === inf.fecha)) throw repetido();
      informes.push({ ...copia(inf), id: ++n, estado: 'pendiente' });
      return n;
    },
    async actualizarInforme(id, inf) {
      const i = informes.find(x => x.id === id);
      if (i.estado === 'pagado') return false;
      Object.assign(i, copia(inf));
      return true;
    },
    async eliminarInforme(id) {
      const antes = informes.length;
      informes = informes.filter(i => i.id !== id || i.estado === 'pagado');
      return informes.length < antes;
    },
    async cambiarEstado(lista, estado, datos, siNo) {
      const cuales = lista.map(l => informes.find(i => i.id === l.id && i.total === l.total && i.estado !== estado));
      if (cuales.includes(undefined)) siNo();
      cuales.forEach(i => { i.estado = estado; });
    },
  };
}

module.exports = { repositorioMemoria };
