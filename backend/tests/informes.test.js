// Prueba unitaria del servicio de informes con un repositorio simulado (mock).
const { servicioInformes } = require('../src/servicios/informes');

const yo = { id: 7, rol: 'trabajador' };
const coser = { id: 'coser', nombre: 'Coser', precio: 11.25, unidad: 'esponja', plural: 'esponjas' };
let repo, servicio;

beforeEach(() => {
  repo = {
    productos: jest.fn().mockResolvedValue([coser]),
    crearInforme: jest.fn().mockResolvedValue(1),
    informePorId: jest.fn().mockResolvedValue({ id: 1, usuarioId: 7, estado: 'pendiente', total: 1125 }),
    actualizarInforme: jest.fn().mockResolvedValue(true),
  };
  servicio = servicioInformes(repo);
});

test('usa el precio de la base aunque el navegador mande otro', async () => {
  await servicio.crear(yo, { fecha: '2026-01-05', lineas: [{ tareaId: 'coser', cantidad: 100, personas: 1, precio: 9999 }] });
  expect(repo.crearInforme.mock.calls[0][0]).toMatchObject({ usuarioId: 7, total: 1125 });
});

test('avisa si el precio cambió mientras se llenaba el informe', async () => {
  const pedido = { fecha: '2026-01-05', total: 1000, lineas: [{ tareaId: 'coser', cantidad: 100, personas: 1 }] };
  await expect(servicio.crear(yo, pedido)).rejects.toMatchObject({ codigo: 409 });
  expect(repo.crearInforme).not.toHaveBeenCalled();
});

test('no deja cambiar un informe pagado', async () => {
  repo.informePorId.mockResolvedValue({ id: 1, usuarioId: 7, estado: 'pagado' });
  await expect(servicio.actualizar(yo, 1, {})).rejects.toMatchObject({ codigo: 409 });
  expect(repo.actualizarInforme).not.toHaveBeenCalled();
});
