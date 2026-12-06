import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceLabel } from '../js/provenance.js';

test('демоверсия 2027 и открытый банк', () => {
  assert.match(sourceLabel({ origin: 'fipi-demo-2027', year: 2027, label: 'утв. 13.11.2026' }).text, /Демоверсия ФИПИ 2027 — утв\./);
  assert.match(sourceLabel({ origin: 'fipi-open-bank', year: 2027, url: 'https://x' }).text, /открытый банк/);
});

test('материал прошлых лет явно помечается', () => {
  assert.match(sourceLabel({ origin: 'fipi-demo-prev', year: 2026 }).text, /2026, не 2027/);
});

test('авторское задание не выдаётся за ФИПИ', () => {
  const s = sourceLabel({ origin: 'author', year: 2026 });
  assert.equal(s.official, false);
  assert.match(s.text, /не из ФИПИ/);
  assert.doesNotMatch(s.text, /^Демоверсия/);
});

test('неизвестный источник — ошибка', () => {
  assert.throws(() => sourceLabel({ origin: 'blog', year: 2027 }));
});
