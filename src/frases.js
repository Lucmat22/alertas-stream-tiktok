function formatearFrase(plantilla, datos = {}) {
  return String(plantilla || '').replace(/\{(\w+)\}/g, (coincidencia, clave) => {
    if (datos[clave] === undefined || datos[clave] === null) return '';
    return String(datos[clave]);
  });
}

function fraseParaEvento(config, evento) {
  const frases = (config && config.frases) || {};
  const plantilla = frases[evento.tipo] || '';
  const datos = {
    usuario: evento.usuario || '',
    detalle: evento.detalle || '',
    regalo: evento.detalle || '',
    tipo: evento.tipo || '',
    cantidad: evento.cantidad || 1
  };
  return formatearFrase(plantilla, datos);
}

module.exports = { formatearFrase, fraseParaEvento };
