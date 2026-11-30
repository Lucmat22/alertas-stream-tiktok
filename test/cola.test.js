const test = require('node:test');
const assert = require('node:assert/strict');
const { ColaAlertas } = require('../src/cola');

test('la cola respeta el orden FIFO', () => {
  const cola = new ColaAlertas({ duracionMs: 5000 });
  cola.encolar({ tipo: 'seguidor', usuario: 'ana_ejemplo', detalle: '' });
  cola.encolar({ tipo: 'regalo', usuario: 'beto_ejemplo', detalle: 'Rosa' });
  cola.encolar({ tipo: 'comentario', usuario: 'carla_ejemplo', detalle: 'Hola' });
  const primera = cola.procesar(1000);
  assert.equal(primera.usuario, 'ana_ejemplo');
  const segunda = cola.avanzar(2000);
  assert.equal(segunda.usuario, 'beto_ejemplo');
  const tercera = cola.avanzar(3000);
  assert.equal(tercera.usuario, 'carla_ejemplo');
});

test('solo hay una alerta activa a la vez', () => {
  const cola = new ColaAlertas({ duracionMs: 5000 });
  cola.encolar({ tipo: 'seguidor', usuario: 'ana_ejemplo', detalle: '' });
  cola.encolar({ tipo: 'seguidor', usuario: 'beto_ejemplo', detalle: '' });
  const activa = cola.procesar(1000);
  assert.equal(cola.actual(), activa);
  assert.equal(cola.tamanio(), 1);
  const otra = cola.procesar(2000);
  assert.equal(otra, null);
  assert.equal(cola.actual().usuario, 'ana_ejemplo');
});

test('la alerta activa avanza al expirar su duracion', () => {
  const cola = new ColaAlertas({ duracionMs: 5000 });
  cola.encolar({ tipo: 'seguidor', usuario: 'ana_ejemplo', detalle: '' });
  cola.encolar({ tipo: 'regalo', usuario: 'beto_ejemplo', detalle: 'Rosa' });
  cola.procesar(1000);
  assert.equal(cola.actual().usuario, 'ana_ejemplo');
  const nueva = cola.procesar(6000);
  assert.equal(nueva.usuario, 'beto_ejemplo');
  assert.equal(cola.actual().usuario, 'beto_ejemplo');
});

test('al expirar la ultima alerta la cola queda sin activa', () => {
  const cola = new ColaAlertas({ duracionMs: 1000 });
  cola.encolar({ tipo: 'like', usuario: 'ana_ejemplo', detalle: '' });
  cola.procesar(0);
  cola.procesar(1500);
  assert.equal(cola.actual(), null);
  assert.equal(cola.tamanio(), 0);
});

test('los likes del mismo usuario se agrupan en una sola alerta en espera', () => {
  const cola = new ColaAlertas({ duracionMs: 5000 });
  cola.encolar({ tipo: 'like', usuario: 'nico_ejemplo', detalle: '' });
  cola.encolar({ tipo: 'like', usuario: 'nico_ejemplo', detalle: '' });
  cola.encolar({ tipo: 'like', usuario: 'nico_ejemplo', detalle: '' });
  assert.equal(cola.tamanio(), 1);
  const activa = cola.procesar(1000);
  assert.equal(activa.cantidad, 3);
});

test('los likes de usuarios distintos no se agrupan', () => {
  const cola = new ColaAlertas({ duracionMs: 5000 });
  cola.encolar({ tipo: 'like', usuario: 'nico_ejemplo', detalle: '' });
  cola.encolar({ tipo: 'like', usuario: 'maria_ejemplo', detalle: '' });
  assert.equal(cola.tamanio(), 2);
});

test('vaciar limpia la activa y las pendientes', () => {
  const cola = new ColaAlertas({ duracionMs: 5000 });
  cola.encolar({ tipo: 'seguidor', usuario: 'ana_ejemplo', detalle: '' });
  cola.encolar({ tipo: 'seguidor', usuario: 'beto_ejemplo', detalle: '' });
  cola.procesar(1000);
  cola.vaciar();
  assert.equal(cola.actual(), null);
  assert.equal(cola.tamanio(), 0);
});
