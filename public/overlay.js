const caja = document.getElementById('alerta');
const tipoEl = document.getElementById('alerta-tipo');
const usuarioEl = document.getElementById('alerta-usuario');
const detalleEl = document.getElementById('alerta-detalle');
const fraseEl = document.getElementById('alerta-frase');
const sinAlertas = document.getElementById('sin-alertas');
let temporizador = null;

const etiquetas = {
  seguidor: 'Nuevo seguidor',
  regalo: 'Regalo recibido',
  like: 'Likes',
  comentario: 'Comentario'
};

function hablar(texto) {
  if (!texto || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const voz = new SpeechSynthesisUtterance(texto);
  voz.lang = 'es-ES';
  window.speechSynthesis.speak(voz);
}

function mostrar(alerta) {
  clearTimeout(temporizador);
  tipoEl.textContent = etiquetas[alerta.tipo] || alerta.tipo;
  usuarioEl.textContent = alerta.usuario || '';
  if (alerta.tipo === 'like' && alerta.cantidad > 1) {
    detalleEl.textContent = `${alerta.cantidad} likes`;
  } else {
    detalleEl.textContent = alerta.detalle || '';
  }
  fraseEl.textContent = alerta.frase || '';
  caja.classList.remove('oculta', 'visible');
  void caja.offsetWidth;
  caja.classList.add('visible');
  sinAlertas.style.display = 'none';
  hablar(alerta.frase);
  const duracion = alerta.duracionMs || 5000;
  temporizador = setTimeout(() => {
    caja.classList.add('oculta');
    caja.classList.remove('visible');
    sinAlertas.style.display = '';
  }, duracion);
}

const fuente = new EventSource('/stream');
fuente.addEventListener('alerta', (evento) => {
  try {
    mostrar(JSON.parse(evento.data));
  } catch {
    return;
  }
});
