const test = require('node:test');
const assert = require('node:assert/strict');
const { formatearFrase, fraseParaEvento } = require('../src/frases');

const config = {
  duracionMs: 5000,
  frases: {
    seguidor: 'Gracias por seguirme, {usuario}',
    regalo: 'Gracias por el regalo, {usuario}. Enviaste {detalle}',
    like: '{usuario} lleva {cantidad} likes. Gracias por el apoyo',
    comentario: '{usuario} dice: {detalle}'
  }
};

test('sustituye el placeholder de usuario', () => {
  assert.equal(formatearFrase('Hola, {usuario}', { usuario: 'ana_ejemplo' }), 'Hola, ana_ejemplo');
});

test('sustituye varios placeholders en la misma frase', () => {
  const frase = formatearFrase('{usuario} envio {regalo}', { usuario: 'beto_ejemplo', regalo: 'Rosa' });
  assert.equal(frase, 'beto_ejemplo envio Rosa');
});

test('un placeholder sin dato queda vacio', () => {
  assert.equal(formatearFrase('Hola {usuario} {detalle}', { usuario: 'ana_ejemplo' }), 'Hola ana_ejemplo ');
});

test('repite la sustitucion si el placeholder aparece dos veces', () => {
  assert.equal(formatearFrase('{usuario} y otra vez {usuario}', { usuario: 'ana_ejemplo' }), 'ana_ejemplo y otra vez ana_ejemplo');
});

test('fraseParaEvento usa la frase del tipo seguidor', () => {
  const frase = fraseParaEvento(config, { tipo: 'seguidor', usuario: 'ana_ejemplo', detalle: '', cantidad: 1 });
  assert.equal(frase, 'Gracias por seguirme, ana_ejemplo');
});

test('fraseParaEvento incluye el detalle del regalo', () => {
  const frase = fraseParaEvento(config, { tipo: 'regalo', usuario: 'beto_ejemplo', detalle: 'Rosa', cantidad: 1 });
  assert.equal(frase, 'Gracias por el regalo, beto_ejemplo. Enviaste Rosa');
});

test('fraseParaEvento incluye la cantidad agrupada de likes', () => {
  const frase = fraseParaEvento(config, { tipo: 'like', usuario: 'nico_ejemplo', detalle: '', cantidad: 7 });
  assert.equal(frase, 'nico_ejemplo lleva 7 likes. Gracias por el apoyo');
});

test('fraseParaEvento con tipo sin frase devuelve texto vacio', () => {
  const frase = fraseParaEvento(config, { tipo: 'otro', usuario: 'ana_ejemplo', detalle: '', cantidad: 1 });
  assert.equal(frase, '');
});

test('fraseParaEvento funciona con la configuracion real del repo', () => {
  const real = require('../config.json');
  const frase = fraseParaEvento(real, { tipo: 'comentario', usuario: 'sofia_ejemplo', detalle: 'Buena partida', cantidad: 1 });
  assert.equal(frase, 'sofia_ejemplo dice: Buena partida');
});
