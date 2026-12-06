export function toTestScore(scale, subjectId, primary) {
  const subject = scale.subjects[subjectId];
  if (!subject) throw new Error(`Нет шкалы для предмета: ${subjectId}`);
  if (!Number.isInteger(primary) || primary < 0 || primary > subject.maxPrimary) {
    throw new RangeError(`Первичный балл ${primary} вне диапазона 0..${subject.maxPrimary}`);
  }
  return subject.table[primary];
}

export function scaleNote(scale) {
  if (scale.status === 'final') {
    return `Шкала ЕГЭ-${scale.year}, Рособрнадзор`;
  }
  return `Ориентировочно, по шкале ${scale.year} года. Шкала ЕГЭ-${scale.targetYear} утверждается весной ${scale.targetYear}.`;
}

export function clampPoints(points, max) {
  if (!Number.isFinite(points)) return 0;
  return Math.max(0, Math.min(max, Math.round(points)));
}

export function sumPrimary(results) {
  return results.reduce((sum, r) => sum + clampPoints(r.points, r.maxPoints), 0);
}

// Вилка: low — только автоматически проверенная часть, high — с оценкой развёрнутой части.
export function scoreRange(scale, subjectId, { autoPrimary, extendedPrimary = null, extendedMax = 0 }) {
  const max = scale.subjects[subjectId].maxPrimary;
  const low = Math.min(autoPrimary, max);
  const result = {
    lowPrimary: low,
    lowTest: toTestScore(scale, subjectId, low),
    highPrimary: null,
    highTest: null,
    note: scaleNote(scale),
  };
  if (extendedPrimary !== null) {
    const high = Math.min(low + clampPoints(extendedPrimary, extendedMax), max);
    result.highPrimary = high;
    result.highTest = toTestScore(scale, subjectId, high);
  }
  return result;
}
