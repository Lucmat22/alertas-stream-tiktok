const formEvento = document.getElementById('form-evento');
const resultadoEvento = document.getElementById('resultado-evento');
const formConfig = document.getElementById('form-config');
const resultadoConfig = document.getElementById('resultado-config');
const estadoEl = document.getElementById('estado');
const botonEstado = document.getElementById('boton-estado');

formEvento.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const datos = {
    tipo: document.getElementById('campo-tipo').value,
    usuario: document.getElementById('campo-usuario').value,
    detalle: document.getElementById('campo-detalle').value
  };
  const respuesta = await fetch('/eventos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos)
  });
  const cuerpo = await respuesta.json();
  resultadoEvento.textContent = respuesta.ok ? `Evento aceptado: ${cuerpo.alerta.tipo} de ${cuerpo.alerta.usuario}` : `Error: ${(cuerpo.errores || []).join(', ')}`;
  await cargarEstado();
});

formConfig.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const duracionMs = Number(document.getElementById('campo-duracion').value);
  const respuesta = await fetch('/configuracion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ duracionMs })
  });
  const cuerpo = await respuesta.json();
  resultadoConfig.textContent = respuesta.ok ? `Duracion guardada: ${cuerpo.duracionMs} ms` : 'No se pudo guardar';
});

async function cargarEstado() {
  const respuesta = await fetch('/estado');
  const cuerpo = await respuesta.json();
  estadoEl.textContent = JSON.stringify(cuerpo, null, 2);
}

botonEstado.addEventListener('click', cargarEstado);
cargarEstado();
