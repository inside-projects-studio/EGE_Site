import { createStorage } from './storage.js';
import { renderSource } from './provenance.js';
import { dueSubjects } from './periodic.js';

const storage = createStorage();
const state = storage.load();

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

function lastDiagnostic(subjectId) {
  const list = state.subjects[subjectId]?.diagnostics ?? [];
  return list[list.length - 1] ?? null;
}

function statusText(subjectId) {
  const last = lastDiagnostic(subjectId);
  if (!last) return 'Диагностика ещё не пройдена';
  return `Последний результат: ${last.primary} первичных баллов`;
}

function initHome() {
  document.getElementById('student-name').textContent = state.profile.name;
  const ids = [...document.querySelectorAll('[data-subject]')].map((c) => c.dataset.subject);
  const due = dueSubjects(state, ids);
  if (due.length > 0) {
    const banner = document.getElementById('banner');
    const titles = due.map((id) => document.querySelector(`[data-subject="${id}"] h3`).textContent.trim());
    banner.textContent = `Пора сделать контрольный срез: ${titles.join(', ')}. Это быстро, и мы увидим, как ты растёшь.`;
    banner.hidden = false;
  }
  for (const card of document.querySelectorAll('[data-subject]')) {
    card.querySelector('[data-status]').textContent = statusText(card.dataset.subject);
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function initSubject() {
  const id = new URLSearchParams(location.search).get('id');
  const root = document.getElementById('subject-root');
  const meta = await loadJson('data/subjects.json');
  const subject = meta.subjects.find((s) => s.id === id);
  if (!subject) {
    root.replaceChildren(el('p', 'empty', 'Такого предмета нет. Вернись на главную и выбери один из четырёх.'));
    return;
  }
  document.title = `${subject.title} — ЕГЭ-2027`;
  document.getElementById('subject-title').textContent = `${subject.icon} ${subject.title}`;
  const exam = el('p', 'exam-info', `Экзамен 2027: ${subject.exam.tasks} заданий, максимум ${subject.exam.maxPrimary} первичных баллов, ${subject.exam.minutes} минут.`);
  const status = el('p', 'status', statusText(id));
  root.replaceChildren(exam, renderSource(meta.source), status);

  let topics = [];
  try {
    topics = (await loadJson(`data/topics/${id}.json`)).topics ?? [];
  } catch {
    topics = [];
  }
  const list = el('ul', 'topics');
  if (topics.length === 0) {
    root.append(el('p', 'empty', 'Темы по кодификатору ФИПИ скоро появятся здесь.'));
    return;
  }
  const progress = state.subjects[id]?.topics ?? {};
  for (const topic of topics) {
    const li = el('li', 'topic');
    li.append(el('span', 'topic__code', topic.code), el('span', 'topic__title', topic.title));
    li.append(el('span', 'topic__status', progress[topic.id]?.status ?? 'мало данных'));
    list.append(li);
  }
  root.append(list);
}

const page = document.body.dataset.page ?? 'home';
if (page === 'subject') {
  initSubject().catch(() => {
    document.getElementById('subject-root').replaceChildren(
      el('p', 'empty', 'Не удалось загрузить данные. Открой сайт через сервер: npm start.'),
    );
  });
} else {
  initHome();
}
