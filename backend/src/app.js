// Arma la aplicación. Recibe el repositorio como parámetro para que las
// pruebas puedan usar uno en memoria en vez de MySQL.
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const { crearRutas } = require('./rutas');
const { servicioUsuarios } = require('./servicios/usuarios');
const { servicioProductos } = require('./servicios/productos');
const { servicioInformes } = require('./servicios/informes');
const { servicioFotos } = require('./servicios/fotos');

const SUBIDAS = path.join(__dirname, '..', 'subidas');
const PAGINA = path.join(__dirname, '..', '..', 'frontend', 'dist');

function crearApp({ repo, secreto, origenes = [], fotos = servicioFotos(SUBIDAS) }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: origenes }));
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', crearRutas({
    repo,
    usuarios: servicioUsuarios(repo, secreto),
    productos: servicioProductos(repo, fotos),
    informes: servicioInformes(repo),
  }));
  app.use('/subidas', express.static(SUBIDAS));

  // En la nube, el mismo servidor entrega la página ya construida (npm run build).
  if (fs.existsSync(PAGINA)) app.use(express.static(PAGINA));

  // Todos los errores terminan aquí y salen con la misma forma: { error: "..." }
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (Number.isInteger(err.codigo)) return res.status(err.codigo).json({ error: err.message });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'El JSON enviado no es válido.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Lo que enviaste pesa demasiado.' });
    console.error(err);
    if (['ECONNREFUSED', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR', 'ER_NO_SUCH_TABLE'].includes(err.code)) {
      return res.status(503).json({ error: 'No se pudo usar la base de datos. Revisa que MySQL esté encendido y ejecuta "npm run preparar".' });
    }
    return res.status(500).json({ error: 'Algo falló en el servidor. Intenta de nuevo.' });
  });
  return app;
}

module.exports = { crearApp };
