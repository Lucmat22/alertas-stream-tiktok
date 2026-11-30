# Alertas para stream en TikTok LIVE

Sistema de alertas para directos de TikTok LIVE en Node.js puro, sin dependencias externas: solo módulos nativos (`node:http`, `node:fs`, `node:path`). Un servidor recibe los eventos del LIVE, los ordena en una cola y los muestra de uno en uno en una página overlay pensada para OBS, con su frase de voz lista para leerse en el navegador.

Es la versión generalizada del sistema que uso en mis directos como Lucmat22 (stream.lucmatek.com): cuando alguien sigue la cuenta, manda un regalo o deja likes y comentarios, en pantalla tiene que aparecer una alerta grande al instante, sin recargar nada y sin que dos alertas se pisen entre sí. Aquí esa idea está reconstruida desde cero, con usuarios de ejemplo ficticios y sin conexión real a TikTok, para poder probarla completa en local.

## El problema

En un directo las cosas pasan a la vez: entra un seguidor mientras llueven likes y alguien manda un regalo. Si cada evento se muestra en cuanto llega, las alertas se enciman y se pierde justo la del regalo, que es la que más importa destacar. Además, en OBS la fuente tiene que ser una página con fondo transparente que no distraiga cuando no pasa nada.

La solución de este proyecto: todo evento entra a una cola FIFO, el overlay muestra una sola alerta durante una duración configurable y recién entonces pasa a la siguiente. Los likes de un mismo usuario que están en espera se agrupan en una sola alerta con contador, para que una racha de likes no bloquee la cola durante minutos.

## Qué demuestra

- Servidor HTTP en Node.js puro, sin frameworks ni paquetes de npm: rutas, JSON, archivos estáticos y SSE escritos a mano.
- Tiempo real con Server-Sent Events (`EventSource` en el navegador): el overlay recibe cada alerta cuando se activa, sin polling.
- Una cola de alertas como módulo propio y testeable: orden FIFO, una alerta activa a la vez, avance al expirar la duración y agrupación de likes por usuario.
- Validación de eventos en un módulo separado: tipos permitidos y campos requeridos, con errores claros que el servidor devuelve como `400`.
- Frases de voz configurables con placeholders (`{usuario}`, `{detalle}`, `{cantidad}`), sustituidos por una función pura que también está cubierta por tests y que el overlay lee con `speechSynthesis`.
- Tests automáticos con el runner nativo de Node (`node:test`) y un simulador que ejercita todo el flujo sin TikTok real.

## Cómo funciona

### Endpoints

| Ruta | Método | Qué hace |
| --- | --- | --- |
| `/` | GET | Página overlay para OBS (fondo transparente). |
| `/panel` | GET | Panel de control para disparar eventos de prueba y ajustar la duración. |
| `/eventos` | POST | Recibe un evento del LIVE en JSON. Responde `201` si es válido y `400` si no. |
| `/stream` | GET | Canal SSE: emite `conectado`, `alerta` (con su frase ya armada) y `estado`. |
| `/estado` | GET | Estado actual de la cola en JSON: alerta activa y pendientes. |
| `/config` | GET | Configuración vigente (`config.json`). |
| `/configuracion` | POST | Ajusta la duración por alerta en milisegundos (entre 1000 y 60000). |

Un evento se ve así:

```json
{ "tipo": "regalo", "usuario": "dani_gamer", "detalle": "Rosa" }
```

Los tipos válidos son `seguidor`, `regalo`, `like` y `comentario`. `usuario` es obligatorio y `detalle` es opcional: en un regalo suele ser el nombre del regalo y en un comentario, el texto del mensaje.

### La cola

Cada evento válido se convierte en una alerta y entra al final de la cola. Un proceso interno revisa la cola cada 250 ms: si no hay alerta activa, activa la primera y la emite por SSE; cuando pasa su duración, la retira y activa la siguiente. Si llegan likes de un usuario que ya tiene una alerta de likes en espera, no se crea otra: se suma 1 a su `cantidad`.

### Frases de voz

En `config.json` vive la configuración:

```json
{
  "duracionMs": 5000,
  "frases": {
    "seguidor": "Gracias por seguirme, {usuario}",
    "regalo": "Gracias por el regalo, {usuario}. Enviaste {detalle}",
    "like": "{usuario} lleva {cantidad} likes. Gracias por el apoyo",
    "comentario": "{usuario} dice: {detalle}"
  }
}
```

