import { getTodayString } from "../utils/date.js";

const today = getTodayString();
const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return getTodayString(date);
};

export const initialTasks = [
  {
    id: "task-1",
    title: "Повторити принципи компонентів React",
    subject: "React",
    description: "Переглянути структуру компонентів, props та повторне використання UI.",
    date: today,
    priority: "Високий",
    estimateMinutes: 45,
    completed: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: "task-2",
    title: "Розібратися з useEffect та життєвим циклом",
    subject: "React",
    description: "Практика з ефектами, залежностями та очищенням підписок.",
    date: addDays(1),
    priority: "Високий",
    estimateMinutes: 60,
    completed: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: "task-3",
    title: "Виконати вправи з SQL JOIN",
    subject: "Бази даних",
    description: "Закріпити INNER JOIN, LEFT JOIN та роботу з кількома таблицями.",
    date: addDays(2),
    priority: "Середній",
    estimateMinutes: 35,
    completed: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: "task-4",
    title: "Підготувати короткий конспект з алгоритмів",
    subject: "Алгоритми",
    description: "Порівняти складність пошуку та сортування.",
    date: addDays(-1),
    priority: "Низький",
    estimateMinutes: 30,
    completed: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: "task-5",
    title: "Налаштувати структуру навчального проєкту",
    subject: "Проєкт",
    description: "Створити компоненти, винести логіку в хуки та перевірити збірку.",
    date: addDays(-2),
    priority: "Середній",
    estimateMinutes: 50,
    completed: true,
    completedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
];
