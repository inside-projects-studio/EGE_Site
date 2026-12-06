import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toTestScore, scaleNote, scoreRange } from '../js/scoring.js';
import { checkShortAnswer } from '../js/checker.js';
import { createStorage, parseImport, ImportError, CURRENT_VERSION } from '../js/storage.js';

const scale = JSON.parse(readFileSync(new URL('../data/scales/2026.json', import.meta.url)));

function memoryBackend() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('таблицы шкалы согласованы с максимумом и монотонны', () => {
  for (const [id, s] of Object.entries(scale.subjects)) {
    assert.equal(s.table.length, s.maxPrimary + 1, id);
    assert.equal(s.table[0], 0, id);
    assert.equal(s.table[s.maxPrimary], 100, id);
    for (let i = 1; i < s.table.length; i++) assert.ok(s.table[i] >= s.table[i - 1], `${id} ${i}`);
  }
});

test('перевод баллов по шкале 2026', () => {
  assert.equal(toTestScore(scale, 'math-profile', 12), 70);
  assert.equal(toTestScore(scale, 'russian', 12), 29);
  assert.equal(toTestScore(scale, 'russian', 25), 51);
  assert.equal(toTestScore(scale, 'informatics', 6), 40);
  assert.equal(toTestScore(scale, 'physics', 45), 100);
  assert.throws(() => toTestScore(scale, 'physics', 46), RangeError);
  assert.throws(() => toTestScore(scale, 'physics', -1), RangeError);
});

test('подпись шкалы ориентировочная, пока статус reference', () => {
  assert.match(scaleNote(scale), /Ориентировочно.*2026.*2027/);
  assert.doesNotMatch(scaleNote({ ...scale, status: 'final' }), /Ориентировочно/);
});

test('вилка баллов', () => {
  const only = scoreRange(scale, 'math-profile', { autoPrimary: 8 });
  assert.equal(only.lowTest, 46);
  assert.equal(only.highTest, null);
  const both = scoreRange(scale, 'math-profile', { autoPrimary: 8, extendedPrimary: 4, extendedMax: 20 });
  assert.equal(both.highPrimary, 12);
  assert.equal(both.highTest, 70);
  const capped = scoreRange(scale, 'math-profile', { autoPrimary: 12, extendedPrimary: 50, extendedMax: 20 });
  assert.equal(capped.highPrimary, 32);
});

test('краткие ответы: числа и формат', () => {
  assert.equal(checkShortAnswer({ type: 'number', value: '0,5' }, '0.5 ').correct, true);
  assert.equal(checkShortAnswer({ type: 'number', value: '12' }, '12.0').correct, true);
  assert.equal(checkShortAnswer({ type: 'number', value: '12' }, 'abc').correct, false);
  assert.equal(checkShortAnswer({ type: 'text', value: ['Ёж', 'ежик'] }, ' ЕЖ ').correct, true);
  assert.equal(checkShortAnswer({ type: 'digits-set', value: '134' }, '4 3 1').correct, true);
  assert.equal(checkShortAnswer({ type: 'digits', value: '134' }, '143').correct, false);
  assert.equal(checkShortAnswer({ type: 'numbers-set', value: '3 1 2' }, '1;2;3').correct, true);
  assert.equal(checkShortAnswer({ type: 'numbers', value: '1 2' }, '2 1').correct, false);
});

test('информатика, задание 27: одна строка из двух чисел', () => {
  const answer = { type: 'line-two-numbers', value: '10 25' };
  assert.equal(checkShortAnswer(answer, '10 25').correct, true);
  const old = checkShortAnswer(answer, '10 25\n11 26');
  assert.equal(old.correct, false);
  assert.equal(old.formatError, true);
  assert.match(old.hint, /одной строкой/);
  assert.equal(checkShortAnswer(answer, '10').formatError, true);
});

test('первый вход: создаётся пустой профиль', () => {
  const storage = createStorage(memoryBackend());
  const state = storage.load();
  assert.equal(state.schemaVersion, CURRENT_VERSION);
  assert.equal(state.profile.name, 'Сева');
  assert.equal(state.settings.periodDays, 14);
  assert.deepEqual(state.questions, []);
});

test('экспорт и импорт; ключ ИИ не попадает в экспорт', () => {
  const a = createStorage(memoryBackend());
  a.update((s) => { s.xp = 42; });
  a.setAiConfig({ baseUrl: 'https://example.test', key: 'SECRET-KEY' });
  const text = a.exportText();
  assert.doesNotMatch(text, /SECRET-KEY/);
  const b = createStorage(memoryBackend());
  b.importText(text);
  assert.equal(b.load().xp, 42);
  assert.equal(b.getAiConfig(), null);
});

test('некорректный импорт отклоняется и не меняет данные', () => {
  const storage = createStorage(memoryBackend());
  storage.update((s) => { s.xp = 7; });
  assert.throws(() => storage.importText('не json'), ImportError);
  assert.throws(() => storage.importText('{"app":"other","state":{}}'), ImportError);
  const future = JSON.stringify({ app: 'ege-seva', state: { schemaVersion: CURRENT_VERSION + 1 } });
  assert.throws(() => parseImport(future), /новой версией/);
  assert.equal(storage.load().xp, 7);
});

test('сброс: с сохранением настроек и без', () => {
  const storage = createStorage(memoryBackend());
  storage.update((s) => { s.xp = 5; s.settings.periodDays = 7; });
  storage.reset({ keepSettings: true });
  assert.equal(storage.load().xp, 0);
  assert.equal(storage.load().settings.periodDays, 7);
  storage.reset();
  assert.equal(storage.load().settings.periodDays, 14);
});

test('повреждённое состояние в хранилище заменяется пустым профилем', () => {
  const backend = memoryBackend();
  backend.setItem('ege-seva:state', '{oops');
  assert.equal(createStorage(backend).load().xp, 0);
});
