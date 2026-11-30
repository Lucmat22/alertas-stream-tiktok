const http = require('node:http');

const PUERTO = process.env.PORT || 3000;
const BASE = process.env.BASE || `http://127.0.0.1:${PUERTO}`;

const secuencia = [
  { tipo: 'seguidor', usuario: 'valen_juega', detalle: '' },
  { tipo: 'like', usuario: 'nico_quiteno', detalle: '' },
  { tipo: 'like', usuario: 'nico_quiteno', detalle: '' },
  { tipo: 'like', usuario: 'nico_quiteno', detalle: '' },
  { tipo: 'like', usuario: 'maria_stream', detalle: '' },
  { tipo: 'regalo', usuario: 'dani_gamer', detalle: 'Rosa' },
  { tipo: 'comentario', usuario: 'sofia_ve', detalle: 'Saludos desde el Valle' },
  { tipo: 'regalo', usuario: 'valen_juega', detalle: 'Corazon' },
  { tipo: 'comentario', usuario: 'nico_quiteno', detalle: 'Buena partida' },
  { tipo: 'seguidor', usuario: 'leo_fans', detalle: '' }
];

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enviar(evento) {
  return new Promise((resolve, reject) => {
    const url = new URL('/eventos', BASE);
    const cuerpo = JSON.stringify(evento);
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(cuerpo) }
      },
      (res) => {
        let datos = '';
        res.on('data', (chunk) => {
          datos += chunk;
        });
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(datos);
          else reject(new Error(`POST /eventos respondio ${res.statusCode}: ${datos}`));
        });
      }
    );
    req.on('error', reject);
    req.write(cuerpo);
    req.end();
  });
}

async function main() {
  console.log(`Enviando ${secuencia.length} eventos a ${BASE}`);
  for (const evento of secuencia) {
    await enviar(evento);
    console.log(`OK ${evento.tipo} de ${evento.usuario}`);
    await esperar(700);
  }
  console.log('Simulacion terminada');
}

main().catch((err) => {
  console.error(`Error en el simulador: ${err.message}`);
  process.exit(1);
});
