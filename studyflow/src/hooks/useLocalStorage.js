import { useEffect, useState } from "react";

// Зберігає стан у LocalStorage та повертає його разом із функцією оновлення.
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

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Не вдалося зберегти "${key}" у LocalStorage:`, error);
    }
  }, [key, value]);

  return [value, setValue];
}