Al activarse una alerta, el servidor arma su frase sustituyendo los placeholders con los datos del evento y la manda junto a la alerta por SSE. El overlay la muestra en pantalla y, si el navegador lo permite, la lee en voz alta con `speechSynthesis`. Cambiar las frases es editar ese archivo y reiniciar el servidor; no hay que tocar código.

## Cómo ejecutarlo

Requiere Node.js 18 o superior. No hay dependencias que instalar.

```bash
npm start
```

- Overlay para OBS: http://localhost:3000 — en OBS se agrega como fuente de navegador, con fondo transparente.
- Panel de control: http://localhost:3000/panel

Puerto alternativo:

```bash
PORT=4000 npm start
```

## Probarlo con el simulador

Con el servidor levantado en una terminal, en otra:

```bash
npm run simulador
```

El simulador (`scripts/simulador.js`, también en Node puro) envía 10 eventos de ejemplo en secuencia, con usuarios ficticios: un seguidor, una racha de likes de dos usuarios, dos regalos y dos comentarios, dejando 700 ms entre envíos. En el overlay se ve cómo la cola los muestra de uno en uno y cómo los tres likes del mismo usuario llegan agrupados en una sola alerta con cantidad 3.

También se puede enviar un evento a mano:

```bash
curl -X POST http://localhost:3000/eventos -H "Content-Type: application/json" -d '{"tipo":"regalo","usuario":"dani_gamer","detalle":"Rosa"}'
```

Y uno inválido, para ver el `400`:

```bash
curl -X POST http://localhost:3000/eventos -H "Content-Type: application/json" -d '{"tipo":"donacion","usuario":""}'
```

## Tests

```bash
npm test
```

24 tests: la cola (orden FIFO, una alerta activa a la vez, avance al expirar, agrupación de likes, vaciado), la validación de eventos (los cuatro tipos válidos, tipos inválidos, campos requeridos, cuerpos que no son objetos, recorte de espacios) y la sustitución de frases (uno o varios placeholders, placeholders sin dato, repeticiones y las frases de la configuración real del repo).

## Verificación en local

Verificado con el servidor levantado en el puerto 3217:

1. `GET /` responde `200` con el overlay y `GET /panel` responde `200` con el panel.
2. `POST /eventos` con un regalo válido responde `201` y `{"ok":true,...}`; el mismo endpoint con tipo inválido y usuario vacío responde `400` con los errores.
3. `GET /stream` responde `200` con `Content-Type: text/event-stream`, emite `conectado` al abrir y `alerta` con la frase armada cuando se activa una alerta.
4. El simulador envía sus 10 eventos sin errores y `GET /estado` refleja la alerta activa y las pendientes.

## Estructura

```
server.js                  Servidor HTTP, rutas, SSE y proceso de la cola
config.json                Duracion por alerta y frases por tipo de evento
src/cola.js                Cola FIFO de alertas con agrupacion de likes
src/eventos.js             Tipos validos y validacion de eventos
src/frases.js              Sustitucion de placeholders y frase por evento
public/index.html          Overlay para OBS
public/panel.html          Panel de control
public/overlay.js          Cliente SSE del overlay y lectura por voz
public/panel.js            Envio de eventos de prueba y ajuste de duracion
public/style.css           Estilos del overlay (transparente) y del panel
scripts/simulador.js       Simulador de eventos de ejemplo en Node puro
test/                      Tests de cola, eventos y frases
```

## Alcance real

- Funciona: recepción y validación de eventos, cola con una alerta activa, agrupación de likes en espera, SSE hacia el overlay, frases con placeholders leídas por el navegador, panel de prueba y ajuste de duración en caliente.
- La entrada de eventos es un POST genérico: conectar una fuente real de TikTok LIVE significa traducir sus eventos a ese mismo JSON, sin cambiar la cola ni el overlay.
- Sin persistencia: si el servidor se reinicia, la cola se pierde. Sin autenticación en `/eventos`: en un despliegue real iría detrás de un proxy o con una clave compartida.
- La lectura por voz depende del navegador de la fuente de OBS y de las voces que tenga instaladas el sistema.

## Licencia

MIT
