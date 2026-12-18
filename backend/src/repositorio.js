// Todo el SQL del proyecto. Los valores van siempre aparte (con ?),
// así nadie puede inyectar SQL desde un formulario.
const aUsuario = u => u && { id: u.id, cedula: u.cedula, nombre: u.nombre, correo: u.correo, telefono: u.telefono, rol: u.rol, clave: u.clave };
const aProducto = t => t && { id: t.id, nombre: t.nombre, precio: Number(t.precio), unidad: t.unidad, plural: t.plural, foto: t.foto, activa: Boolean(t.activa), usada: Number(t.usos) > 0 };
const PRODUCTO = 'SELECT t.*, (SELECT COUNT(*) FROM informe_tareas x WHERE x.tarea_id = t.id) AS usos FROM tareas t';

function crearRepositorio(pool) {
  const consulta = async (sql, valores = [], con = pool) => (await con.execute(sql, valores))[0];

  // O se guarda todo, o no se guarda nada.
  async function transaccion(hacer) {
    const con = await pool.getConnection();
    try {
      await con.beginTransaction();
      const r = await hacer(con);
      await con.commit();
      return r;
    } catch (e) {
      await con.rollback();
      throw e;
    } finally {
      con.release();
    }
  }

  // "filtro" lo escribe este archivo, nunca el usuario.
  async function leerInformes(filtro, valores) {
    const informes = await consulta(`SELECT i.*, u.cedula, u.nombre, u.correo, u.telefono FROM informes i JOIN usuarios u ON u.id = i.usuario_id WHERE ${filtro} ORDER BY i.fecha DESC, i.id`, valores);
    const lineas = await consulta(`SELECT t.* FROM informe_tareas t JOIN informes i ON i.id = t.informe_id WHERE ${filtro} ORDER BY t.id`, valores);
    return informes.map(i => ({
      id: i.id, usuarioId: i.usuario_id, fecha: i.fecha, total: Number(i.total), estado: i.estado,
      trabajador: { cedula: i.cedula, nombre: i.nombre, correo: i.correo, telefono: i.telefono },
      lineas: lineas.filter(l => l.informe_id === i.id).map(l => ({
        tareaId: l.tarea_id, nombre: l.nombre, unidad: l.unidad, plural: l.plural,
        precio: Number(l.precio), cantidad: Number(l.cantidad), personas: l.personas, subtotal: Number(l.subtotal),
      })),
    }));
  }

  async function guardarLineas(con, informeId, lineas) {
    for (const l of lineas) {
      await consulta('INSERT INTO informe_tareas (informe_id, tarea_id, nombre, unidad, plural, precio, cantidad, personas, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [informeId, l.tareaId, l.nombre, l.unidad, l.plural, l.precio, l.cantidad, l.personas, l.subtotal], con);
    }
  }

  return {
    async probar() { await consulta('SELECT 1 AS ok'); },

    /* Usuarios */
    async usuarioPorId(id) { return aUsuario((await consulta('SELECT * FROM usuarios WHERE id = ?', [id]))[0]); },
    async usuarioPorCedula(cedula) { return aUsuario((await consulta('SELECT * FROM usuarios WHERE cedula = ?', [cedula]))[0]); },
    async crearUsuario(u) {
      const r = await consulta('INSERT INTO usuarios (cedula, nombre, correo, telefono, clave, creado_en) VALUES (?, ?, ?, ?, ?, ?)', [u.cedula, u.nombre, u.correo, u.telefono, u.clave, u.creadoEn]);
      return r.insertId;
    },
    async actualizarUsuario(id, u) {
      await consulta('UPDATE usuarios SET nombre = ?, correo = ?, telefono = ?, clave = ? WHERE id = ?', [u.nombre, u.correo, u.telefono, u.clave, id]);
    },
    async cambiarRol(cedula, rol) { return (await consulta('UPDATE usuarios SET rol = ? WHERE cedula = ?', [rol, cedula])).affectedRows; },

    /* Ingresos fallidos */
    async contarIntentos(llave, desde) { return Number((await consulta('SELECT COUNT(*) AS n FROM intentos WHERE llave = ? AND momento >= ?', [llave, desde]))[0].n); },
    async anotarIntento(llave, momento) { await consulta('INSERT INTO intentos (llave, momento) VALUES (?, ?)', [llave, momento]); },
    async borrarIntentos(llave) { await consulta('DELETE FROM intentos WHERE llave = ?', [llave]); },

    /* Productos */
    async productos(todos) { return (await consulta(`${PRODUCTO} ${todos ? '' : 'WHERE t.activa = 1'} ORDER BY t.orden, t.nombre`)).map(aProducto); },
    async productoPorId(id) { return aProducto((await consulta(`${PRODUCTO} WHERE t.id = ?`, [id]))[0]); },
    async productoPorNombre(nombre) { return aProducto((await consulta(`${PRODUCTO} WHERE LOWER(t.nombre) = LOWER(?)`, [nombre]))[0]); },
    async crearProducto(p) {
      const [{ n }] = await consulta('SELECT MAX(orden) AS n FROM tareas');
      await consulta('INSERT INTO tareas (id, nombre, precio, unidad, plural, foto, orden) VALUES (?, ?, ?, ?, ?, ?, ?)', [p.id, p.nombre, p.precio, p.unidad, p.plural, p.foto, Number(n || 0) + 1]);
    },
    async actualizarProducto(id, p) {
      await consulta('UPDATE tareas SET nombre = ?, precio = ?, unidad = ?, plural = ?, foto = ? WHERE id = ?', [p.nombre, p.precio, p.unidad, p.plural, p.foto, id]);
    },
    async activarProducto(id, activa) { await consulta('UPDATE tareas SET activa = ? WHERE id = ?', [activa ? 1 : 0, id]); },
    async eliminarProducto(id) { await consulta('DELETE FROM tareas WHERE id = ?', [id]); },

    /* Informes */
    informesDe: usuarioId => leerInformes('i.usuario_id = ?', [usuarioId]),
    informesEntre: (desde, hasta) => leerInformes('i.fecha BETWEEN ? AND ?', [desde, hasta]),
    async informePorId(id) { return (await leerInformes('i.id = ?', [id]))[0]; },

    crearInforme: inf => transaccion(async con => {
      const r = await consulta('INSERT INTO informes (usuario_id, fecha, total, actualizado_en) VALUES (?, ?, ?, ?)', [inf.usuarioId, inf.fecha, inf.total, inf.momento], con);
      await guardarLineas(con, r.insertId, inf.lineas);
      return r.insertId;
    }),

    // Devuelve false si el informe ya está pagado.
    actualizarInforme: (id, inf) => transaccion(async con => {
      const r = await consulta("UPDATE informes SET total = ?, actualizado_en = ? WHERE id = ? AND estado = 'pendiente'", [inf.total, inf.momento, id], con);
      if (!r.affectedRows) return false;
      await consulta('DELETE FROM informe_tareas WHERE informe_id = ?', [id], con);
      await guardarLineas(con, id, inf.lineas);
      return true;
    }),

    // Las tareas del informe se borran solas (ON DELETE CASCADE).
    async eliminarInforme(id) { return (await consulta("DELETE FROM informes WHERE id = ? AND estado = 'pendiente'", [id])).affectedRows > 0; },

    // Cambia todos o ninguno. "siNo" lanza el error si alguno ya no es como lo vio administración.
    cambiarEstado: (informes, estado, { momento, adminId }, siNo) => transaccion(async con => {
      const pagar = estado === 'pagado';
      for (const i of informes) {
        const r = await consulta('UPDATE informes SET estado = ?, pagado_en = ?, pagado_por = ? WHERE id = ? AND estado = ? AND total = ?',
          [estado, pagar ? momento : null, pagar ? adminId : null, i.id, pagar ? 'pendiente' : 'pagado', i.total], con);
        if (!r.affectedRows) siNo();
      }
    }),
  };
}

module.exports = { crearRepositorio };
