import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ANNOUNCEMENT_CATEGORIES } from "../data/initialAnnouncements.js";

// Створює початкові значення для порожньої форми оголошення.
const emptyAnnouncement = () => ({
  title: "",
  description: "",
  category: ANNOUNCEMENT_CATEGORIES[0],
  subject: "",
  contact: "",
});

// Керує формою створення й редагування оголошень.
export default function AnnouncementEditor({ open, announcement, profileName, profileGroup, onClose, onSave }) {
  const [form, setForm] = useState(emptyAnnouncement);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(announcement ? {
      title: announcement.title ?? "",
      description: announcement.description ?? "",
      category: announcement.category ?? ANNOUNCEMENT_CATEGORIES[0],
      subject: announcement.subject ?? "",
      contact: announcement.contact ?? "",
    } : emptyAnnouncement());
    setError("");
  }, [open, announcement]);

  if (!open) return null;

  // Оновлює одне поле форми, не змінюючи решту введених даних.
  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  // Перевіряє форму та передає підготовлене оголошення батьківському компоненту.
  function handleSubmit(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setError("Заповніть заголовок та опис оголошення.");
      return;
    }

    onSave({
      ...announcement,
      ...form,
      id: announcement?.id ?? crypto.randomUUID(),
      title: form.title.trim(),
      description: form.description.trim(),
      subject: form.subject.trim(),
      contact: form.contact.trim(),
      authorName: announcement?.authorName ?? (profileName?.trim() || "Студент"),
      authorGroup: announcement?.authorGroup ?? (profileGroup?.trim() || ""),
      isOwner: true,
      createdAt: announcement?.createdAt ?? new Date().toISOString(),
    });
    onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="announcement-editor-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div><span className="eyebrow">НАВЧАЛЬНА СПІЛЬНОТА</span><h2 id="announcement-editor-title">{announcement ? "Редагувати публікацію" : "Нове оголошення"}</h2></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Закрити"><X size={19} /></button>
        </div>
        <form className="task-form" onSubmit={handleSubmit}>
          <label>Заголовок
            <input autoFocus maxLength={90} value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="Наприклад, Шукаю напарника для навчання" required />
          </label>
          <div className="form-row">
            <label>Категорія
              <select value={form.category} onChange={(event) => update("category", event.target.value)}>
                {ANNOUNCEMENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label>Предмет
              <input maxLength={40} value={form.subject} onChange={(event) => update("subject", event.target.value)} placeholder="Необов'язково" />
            </label>
          </div>
          <label>Опис
            <textarea rows={5} maxLength={700} value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="Опиши, чим хочеш поділитися або яка допомога потрібна." required />
          </label>
          <label>Контакт або місце зустрічі
            <input maxLength={100} value={form.contact} onChange={(event) => update("contact", event.target.value)} placeholder="Наприклад, навчальний чат або бібліотека" />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="button" className="button button-ghost" onClick={onClose}>Скасувати</button>
            <button type="submit" className="button button-primary">{announcement ? "Зберегти зміни" : "Опублікувати"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
