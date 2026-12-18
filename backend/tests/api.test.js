// Pruebas de integración: peticiones HTTP completas contra la API,
// con un repositorio en memoria en lugar de MySQL.
const request = require('supertest');
const { crearApp } = require('../src/app');
const { repositorioMemoria } = require('./repositorioMemoria');

const persona = (cedula, nombre) => ({ cedula, nombre, correo: 'a@b.co', telefono: '3001234567', clave: 'prueba-123' });
const informe = (cantidad = 100) => ({ fecha: '2026-01-05', lineas: [{ tareaId: 'coser', cantidad, personas: 1 }] });
let app, trabajador, otro, admin;
const con = (pedido, token) => pedido.set('Authorization', 'Bearer ' + token);

beforeEach(async () => {
  const repo = repositorioMemoria();
  app = crearApp({ repo, secreto: 'secreto-de-prueba' });
  const registrar = async (c, n) => (await request(app).post('/api/auth/registro').send(persona(c, n))).body.token;
  trabajador = await registrar('1020304', 'Ana Gil');
  otro = await registrar('1020305', 'Luis Paz');
  admin = await registrar('9000001', 'Administración');
  await repo.cambiarRol('9000001', 'admin');
});

describe('Ingreso', () => {
  test('201 al registrarse, sin devolver la contraseña', async () => {
    const r = await request(app).post('/api/auth/registro').send(persona('5550001', 'Nueva Persona'));
    expect(r.status).toBe(201);
    expect(r.body.usuario.rol).toBe('trabajador');
    expect(JSON.stringify(r.body)).not.toContain('clave');
  });
  test('409 si la cédula ya existe y 400 si los datos están mal', async () => {
    expect((await request(app).post('/api/auth/registro').send(persona('1020304', 'Ana Gil'))).status).toBe(409);
    expect((await request(app).post('/api/auth/registro').send(persona('12', 'Ana Gil'))).status).toBe(400);
  });
  test('401 con mala contraseña y 429 después de 8 intentos', async () => {
    const intentar = clave => request(app).post('/api/auth/ingreso').send({ cedula: '1020304', clave });
    for (let i = 0; i < 8; i++) expect((await intentar('mala')).status).toBe(401);
    expect((await intentar('prueba-123')).status).toBe(429);
  });
  test('401 sin token o con un token falso', async () => {
    expect((await request(app).get('/api/informes')).status).toBe(401);
    expect((await con(request(app).get('/api/informes'), 'falso')).status).toBe(401);
  });
});

describe('Informes', () => {
  test('crear, leer, actualizar y eliminar', async () => {
    const nuevo = await con(request(app).post('/api/informes'), trabajador).send(informe());
    expect(nuevo.status).toBe(201);
    expect(nuevo.body.total).toBe(1125);
    const url = '/api/informes/' + nuevo.body.id;
    expect((await con(request(app).get(url), trabajador)).body.lineas).toHaveLength(1);
    expect((await con(request(app).put(url), trabajador).send(informe(200))).body.total).toBe(2250);
    expect((await con(request(app).delete(url), trabajador)).status).toBe(204);
    expect((await con(request(app).get(url), trabajador)).status).toBe(404);
  });
  test('409 si ya hay un informe de ese día', async () => {
    await con(request(app).post('/api/informes'), trabajador).send(informe());
    expect((await con(request(app).post('/api/informes'), trabajador).send(informe())).status).toBe(409);
  });
  test('404 al abrir, cambiar o borrar el informe de otra persona', async () => {
    const { body } = await con(request(app).post('/api/informes'), trabajador).send(informe());
    const url = '/api/informes/' + body.id;
    expect((await con(request(app).get(url), otro)).status).toBe(404);
    expect((await con(request(app).put(url), otro).send(informe())).status).toBe(404);
    expect((await con(request(app).delete(url), otro)).status).toBe(404);
  });
  test('administración paga, y lo pagado ya no se puede cambiar', async () => {
    const { body } = await con(request(app).post('/api/informes'), trabajador).send(informe());
    const pagar = (token, total) => con(request(app).patch('/api/informes/estado'), token).send({ estado: 'pagado', informes: [{ id: body.id, total }] });
    expect((await pagar(trabajador, 1125)).status).toBe(403);
    expect((await pagar(admin, 999)).status).toBe(409);
    expect((await pagar(admin, 1125)).status).toBe(204);
    expect((await con(request(app).put('/api/informes/' + body.id), trabajador).send(informe())).status).toBe(409);
    expect((await con(request(app).delete('/api/informes/' + body.id), trabajador)).status).toBe(409);
  });
});

describe('Productos', () => {
  const producto = { nombre: 'Sellar bolsa', precio: 35, unidad: 'bolsa', plural: 'bolsas' };
  test('administración crea, cambia el precio, oculta y elimina', async () => {
    const nuevo = await con(request(app).post('/api/productos'), admin).send(producto);
    expect(nuevo.status).toBe(201);
    const url = '/api/productos/' + nuevo.body.id;
    expect((await con(request(app).put(url), admin).send({ ...producto, precio: 40 })).body.precio).toBe(40);
    await con(request(app).patch(url), admin).send({ activa: false });
    expect((await request(app).get('/api/productos')).body).toHaveLength(2);
    expect((await con(request(app).delete(url), admin)).status).toBe(204);
    expect((await request(app).get(url)).status).toBe(404);
  });
  test('403 si lo intenta un trabajador y 400 si el precio no sirve', async () => {
    expect((await con(request(app).post('/api/productos'), trabajador).send(producto)).status).toBe(403);
    expect((await con(request(app).post('/api/productos'), admin).send({ ...producto, precio: -1 })).status).toBe(400);
  });
  test('409 al eliminar un producto que ya está en un informe', async () => {
    await con(request(app).post('/api/informes'), trabajador).send(informe());
    expect((await con(request(app).delete('/api/productos/coser'), admin)).status).toBe(409);
  });
});
