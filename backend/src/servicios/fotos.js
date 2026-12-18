const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { ErrorApi } = require('../errores');

// Guarda las fotos de los productos en backend/subidas.
// Llegan como JPG en base64 y el nombre lo pone el servidor.
function servicioFotos(carpeta) {
  return {
    async guardar(datos) {
      const base64 = typeof datos === 'string' && /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(datos)?.[1];
      const bytes = Buffer.from(base64 || '', 'base64');
      const esJpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      if (!esJpg || bytes.length > 500000) throw new ErrorApi(400, 'Esa foto no se pudo usar. Prueba con otra imagen.');
      const nombre = crypto.randomBytes(8).toString('hex') + '.jpg';
      await fs.mkdir(carpeta, { recursive: true });
      await fs.writeFile(path.join(carpeta, nombre), bytes);
      return 'subidas/' + nombre;
    },
    async borrar(foto) {
      if (/^subidas\/[0-9a-f]{16}\.jpg$/.test(foto)) await fs.rm(path.join(carpeta, path.basename(foto)), { force: true });
    },
  };
}

module.exports = { servicioFotos };
