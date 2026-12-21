import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getTodayString } from "../utils/date.js";

// Фабрика повертає новий об'єкт початкових значень для кожного відкриття форми.
const emptyTask = () => ({
  title: "",
  subject: "",
  description: "",
  date: getTodayString(),
  priority: "Середній",
  estimateMinutes: 30,
});

export default function TaskEditor({ open, task, onClose, onSave }) {
  const [form, setForm] = useState(emptyTask);
  const [error, setError] = useState("");

  // Під час відкриття підставляємо поточні дані або чисті значення для нового завдання.
  useEffect(() => {
    if (!open) return;
    setForm(task ? {
      title: task.title ?? "",
      subject: task.subject ?? "",
      description: task.description ?? "",
      date: task.date ?? "",
      priority: task.priority ?? "Середній",
      estimateMinutes: task.estimateMinutes ?? 30,
    } : emptyTask());
    setError("");
  }, [open, task]);

  if (!open) return null;

  // Поля форми контрольовані React: кожна зміна одразу оновлює локальний state.
  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  // Перед збереженням перевіряємо обов'язкові поля та нормалізуємо текстові значення.
  function handleSubmit(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.subject.trim()) {
      setError("Заповніть назву завдання та предмет.");
      return;
    }

    onSave({
      ...task,
      ...form,
      id: task?.id ?? crypto.randomUUID(),
      title: form.title.trim(),
      subject: form.subject.trim(),
      description: form.description.trim(),
      estimateMinutes: Math.min(600, Math.max(5, Number(form.estimateMinutes) || 30)),
      completed: task?.completed ?? false,
      createdAt: task?.createdAt ?? new Date().toISOString(),
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="editor-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <span className="eyebrow">ПЛАНУВАННЯ НАВЧАННЯ</span>
            <h2 id="editor-title">{task ? "Редагувати завдання" : "Нове завдання"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Закрити"><X size={19} /></button>
        </div>

        {/* Значення input і textarea беруться зі стану form через value та onChange. */}
        <form className="task-form" onSubmit={handleSubmit}>
          <label>Назва завдання
            <input autoFocus maxLength={90} value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="Наприклад, повторити React Hooks" required />
          </label>
          <label>Предмет або напрям
            <input maxLength={40} value={form.subject} onChange={(event) => update("subject", event.target.value)} placeholder="Наприклад, Програмування" required />
          </label>
          <label>Опис
            <textarea rows={3} maxLength={400} value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="Що саме потрібно зробити?" />
          </label>
          <div className="form-row">
            <label>Термін виконання
              <input type="date" value={form.date} onChange={(event) => update("date", event.target.value)} />
            </label>
            <label>Пріоритет
              <select value={form.priority} onChange={(event) => update("priority", event.target.value)}>
                <option>Низький</option><option>Середній</option><option>Високий</option>
              </select>
            </label>
          </div>
          <label>Оцінка часу, хвилин
            <input type="number" min="5" max="600" step="5" value={form.estimateMinutes} onChange={(event) => update("estimateMinutes", event.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="button" className="button button-ghost" onClick={onClose}>Скасувати</button>
            <button type="submit" className="button button-primary">{task ? "Зберегти зміни" : "Створити завдання"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
