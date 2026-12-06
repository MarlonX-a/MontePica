import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { orderStatusTones, roleTones, tones } from './tones.js';

const palette = JSON.parse(readFileSync(new URL('./palette.json', import.meta.url), 'utf8'));
const paletteValues = new Set(Object.values(palette));

test('every tone defines background and text colors taken from the palette', () => {
  for (const [name, tone] of Object.entries(tones)) {
    assert.ok(paletteValues.has(tone.background), `${name} background`);
    assert.ok(paletteValues.has(tone.text), `${name} text`);
  }
});

test('semantic tones follow the agreed palette mapping', () => {
  assert.deepEqual(tones.warning, { background: palette.sand, text: palette.olive });
  assert.deepEqual(tones.danger, { background: palette.rose, text: palette.red });
  assert.deepEqual(tones.success, { background: palette.mist, text: palette.flag });
  assert.deepEqual(tones.info, { background: palette.mist, text: palette.forest });
});

test('role tones are three different looks so roles stay distinguishable', () => {
  const looks = ['Administrador', 'Trabajador', 'Cliente'].map((role) => JSON.stringify(tones[roleTones[role]]));
  assert.equal(new Set(looks).size, 3);
});

test('the staff tone is outlined on white', () => {
  assert.equal(tones.staff.background, palette.white);
  assert.equal(tones.staff.border, palette.green);
});

test('every order status resolves to an existing tone', () => {
  for (const status of ['submitted', 'preparing', 'ready', 'delivered', 'cancelled']) {
    assert.ok(tones[orderStatusTones[status]], status);
  }
  assert.equal(orderStatusTones.submitted, 'warning');
  assert.equal(orderStatusTones.cancelled, 'danger');
});
