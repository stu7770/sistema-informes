const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ErrorApi } = require('../errores');
const { ahora } = require('../calculos');
const validar = require('../validaciones');

const publico = u => ({ cedula: u.cedula, nombre: u.nombre, correo: u.correo, telefono: u.telefono, rol: u.rol });
const VENTANA = 15 * 60; // segundos
const MAXIMO = 8;

function servicioUsuarios(repo, secreto) {
  const firmar = id => jwt.sign({ sub: String(id) }, secreto, { expiresIn: '10h' });

  return {
    publico,

    async registrar(d = {}) {
      const u = { cedula: validar.cedula(d.cedula), ...validar.contacto(d) };
      u.clave = await bcrypt.hash(validar.clave(d.clave), 10);
      u.creadoEn = ahora();
      try {
        const id = await repo.crearUsuario(u);
        return { token: firmar(id), usuario: publico(await repo.usuarioPorId(id)) };
      } catch (e) {
        if (e.code === 'ER_DUP_ENTRY') throw new ErrorApi(409, 'Ya existe un perfil con esa cédula. Ingresa con tu contraseña.');
        throw e;
      }
    },

    async ingresar(d = {}, ip = '') {
      const cedula = validar.texto(d.cedula).slice(0, 20), llave = `${cedula}|${ip}`.slice(0, 100);
      const segundos = Math.floor(Date.now() / 1000);
      if (await repo.contarIntentos(llave, segundos - VENTANA) >= MAXIMO) throw new ErrorApi(429, 'Demasiados intentos fallidos. Espera 15 minutos y vuelve a intentar.');
      const u = await repo.usuarioPorCedula(cedula);
      if (!u || typeof d.clave !== 'string' || !(await bcrypt.compare(d.clave, u.clave))) {
        await repo.anotarIntento(llave, segundos);
        throw new ErrorApi(401, 'La cédula o la contraseña no coinciden. Revísalas e intenta otra vez.');
      }
      await repo.borrarIntentos(llave);
      return { token: firmar(u.id), usuario: publico(u) };
    },

    // El rol se lee de la base en cada petición: no se confía en lo que diga el navegador.
    async usuarioDelToken(token) {
      let id;
      try { id = Number(jwt.verify(token, secreto, { algorithms: ['HS256'] }).sub); } catch { id = 0; }
      const u = id ? await repo.usuarioPorId(id) : null;
      if (!u) throw new ErrorApi(401, 'Tu sesión se cerró. Vuelve a ingresar.');
      return u;
    },

    async actualizarPerfil(yo, d = {}) {
      const u = { ...validar.contacto(d), clave: yo.clave };
      if (d.claveNueva) {
        if (typeof d.claveActual !== 'string' || !(await bcrypt.compare(d.claveActual, yo.clave))) throw new ErrorApi(400, 'La contraseña actual no es correcta.');
        u.clave = await bcrypt.hash(validar.clave(d.claveNueva), 10);
      }
      await repo.actualizarUsuario(yo.id, u);
      return publico(await repo.usuarioPorId(yo.id));
    },
  };
}

module.exports = { servicioUsuarios };
