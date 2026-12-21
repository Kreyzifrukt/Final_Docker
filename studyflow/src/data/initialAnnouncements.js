// Однаковий список категорій використовується і у формі, і у фільтрі дошки.
export const ANNOUNCEMENT_CATEGORIES = [
  "Навчальні матеріали",
  "Пошук напарника",
  "Питання",
  "Події",
  "Інше",
];

// Початкові записи є демонстраційними прикладами, а не повідомленнями реальних користувачів.
export const initialAnnouncements = [
  {
    id: "post-1",
    title: "Шукаю напарника для підготовки з React",
    description: "Хочу разом розібрати useEffect, маршрутизацію та роботу зі станом. Можемо займатися двічі на тиждень онлайн.",
    category: "Пошук напарника",
    subject: "React",
    authorName: "Студент",
    isOwner: true,
    isDemo: true,
    contact: "Приклад власного оголошення",
    createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: "post-2",
    title: "Конспект з SQL JOIN",
    description: "Зібрав короткі приклади INNER JOIN, LEFT JOIN та типових помилок. Може стати в пригоді перед контрольною.",
    category: "Навчальні матеріали",
    subject: "Бази даних",
    authorName: "Марія",
    isDemo: true,
    contact: "Файл можна попросити в особистих повідомленнях",
    createdAt: new Date(Date.now() - 8 * 3600000).toISOString(),
  },
  {
    id: "post-3",
    title: "Потрібна допомога з рекурсією",
    description: "Не до кінця розумію, як правильно визначати базовий випадок. Буду вдячний за пояснення на простому прикладі.",
    category: "Питання",
    subject: "Алгоритми",
    authorName: "Денис",
    isDemo: true,
    contact: "Можна відповісти в коментарях до оголошення",
    createdAt: new Date(Date.now() - 24 * 3600000).toISOString(),
  },
  {
    id: "post-4",
    title: "Спільна підготовка до модульної",
    description: "У суботу плануємо повторити ключові теми та розв'язати кілька типових завдань. Приєднуйтеся.",
    category: "Події",
    subject: "Вища математика",
    authorName: "Анастасія",
    isDemo: true,
    contact: "Субота, навчальна бібліотека",
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];
