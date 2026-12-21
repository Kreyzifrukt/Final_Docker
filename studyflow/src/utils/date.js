// Дедлайни зберігаються як локальні дати YYYY-MM-DD без часу.
// Так дата завдання не зсувається на сусідній день через часовий пояс.
export function getTodayString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Перетворюємо ISO-час сесії на локальний ключ дня для статистики.
export function getLocalDateKey(timestamp) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "" : getTodayString(date);
}

export function formatDate(dateString, options = { day: "numeric", month: "long" }) {
  if (!dateString) return "Без терміну";
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Некоректна дата";
  return new Intl.DateTimeFormat("uk-UA", options).format(date);
}

// Порівнюємо календарні дні, а не години: дедлайн має бути стабільним упродовж дня.
export function getRelativeDateLabel(dateString) {
  if (!dateString) return "Без терміну";
  const target = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(target.getTime())) return "Некоректна дата";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const difference = Math.round((target - today) / 86400000);

  if (difference === 0) return "Сьогодні";
  if (difference === 1) return "Завтра";
  if (difference === -1) return "Учора";
  if (difference < -1) return `Прострочено на ${Math.abs(difference)} дн.`;
  return formatDate(dateString);
}

// Виконане завдання не вважається простроченим, навіть якщо дата вже минула.
export function isOverdue(task) {
  return Boolean(task.date && !task.completed && task.date < getTodayString());
}
