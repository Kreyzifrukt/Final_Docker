// Обчислює тривалість заняття в хвилинах за часом початку та завершення.
export function getLessonDuration(startTime, endTime) {
  // Перетворює час HH:MM на кількість хвилин від початку доби.
  const toMinutes = (value) => {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
  };

  return Math.max(0, toMinutes(endTime) - toMinutes(startTime));
}

// Шукає заняття того самого дня, час якого перетинається з новим заняттям.
export function findLessonConflict(lessons, candidate) {
  return lessons.find((lesson) => {
    if (lesson.id === candidate.id || lesson.dayOfWeek !== candidate.dayOfWeek) {
      return false;
    }

    return candidate.startTime < lesson.endTime && candidate.endTime > lesson.startTime;
  }) ?? null;
}

// Перетворює кількість хвилин на короткий текстовий формат.
export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  if (hours === 0) return `${remainder} хв`;
  if (remainder === 0) return `${hours} год`;
  return `${hours} год ${remainder} хв`;
}


// Перевіряє час у форматі HH:MM і повертає його у хвилинах від початку доби.
function parseLessonTime(value) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return null;
  }

  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

// Визначає часові межі тижневої сітки з урахуванням усіх занять.
export function getScheduleBounds(lessons = []) {
  const validTimes = (Array.isArray(lessons) ? lessons : []).flatMap((lesson) => {
    const start = parseLessonTime(lesson?.startTime);
    const end = parseLessonTime(lesson?.endTime);
    return start !== null && end !== null && end > start ? [start, end] : [];
  });

  const earliest = validTimes.length ? Math.min(...validTimes) : 8 * 60;
  const latest = validTimes.length ? Math.max(...validTimes) : 19 * 60;
  const startMinutes = Math.min(8 * 60, Math.floor(earliest / 60) * 60);
  const endMinutes = Math.max(19 * 60, Math.ceil(latest / 60) * 60);
  const safeEnd = endMinutes > startMinutes ? endMinutes : startMinutes + 60;
  const hourMarks = [];

  for (let minute = startMinutes; minute <= safeEnd; minute += 60) {
    hourMarks.push(minute);
  }

  return {
    startMinutes,
    endMinutes: safeEnd,
    totalMinutes: safeEnd - startMinutes,
    hourMarks,
  };
}

// Обчислює вертикальне положення та висоту заняття у відсотках сітки.
export function getLessonLayout(lesson, bounds) {
  const start = parseLessonTime(lesson?.startTime);
  const end = parseLessonTime(lesson?.endTime);
  const startBound = Number(bounds?.startMinutes);
  const endBound = Number(bounds?.endMinutes);
  const total = Number(bounds?.totalMinutes) || endBound - startBound;

  if (start === null || end === null || end <= start
    || !Number.isFinite(startBound) || !Number.isFinite(total) || total <= 0
    || start < startBound || end > endBound) {
    return { topPercent: 0, heightPercent: 0 };
  }

  return {
    topPercent: ((start - startBound) / total) * 100,
    heightPercent: ((end - start) / total) * 100,
  };
}
