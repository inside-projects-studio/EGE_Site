function clean(value) {
  return String(value ?? '').trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
}

function toNumber(value) {
  const text = clean(value).replace(',', '.');
  if (!/^[-+]?(\d+(\.\d*)?|\.\d+)$/.test(text)) return NaN;
  return Number(text);
}

function splitNumbers(value) {
  return clean(value).split(/[\s;]+/).filter(Boolean).map(toNumber);
}

function sameNumberLists(a, b) {
  return a.length === b.length && a.every((n, i) => !Number.isNaN(n) && n === b[i]);
}

// answer: { type, value } из данных задания.
export function checkShortAnswer(answer, input) {
  const raw = String(input ?? '');
  switch (answer.type) {
    case 'number': {
      const got = toNumber(raw);
      return { correct: !Number.isNaN(got) && got === toNumber(answer.value) };
    }
    case 'text': {
      const variants = [].concat(answer.value).map(clean);
      return { correct: variants.includes(clean(raw)) };
    }
    case 'digits': {
      return { correct: clean(raw).replace(/\s/g, '') === clean(answer.value).replace(/\s/g, '') };
    }
    case 'digits-set': {
      const sort = (v) => clean(v).replace(/[\s,;]/g, '').split('').sort().join('');
      return { correct: sort(raw) === sort(answer.value) };
    }
    case 'numbers': {
      return { correct: sameNumberLists(splitNumbers(raw), splitNumbers(answer.value)) };
    }
    case 'numbers-set': {
      const sortNums = (list) => [...list].sort((x, y) => x - y);
      return { correct: sameNumberLists(sortNums(splitNumbers(raw)), sortNums(splitNumbers(answer.value))) };
    }
    case 'line-two-numbers': {
      // Информатика, задание 27 (ЕГЭ-2027): одна строка из двух чисел.
      const lines = raw.trim().split(/\r?\n/).filter((l) => l.trim() !== '');
      if (lines.length !== 1) {
        return {
          correct: false,
          formatError: true,
          hint: 'В 2027 году ответ записывается одной строкой из двух чисел.',
        };
      }
      const got = splitNumbers(lines[0]);
      if (got.length !== 2 || got.some(Number.isNaN)) {
        return { correct: false, formatError: true, hint: 'Нужны ровно два числа в одной строке.' };
      }
      return { correct: sameNumberLists(got, splitNumbers(answer.value)) };
    }
    default:
      throw new Error(`Неизвестный тип ответа: ${answer.type}`);
  }
}
