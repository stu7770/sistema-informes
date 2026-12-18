const { ErrorApi } = require('../errores');
const { calcularGanancia, sumar, ahora } = require('../calculos');
const validar = require('../validaciones');

function servicioInformes(repo) {
  // Arma el informe con los precios de la base, nunca con los que mande el navegador.
  async function armar(d = {}) {
    const pedidas = validar.lineas(d.lineas);
    const productos = new Map((await repo.productos(false)).map(p => [p.id, p]));
    const lineas = pedidas.map(l => {
      const p = productos.get(l.tareaId);
      if (!p) throw new ErrorApi(409, 'Una tarea de tu informe ya no está disponible. Revisa el total y envía de nuevo.');
      return { ...l, nombre: p.nombre, unidad: p.unidad, plural: p.plural, precio: p.precio, subtotal: calcularGanancia(p.precio, l.cantidad, l.personas) };
    });
    const total = sumar(lineas);
    if (total > 1e9) throw new ErrorApi(400, 'Revisa las cantidades del informe.');
    // Si un precio cambió mientras la persona escribía, que lo vea antes de enviar.
    if (typeof d.total === 'number' && Math.abs(d.total - total) > 0.005) throw new ErrorApi(409, 'Los precios cambiaron mientras llenabas el informe. Revisa el nuevo total y envía de nuevo.');
    return { lineas, total, momento: ahora() };
  }

  // Un informe ajeno responde igual que uno que no existe.
  async function buscar(yo, id) {
    const inf = await repo.informePorId(validar.id(id));
    if (!inf || (yo.rol !== 'admin' && inf.usuarioId !== yo.id)) throw new ErrorApi(404, 'Ese informe no existe.');
    return inf;
  }
  async function propio(yo, id) {
    const inf = await buscar(yo, id);
    if (inf.usuarioId !== yo.id) throw new ErrorApi(403, 'Solo quien hizo el informe puede cambiarlo.');
    return inf;
  }

  return {
    buscar,

    listar(yo, { desde, hasta } = {}) {
      if (yo.rol !== 'admin') return repo.informesDe(yo.id);
      return repo.informesEntre(validar.fecha(desde), validar.fecha(hasta));
    },

    async crear(yo, d = {}) {
      const fecha = validar.fechaTrabajada(d.fecha);
      const inf = await armar(d);
      try {
        return await repo.informePorId(await repo.crearInforme({ ...inf, fecha, usuarioId: yo.id }));
      } catch (e) {
        if (e.code === 'ER_DUP_ENTRY') throw new ErrorApi(409, 'Ya enviaste el informe de ese día. Ábrelo para editarlo.');
        throw e;
      }
    },

    async actualizar(yo, id, d = {}) {
      const antes = await propio(yo, id);
      if (antes.estado === 'pagado') throw new ErrorApi(409, 'El informe de ese día ya está pagado y no se puede cambiar.');
      if (!(await repo.actualizarInforme(antes.id, await armar(d)))) throw new ErrorApi(409, 'El informe de ese día ya está pagado y no se puede cambiar.');
      return repo.informePorId(antes.id);
    },

    async eliminar(yo, id) {
      const inf = await propio(yo, id);
      if (!(await repo.eliminarInforme(inf.id))) throw new ErrorApi(409, 'Un informe pagado no se puede eliminar.');
    },

    // Recibe también el total que vio administración: si el trabajador cambió
    // el informe mientras tanto, no se paga un valor que nadie revisó.
    async cambiarEstado(yo, d = {}) {
      if (!['pagado', 'pendiente'].includes(d.estado)) throw new ErrorApi(400, 'El estado debe ser "pagado" o "pendiente".');
      const bien = Array.isArray(d.informes) && d.informes.length && d.informes.every(i => Number.isInteger(i?.id) && typeof i.total === 'number');
      if (!bien) throw new ErrorApi(400, 'Indica los informes con su id y su total.');
      await repo.cambiarEstado(d.informes, d.estado, { momento: ahora(), adminId: yo.id }, () => {
        throw new ErrorApi(409, 'Un informe cambió mientras lo revisabas. No se registró nada: revisa los valores e intenta de nuevo.');
      });
    },
  };
}

module.exports = { servicioInformes };
