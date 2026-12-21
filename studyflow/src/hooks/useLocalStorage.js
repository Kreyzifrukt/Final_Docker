import { useEffect, useState } from "react";

// Зберігає стан у LocalStorage та безпечно обробляє пошкоджені дані.
// Lazy initializer читає LocalStorage під час першого рендерингу, а не на кожному оновленні.
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch (error) {
      console.error(`Не вдалося прочитати "${key}" з LocalStorage:`, error);
      return initialValue;
    }
  });

  // Синхронізуємо нове значення зі сховищем після зміни React state.
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Не вдалося зберегти "${key}" у LocalStorage:`, error);
    }
  }, [key, value]);

  return [value, setValue];
}
