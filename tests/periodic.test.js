import test from 'node:test';
import assert from 'node:assert/strict';
import { isDue, dueSubjects } from '../js/periodic.js';

const now = new Date('2026-12-30T12:00:00Z');

test('срок истёк — предлагаем срез', () => {
  const s = { diagnostics: [{ date: '2026-12-10T12:00:00Z' }] };
  assert.equal(isDue(s, 14, now), true);
});

test('срок не истёк — баннера нет', () => {
  const s = { diagnostics: [{ date: '2026-12-20T12:00:00Z' }] };
  assert.equal(isDue(s, 14, now), false);
});

test('учитывается самый поздний тест; без тестов баннера нет', () => {
  const s = { diagnostics: [{ date: '2026-11-01T00:00:00Z' }], tests: [{ date: '2026-12-29T00:00:00Z' }] };
  assert.equal(isDue(s, 14, now), false);
  assert.equal(isDue(undefined, 14, now), false);
});

test('новый срок применяется ко всем предметам', () => {
  const state = {
    settings: { periodDays: 14 },
    subjects: { a: { tests: [{ date: '2026-12-20T00:00:00Z' }] }, b: { tests: [{ date: '2026-12-20T00:00:00Z' }] } },
  };
  assert.deepEqual(dueSubjects(state, ['a', 'b'], now), []);
  state.settings.periodDays = 7;
  assert.deepEqual(dueSubjects(state, ['a', 'b'], now), ['a', 'b']);
});
