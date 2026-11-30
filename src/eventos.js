const TIPOS_VALIDOS = ['seguidor', 'regalo', 'like', 'comentario'];

function validarEvento(entrada) {
  const errores = [];
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) {
    return { valido: false, errores: ['cuerpo debe ser un objeto'], evento: null };
  }
  const tipo = typeof entrada.tipo === 'string' ? entrada.tipo.trim() : '';
  const usuario = typeof entrada.usuario === 'string' ? entrada.usuario.trim() : '';
  const detalle = entrada.detalle === undefined || entrada.detalle === null ? '' : String(entrada.detalle).trim();
  if (!tipo) errores.push('tipo requerido');
  else if (!TIPOS_VALIDOS.includes(tipo)) errores.push('tipo invalido');
  if (!usuario) errores.push('usuario requerido');
  if (errores.length > 0) return { valido: false, errores, evento: null };
  return { valido: true, errores: [], evento: { tipo, usuario, detalle } };
}

module.exports = { TIPOS_VALIDOS, validarEvento };
