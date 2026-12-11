const STORAGE_KEY = "studyflow-tasks";

// Завантажуємо завдання з LocalStorage.
// Якщо даних немає або вони пошкоджені, повертаємо порожній масив.
export function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);

    return savedTasks ? JSON.parse(savedTasks) : [];
  } catch (error) {
    console.error("Не вдалося завантажити завдання:", error);
    return [];
  }
}

// Зберігаємо весь список завдань у браузері у форматі JSON.
export function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Не вдалося зберегти завдання:", error);
  }
}
