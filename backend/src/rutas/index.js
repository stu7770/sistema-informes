// Las direcciones de la API. Cada una llama a un servicio y responde en JSON.
const express = require('express');
const { ErrorApi } = require('../errores');

function crearRutas({ repo, usuarios, productos, informes }) {
  const r = express.Router();

  /* Quién hace la petición */
  async function sesion(req, res, next) {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1];
    if (!token) throw new ErrorApi(401, 'Debes ingresar para hacer esto.');
    req.usuario = await usuarios.usuarioDelToken(token);
    next();
  }
  const solo = rol => (req, res, next) => {
    if (req.usuario.rol !== rol) throw new ErrorApi(403, 'Tu cuenta no tiene permiso para hacer esto.');
    next();
  };
  const admin = [sesion, solo('admin')];

  r.get('/salud', async (req, res) => { await repo.probar(); res.json({ estado: 'ok', baseDeDatos: 'conectada' }); });

  /* Ingreso y perfil */
  r.post('/auth/registro', async (req, res) => { res.status(201).json(await usuarios.registrar(req.body)); });
  r.post('/auth/ingreso', async (req, res) => { res.json(await usuarios.ingresar(req.body, req.ip)); });
  r.get('/perfil', sesion, (req, res) => { res.json(usuarios.publico(req.usuario)); });
  r.put('/perfil', sesion, async (req, res) => { res.json(await usuarios.actualizarPerfil(req.usuario, req.body)); });

  /* Productos */
  r.get('/productos', async (req, res) => { res.json(await productos.listar(false)); });
  r.get('/productos/todos', admin, async (req, res) => { res.json(await productos.listar(true)); });
  r.get('/productos/:id', async (req, res) => { res.json(await productos.buscar(req.params.id)); });
  r.post('/productos', admin, async (req, res) => { res.status(201).json(await productos.crear(req.body)); });
  r.put('/productos/:id', admin, async (req, res) => { res.json(await productos.actualizar(req.params.id, req.body)); });
  r.patch('/productos/:id', admin, async (req, res) => { res.json(await productos.activar(req.params.id, req.body?.activa)); });
  r.delete('/productos/:id', admin, async (req, res) => { await productos.eliminar(req.params.id); res.status(204).end(); });

  /* Informes */
  r.get('/informes', sesion, async (req, res) => { res.json(await informes.listar(req.usuario, req.query)); });
  r.patch('/informes/estado', admin, async (req, res) => { await informes.cambiarEstado(req.usuario, req.body); res.status(204).end(); });
  r.get('/informes/:id', sesion, async (req, res) => { res.json(await informes.buscar(req.usuario, req.params.id)); });
  r.post('/informes', sesion, solo('trabajador'), async (req, res) => { res.status(201).json(await informes.crear(req.usuario, req.body)); });
  r.put('/informes/:id', sesion, async (req, res) => { res.json(await informes.actualizar(req.usuario, req.params.id, req.body)); });
  r.delete('/informes/:id', sesion, async (req, res) => { await informes.eliminar(req.usuario, req.params.id); res.status(204).end(); });

  r.use((req, res) => { res.status(404).json({ error: 'Esa dirección de la API no existe.' }); });
  return r;
}

module.exports = { crearRutas };
