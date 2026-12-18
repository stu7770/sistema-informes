// Pruebas unitarias: reglas de dinero, fechas y validaciones.
const { calcularGanancia, sumar, hoy } = require('../src/calculos');
const validar = require('../src/validaciones');

describe('Cálculo de la ganancia', () => {
  test('multiplica el precio por la cantidad', () => {
    expect(calcularGanancia(11.25, 2400, 1)).toBe(27000);
  });
  test('divide en partes iguales si la tarea la hicieron varias personas', () => {
    expect(calcularGanancia(600, 50, 2)).toBe(15000);
  });
  test('redondea a centavos y suma el día', () => {
    expect(calcularGanancia(10.5, 10, 3)).toBe(35);
    expect(calcularGanancia(100, 1, 3)).toBe(33.33);
    expect(sumar([{ subtotal: 0.1 }, { subtotal: 0.2 }])).toBe(0.3);
  });
});

describe('Fecha de Colombia', () => {
  test('a las 11 p. m. en Bogotá todavía es el mismo día, aunque en Londres ya sea mañana', () => {
    expect(hoy(new Date('2026-12-19T04:00:00Z'))).toBe('2026-12-18');
  });
});

describe('Validaciones', () => {
  test.each([['cantidad negativa', -5, 1], ['cantidad como texto', '10', 1], ['cero personas', 10, 0], ['media persona', 10, 1.5]])('rechaza %s', (_, cantidad, personas) => {
    expect(() => validar.lineas([{ tareaId: 'coser', cantidad, personas }])).toThrow('Revisa las cantidades');
  });
  test('rechaza una fecha que no existe y una futura', () => {
    expect(() => validar.fecha('2026-02-30')).toThrow('no es válida');
    expect(() => validar.fechaTrabajada('2999-01-01')).toThrow('hoy o anterior');
  });
});
