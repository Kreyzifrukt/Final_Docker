// Початковий розклад є повторюваним тижневим шаблоном, а не календарем семестру.
// Нумерація дня: 1 — понеділок, 7 — неділя.
import { getTodayString } from "../utils/date.js";

export const WEEK_DAYS = [
  { id: 1, name: "Понеділок", shortName: "Пн" },
  { id: 2, name: "Вівторок", shortName: "Вт" },
  { id: 3, name: "Середа", shortName: "Ср" },
  { id: 4, name: "Четвер", shortName: "Чт" },
  { id: 5, name: "П'ятниця", shortName: "Пт" },
  { id: 6, name: "Субота", shortName: "Сб" },
  { id: 7, name: "Неділя", shortName: "Нд" },
];

// JavaScript повертає 0 для неділі; перетворюємо значення у власний діапазон 1–7.
export function getCurrentWeekDay(date = new Date()) {
  return ((date.getDay() + 6) % 7) + 1;
}

export const initialLessons = [
  { id: "lesson-1", subject: "Програмування", teacher: "Олександр М.", room: "Ауд. 214", dayOfWeek: 1, startTime: "08:30", endTime: "10:00", note: "Практична робота" },
  { id: "lesson-2", subject: "Англійська мова", teacher: "Ірина С.", room: "Ауд. 108", dayOfWeek: 1, startTime: "10:15", endTime: "11:45", note: "" },
  { id: "lesson-3", subject: "Бази даних", teacher: "Андрій В.", room: "Лаб. 302", dayOfWeek: 2, startTime: "09:00", endTime: "10:30", note: "Взяти конспект" },
  { id: "lesson-4", subject: "Вища математика", teacher: "Олена П.", room: "Ауд. 205", dayOfWeek: 2, startTime: "10:45", endTime: "12:15", note: "" },
  { id: "lesson-5", subject: "Об'єктно-орієнтоване програмування", teacher: "Олександр М.", room: "Ауд. 214", dayOfWeek: 3, startTime: "08:30", endTime: "10:00", note: "Захист лабораторної" },
  { id: "lesson-6", subject: "Алгоритми", teacher: "Дмитро К.", room: "Ауд. 117", dayOfWeek: 4, startTime: "11:00", endTime: "12:30", note: "" },
  { id: "lesson-7", subject: "Вебтехнології", teacher: "Наталія Р.", room: "Лаб. 305", dayOfWeek: 5, startTime: "09:00", endTime: "10:30", note: "Робота над проєктом" },
];
