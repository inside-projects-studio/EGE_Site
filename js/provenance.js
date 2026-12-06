const TARGET_YEAR = 2027;

const ORIGINS = {
  'fipi-demo-2027': { label: 'Демоверсия ФИПИ', official: true },
  'fipi-open-bank': { label: 'ФИПИ, открытый банк заданий', official: true },
  'fipi-demo-prev': { label: 'Демоверсия ФИПИ', official: true },
  rosobrnadzor: { label: 'Рособрнадзор', official: true },
  author: { label: 'Тренировочное задание, не из ФИПИ', official: false },
};

export function sourceLabel(source) {
  const origin = ORIGINS[source?.origin];
  if (!origin) throw new Error(`Неизвестный источник: ${source?.origin}`);
  let text;
  if (source.origin === 'author') {
    text = origin.label;
  } else {
    text = `${origin.label} ${source.year}`;
    if (source.year !== TARGET_YEAR && source.origin !== 'rosobrnadzor') {
      text += `, не ${TARGET_YEAR}`;
    }
  }
  if (source.label) text += ` — ${source.label}`;
  return { text, official: origin.official, url: source.url ?? null };
}

export function renderSource(source, doc = document) {
  const { text, official, url } = sourceLabel(source);
  const el = doc.createElement('p');
  el.className = official ? 'source' : 'source source--author';
  const prefix = doc.createElement('span');
  prefix.textContent = 'Источник: ';
  el.append(prefix);
  if (url) {
    const a = doc.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = text;
    el.append(a);
  } else {
    el.append(doc.createTextNode(text));
  }
  return el;
}
