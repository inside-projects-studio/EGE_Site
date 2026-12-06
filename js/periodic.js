const DAY_MS = 24 * 60 * 60 * 1000;

export function lastTestDate(subjectState) {
  const dates = [...(subjectState?.diagnostics ?? []), ...(subjectState?.tests ?? [])]
    .map((t) => Date.parse(t.date))
    .filter(Number.isFinite);
  return dates.length ? new Date(Math.max(...dates)) : null;
}

// Срез предлагается, только если уже был хотя бы один тест и срок истёк.
export function isDue(subjectState, periodDays, now = new Date()) {
  const last = lastTestDate(subjectState);
  if (!last) return false;
  return now.getTime() - last.getTime() > periodDays * DAY_MS;
}

export function dueSubjects(state, subjectIds, now = new Date()) {
  return subjectIds.filter((id) => isDue(state.subjects[id], state.settings.periodDays, now));
}
