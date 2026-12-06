export const CURRENT_VERSION = 1;
const STATE_KEY = 'ege-seva:state';
const AI_KEY = 'ege-seva:ai';

export function defaultState(now = new Date()) {
  return {
    schemaVersion: CURRENT_VERSION,
    profile: { name: 'Сева', createdAt: now.toISOString() },
    settings: { periodDays: 14, jokes: true, activeScale: 2026 },
    subjects: {},
    questions: [],
    achievements: [],
    xp: 0,
    lastBackupAt: null,
  };
}

// Миграции: ключ — версия, из которой мигрируем.
const MIGRATIONS = {};

export function migrate(state) {
  let current = state;
  while (current.schemaVersion < CURRENT_VERSION) {
    const step = MIGRATIONS[current.schemaVersion];
    if (!step) throw new Error(`Нет миграции с версии ${current.schemaVersion}`);
    current = step(current);
  }
  return current;
}

export class ImportError extends Error {}

export function parseImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError('Файл повреждён: это не JSON.');
  }
  if (!data || typeof data !== 'object' || data.app !== 'ege-seva' || typeof data.state !== 'object') {
    throw new ImportError('Это не файл прогресса этого сайта.');
  }
  const state = data.state;
  if (!Number.isInteger(state.schemaVersion) || state.schemaVersion < 1) {
    throw new ImportError('Неизвестная версия данных.');
  }
  if (state.schemaVersion > CURRENT_VERSION) {
    throw new ImportError('Файл создан более новой версией сайта.');
  }
  return migrate(state);
}

export function createStorage(backend = globalThis.localStorage) {
  function load() {
    const raw = backend.getItem(STATE_KEY);
    if (!raw) return defaultState();
    try {
      const parsed = JSON.parse(raw);
      return migrate(parsed);
    } catch {
      return defaultState();
    }
  }

  function save(state) {
    backend.setItem(STATE_KEY, JSON.stringify(state));
    return state;
  }

  function update(fn) {
    const state = load();
    const next = fn(state) ?? state;
    return save(next);
  }

  // Ключ ИИ не входит в состояние и поэтому не попадает в экспорт.
  function exportText(now = new Date()) {
    const state = load();
    state.lastBackupAt = now.toISOString();
    save(state);
    return JSON.stringify({ app: 'ege-seva', exportedAt: now.toISOString(), state }, null, 2);
  }

  function importText(text) {
    const state = parseImport(text);
    return save(state);
  }

  function reset({ keepSettings = false } = {}) {
    const old = load();
    const fresh = defaultState();
    if (keepSettings) fresh.settings = old.settings;
    return save(fresh);
  }

  function getAiConfig() {
    try {
      return JSON.parse(backend.getItem(AI_KEY)) ?? null;
    } catch {
      return null;
    }
  }

  function setAiConfig(config) {
    if (config) backend.setItem(AI_KEY, JSON.stringify(config));
    else backend.removeItem(AI_KEY);
  }

  return { load, save, update, exportText, importText, reset, getAiConfig, setAiConfig };
}
