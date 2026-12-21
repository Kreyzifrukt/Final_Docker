// Перевірка резервної копії винесена в окремий модуль, щоб її можна було
// тестувати незалежно від React-компонентів та браузерного інтерфейсу.

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isNonEmptyText = (value) => typeof value === "string" && value.trim().length > 0;
const isValidTime = (value) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const isValidTimestamp = (value) => typeof value === "string" && !Number.isNaN(Date.parse(value));

// Поточні записи використовують рядкові ID. Числові ID залишено для сумісності
// з можливими старими навчальними резервними копіями.
function hasValidId(value) {
  return (typeof value === "string" && value.trim().length > 0) ||
    (typeof value === "number" && Number.isFinite(value));
}

function isValidTask(task) {
  return isObject(task) &&
    hasValidId(task.id) &&
    isNonEmptyText(task.title) &&
    isNonEmptyText(task.subject) &&
    (task.completed === undefined || typeof task.completed === "boolean") &&
    (task.date === undefined || task.date === "" || (typeof task.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(task.date))) &&
    (task.estimateMinutes === undefined || (Number.isFinite(Number(task.estimateMinutes)) && Number(task.estimateMinutes) > 0));
}

function isValidSession(session) {
  return isObject(session) &&
    hasValidId(session.id) &&
    session.type === "focus" &&
    Number.isFinite(Number(session.minutes)) &&
    Number(session.minutes) > 0 &&
    isValidTimestamp(session.createdAt);
}

function isValidLesson(lesson) {
  return isObject(lesson) &&
    hasValidId(lesson.id) &&
    isNonEmptyText(lesson.subject) &&
    Number.isInteger(lesson.dayOfWeek) &&
    lesson.dayOfWeek >= 1 &&
    lesson.dayOfWeek <= 7 &&
    isValidTime(lesson.startTime) &&
    isValidTime(lesson.endTime) &&
    lesson.endTime > lesson.startTime;
}

function isValidAnnouncement(post) {
  return isObject(post) &&
    hasValidId(post.id) &&
    isNonEmptyText(post.title) &&
    isNonEmptyText(post.description) &&
    (post.category === undefined || typeof post.category === "string") &&
    (post.createdAt === undefined || isValidTimestamp(post.createdAt));
}

/**
 * Перевіряє структуру JSON до того, як дані потраплять у LocalStorage.
 * Поля lessons та announcements необов'язкові для старих резервних копій,
 * створених до появи відповідних розділів застосунку.
 */
export function validateBackup(data) {
  if (!isObject(data)) {
    return { valid: false, message: "Файл має містити JSON-об'єкт." };
  }

  if (data.application !== undefined && data.application !== "StudyFlow") {
    return { valid: false, message: "Це резервна копія іншого застосунку." };
  }

  if (!Array.isArray(data.tasks) || !data.tasks.every(isValidTask)) {
    return { valid: false, message: "Список завдань має неправильний формат або містить некоректний запис." };
  }

  if (data.sessions !== undefined &&
      (!Array.isArray(data.sessions) || !data.sessions.every(isValidSession))) {
    return { valid: false, message: "Історія фокус-сесій має неправильний формат." };
  }

  if (data.lessons !== undefined &&
      (!Array.isArray(data.lessons) || !data.lessons.every(isValidLesson))) {
    return { valid: false, message: "Розклад містить некоректне заняття або час." };
  }

  if (data.announcements !== undefined &&
      (!Array.isArray(data.announcements) || !data.announcements.every(isValidAnnouncement))) {
    return { valid: false, message: "Дошка оголошень містить некоректну публікацію." };
  }

  if (data.dailyGoal !== undefined && !Number.isFinite(Number(data.dailyGoal))) {
    return { valid: false, message: "Денна ціль має бути числом." };
  }

  return { valid: true, message: "" };
}
