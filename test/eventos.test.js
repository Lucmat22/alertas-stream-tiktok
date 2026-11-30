const test = require('node:test');
const assert = require('node:assert/strict');
const { validarEvento, TIPOS_VALIDOS } = require('../src/eventos');

test('acepta los cuatro tipos validos', () => {
  for (const tipo of TIPOS_VALIDOS) {
    const r = validarEvento({ tipo, usuario: 'ana_ejemplo', detalle: 'Rosa' });
    assert.equal(r.valido, true);
    assert.equal(r.evento.tipo, tipo);
  }
});

test('acepta un evento sin detalle', () => {
  const r = validarEvento({ tipo: 'seguidor', usuario: 'ana_ejemplo' });
  assert.equal(r.valido, true);
  assert.equal(r.evento.detalle, '');
});

test('rechaza un tipo invalido', () => {
  const r = validarEvento({ tipo: 'donacion', usuario: 'ana_ejemplo', detalle: '' });
  assert.equal(r.valido, false);
  assert.ok(r.errores.includes('tipo invalido'));
});

test('rechaza cuando falta el tipo', () => {
  const r = validarEvento({ usuario: 'ana_ejemplo' });
  assert.equal(r.valido, false);
  assert.ok(r.errores.includes('tipo requerido'));
});

test('rechaza cuando falta el usuario', () => {
  const r = validarEvento({ tipo: 'like', detalle: '' });
  assert.equal(r.valido, false);
  assert.ok(r.errores.includes('usuario requerido'));
});

test('rechaza un usuario vacio o de espacios', () => {
  const r = validarEvento({ tipo: 'like', usuario: '   ' });
  assert.equal(r.valido, false);
});

test('rechaza un cuerpo que no es objeto', () => {
  assert.equal(validarEvento(null).valido, false);
  assert.equal(validarEvento('texto').valido, false);
  assert.equal(validarEvento([1, 2]).valido, false);
});

test('recorta espacios en tipo, usuario y detalle', () => {
  const r = validarEvento({ tipo: ' regalo ', usuario: '  ana_ejemplo ', detalle: ' Rosa ' });
  assert.equal(r.valido, true);
  assert.deepEqual(r.evento, { tipo: 'regalo', usuario: 'ana_ejemplo', detalle: 'Rosa' });
});
