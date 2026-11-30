const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { ColaAlertas } = require('./src/cola');
const { validarEvento } = require('./src/eventos');
const { fraseParaEvento } = require('./src/frases');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const CONFIG_PATH = path.join(__dirname, 'config.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function leerConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch {
    return { duracionMs: 5000, frases: {} };
  }
}

const config = leerConfig();
const cola = new ColaAlertas({ duracionMs: config.duracionMs || 5000 });
const clientesSse = new Set();

function enviarJson(res, estado, obj) {
  const cuerpo = JSON.stringify(obj);
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(cuerpo);
}

function difundir(nombre, datos) {
  const payload = `event: ${nombre}\ndata: ${JSON.stringify(datos)}\n\n`;
  for (const res of clientesSse) {
    try {
      res.write(payload);
    } catch {
      clientesSse.delete(res);
    }
  }
}

function procesarCola() {
  const anterior = cola.actual();
  const nueva = cola.procesar();
  if (nueva) {
    const frase = fraseParaEvento(config, nueva);
    difundir('alerta', { ...nueva, frase, duracionMs: cola.duracionMs });
    difundir('estado', { activa: cola.actual(), pendientes: cola.enEspera() });
    return;
  }
  if (anterior && !cola.actual()) {
    difundir('estado', { activa: null, pendientes: cola.enEspera() });
  }
}

setInterval(procesarCola, 250).unref();

function servirEstatico(req, res) {
  let urlPath = req.url.split('?')[0];
  if (urlPath === '/') urlPath = '/index.html';
  if (urlPath === '/panel') urlPath = '/panel.html';
  const filePath = path.join(PUBLIC_DIR, path.normalize(urlPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('No encontrado');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const ruta = req.url.split('?')[0];
  if (req.method === 'GET' && ruta === '/config') {
    enviarJson(res, 200, leerConfig());
    return;
  }
  if (req.method === 'GET' && ruta === '/estado') {
    enviarJson(res, 200, { activa: cola.actual(), pendientes: cola.enEspera(), duracionMs: cola.duracionMs });
    return;
  }
  if (req.method === 'GET' && ruta === '/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive'
    });
    res.write('event: conectado\ndata: {"ok":true}\n\n');
    clientesSse.add(res);
    req.on('close', () => clientesSse.delete(res));
    return;
  }
  if (req.method === 'POST' && ruta === '/eventos') {
    let cuerpo = '';
    req.on('data', (chunk) => {
      cuerpo += chunk;
      if (cuerpo.length > 100000) req.destroy();
    });
    req.on('end', () => {
      let datos;
      try {
        datos = JSON.parse(cuerpo || '{}');
      } catch {
        enviarJson(res, 400, { ok: false, errores: ['json invalido'] });
        return;
      }
      const resultado = validarEvento(datos);
      if (!resultado.valido) {
        enviarJson(res, 400, { ok: false, errores: resultado.errores });
        return;
      }
      const alerta = cola.encolar(resultado.evento);
      procesarCola();
      enviarJson(res, 201, { ok: true, alerta });
    });
    return;
  }
  if (req.method === 'POST' && ruta === '/configuracion') {
    let cuerpo = '';
    req.on('data', (chunk) => {
      cuerpo += chunk;
    });
    req.on('end', () => {
      try {
        const datos = JSON.parse(cuerpo || '{}');
        if (typeof datos.duracionMs === 'number' && datos.duracionMs >= 1000 && datos.duracionMs <= 60000) {
          cola.duracionMs = datos.duracionMs;
        }
        enviarJson(res, 200, { ok: true, duracionMs: cola.duracionMs });
      } catch {
        enviarJson(res, 400, { ok: false, errores: ['json invalido'] });
      }
    });
    return;
  }
  servirEstatico(req, res);
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Servidor de alertas en puerto ${PORT}`);
  });
}

module.exports = { server, leerConfig, cola };
