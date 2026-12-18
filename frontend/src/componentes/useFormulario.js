import { useState } from 'react';

// Maneja un formulario: valores, revisión antes de enviar, error y botón ocupado.
// "reglas" es { campo: función que devuelve el error o '' }.
export function useFormulario(inicial, reglas, enviar) {
  const [valores, setValores] = useState(inicial);
  const [error, setError] = useState({ campo: '', texto: '' });
  const [ocupado, setOcupado] = useState(false);

  const campo = (nombre, limpiar = v => v) => ({
    valor: valores[nombre],
    cambiar: v => { setValores(a => ({ ...a, [nombre]: limpiar(v) })); setError({ campo: '', texto: '' }); },
    error: error.campo === nombre,
  });

  async function alEnviar(e) {
    e.preventDefault();
    const actuales = typeof reglas === 'function' ? reglas(valores) : reglas;
    for (const [nombre, regla] of Object.entries(actuales)) {
      const texto = regla(valores[nombre]);
      if (texto) return setError({ campo: nombre, texto });
    }
    setOcupado(true);
    try { await enviar(valores); } catch (err) { setError({ campo: '', texto: err.message }); }
    setOcupado(false);
  }
  return { valores, setValores, campo, error: error.texto, setError, ocupado, alEnviar };
}
