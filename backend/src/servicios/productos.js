const crypto = require('node:crypto');
const { ErrorApi } = require('../errores');
const validar = require('../validaciones');

function servicioProductos(repo, fotos) {
  async function buscar(id) {
    const p = await repo.productoPorId(id);
    if (!p) throw new ErrorApi(404, 'Ese producto no existe.');
    return p;
  }
  async function nombreLibre(nombre, id) {
    const otro = await repo.productoPorNombre(nombre);
    if (otro && otro.id !== id) throw new ErrorApi(409, 'Ya hay un producto con ese nombre. Mira también en los que quitaste.');
  }

  return {
    listar: todos => repo.productos(todos),
    buscar,

    async crear(d = {}) {
      const p = validar.producto(d);
      await nombreLibre(p.nombre);
      p.id = 'producto-' + crypto.randomBytes(6).toString('hex');
      p.foto = d.foto ? await fotos.guardar(d.foto) : '';
      await repo.crearProducto(p);
      return buscar(p.id);
    },

    async actualizar(id, d = {}) {
      const antes = await buscar(id), p = validar.producto(d);
      await nombreLibre(p.nombre, id);
      p.foto = d.foto ? await fotos.guardar(d.foto) : antes.foto;
      await repo.actualizarProducto(id, p);
      if (p.foto !== antes.foto) await fotos.borrar(antes.foto);
      return buscar(id);
    },

    // Quitar un producto solo lo oculta: los informes que lo usaron quedan iguales.
    async activar(id, activa) {
      if (typeof activa !== 'boolean') throw new ErrorApi(400, 'Indica si el producto está activo: true o false.');
      await buscar(id);
      await repo.activarProducto(id, activa);
      return buscar(id);
    },

    async eliminar(id) {
      const p = await buscar(id);
      const usado = () => new ErrorApi(409, 'Ese producto está en informes enviados y no se puede eliminar. Puedes quitarlo de la lista.');
      if (p.usada) throw usado();
      try { await repo.eliminarProducto(id); } catch (e) {
        if (e.code === 'ER_ROW_IS_REFERENCED_2') throw usado();
        throw e;
      }
      await fotos.borrar(p.foto);
    },
  };
}

module.exports = { servicioProductos };
