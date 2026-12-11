// Час у форматі HH:MM можна безпечно порівнювати як рядок.
export function getLessonDuration(startTime, endTime) {
  const toMinutes = (value) => {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
  };

  return Math.max(0, toMinutes(endTime) - toMinutes(startTime));
}

export function findLessonConflict(lessons, candidate) {
  return lessons.find((lesson) => {
    if (lesson.id === candidate.id || lesson.dayOfWeek !== candidate.dayOfWeek) {
      return false;
    }

    return candidate.startTime < lesson.endTime && candidate.endTime > lesson.startTime;
  }) ?? null;
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  if (hours === 0) return `${remainder} хв`;
  if (remainder === 0) return `${hours} год`;
  return `${hours} год ${remainder} хв`;
}
