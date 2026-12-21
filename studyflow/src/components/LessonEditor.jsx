import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { WEEK_DAYS } from "../data/initialLessons.js";

// Початкові значення форми створюються наново, щоб не змінювати демо-об'єкт.
const emptyLesson = () => ({
  subject: "",
  teacher: "",
  room: "",
  dayOfWeek: 1,
  startTime: "09:00",
  endTime: "10:30",
  note: "",
});

export default function LessonEditor({ open, lesson, onClose, onSave }) {
  const [form, setForm] = useState(emptyLesson);
  const [error, setError] = useState("");

  // При відкритті форми відновлюємо дані вибраної пари або чистий шаблон.
  useEffect(() => {
    if (!open) return;
    setForm(lesson ? {
      subject: lesson.subject ?? "",
      teacher: lesson.teacher ?? "",
      room: lesson.room ?? "",
      dayOfWeek: lesson.dayOfWeek ?? 1,
      startTime: lesson.startTime ?? "09:00",
      endTime: lesson.endTime ?? "10:30",
      note: lesson.note ?? "",
    } : emptyLesson());
    setError("");
  }, [open, lesson]);

  if (!open) return null;

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  // Перевіряємо дисципліну й часовий діапазон до передачі даних у App.
  function handleSubmit(event) {
    event.preventDefault();

    if (!form.subject.trim()) {
      setError("Вкажіть назву дисципліни.");
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(form.startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(form.endTime)) {
      setError("Вкажіть час у форматі HH:MM.");
      return;
    }
    if (form.endTime <= form.startTime) {
      setError("Час завершення має бути пізніше за час початку.");
      return;
    }

    const result = onSave({
      ...lesson,
      ...form,
      id: lesson?.id ?? crypto.randomUUID(),
      subject: form.subject.trim(),
      teacher: form.teacher.trim(),
      room: form.room.trim(),
      note: form.note.trim(),
    });

    if (typeof result === "string") {
      setError(result);
      return;
    }
    onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="lesson-editor-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div><span className="eyebrow">ТИЖНЕВИЙ РОЗКЛАД</span><h2 id="lesson-editor-title">{lesson ? "Редагувати заняття" : "Додати заняття"}</h2></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Закрити"><X size={19} /></button>
        </div>
        {/* Значення дня перетворюється на число, бо WEEK_DAYS використовує числові ID 1–7. */}
        <form className="task-form" onSubmit={handleSubmit}>
          <label>Назва дисципліни
            <input autoFocus maxLength={80} value={form.subject} onChange={(event) => update("subject", event.target.value)} placeholder="Наприклад, Вебтехнології" required />
          </label>
          <div className="form-row">
            <label>День тижня
              <select value={form.dayOfWeek} onChange={(event) => update("dayOfWeek", Number(event.target.value))}>
                {WEEK_DAYS.map((day) => <option key={day.id} value={day.id}>{day.name}</option>)}
              </select>
            </label>
            <label>Аудиторія
              <input maxLength={30} value={form.room} onChange={(event) => update("room", event.target.value)} placeholder="Ауд. 214" />
            </label>
          </div>
          <div className="form-row">
            <label>Початок
              <input type="time" value={form.startTime} onChange={(event) => update("startTime", event.target.value)} required />
            </label>
            <label>Завершення
              <input type="time" value={form.endTime} onChange={(event) => update("endTime", event.target.value)} required />
            </label>
          </div>
          <label>Викладач
            <input maxLength={60} value={form.teacher} onChange={(event) => update("teacher", event.target.value)} placeholder="Ім'я та прізвище" />
          </label>
          <label>Примітка
            <textarea rows={3} maxLength={240} value={form.note} onChange={(event) => update("note", event.target.value)} placeholder="Що потрібно взяти або підготувати?" />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="button" className="button button-ghost" onClick={onClose}>Скасувати</button>
            <button type="submit" className="button button-primary">{lesson ? "Зберегти зміни" : "Додати до розкладу"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
