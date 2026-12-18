// Un error que la persona sí debe leer, con su código HTTP.
class ErrorApi extends Error {
  constructor(codigo, mensaje) {
    super(mensaje);
    this.codigo = codigo;
  }
}

module.exports = { ErrorApi };
