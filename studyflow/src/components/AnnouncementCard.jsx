import { CalendarClock, Pencil, Tag, Trash2 } from "lucide-react";

// Форматуємо дату в одному місці, щоб усі картки мали однаковий вигляд.
function formatCreatedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Дата невідома";
  return new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

// Картка відображає одну публікацію. Кнопки керування доступні лише її власнику.
export default function AnnouncementCard({ announcement, onEdit, onDelete }) {
  return (
    <article className="announcement-card">
      <div className="announcement-card-top">
        <span className="announcement-category"><Tag size={12} /> {announcement.category}</span>
        <span className="announcement-date"><CalendarClock size={12} /> {formatCreatedAt(announcement.createdAt)}</span>
      </div>
      <h3>{announcement.title}</h3>
      {announcement.subject && <span className="announcement-subject">{announcement.subject}</span>}
      <p className="announcement-description">{announcement.description}</p>
      <div className="announcement-footer">
        <div className="announcement-author">
          <span className="announcement-avatar">{(announcement.authorName || "С").slice(0, 1).toLocaleUpperCase("uk-UA")}</span>
          <div><strong>{announcement.authorName || "Студент"}</strong><small>{announcement.isDemo ? "Демонстраційний приклад" : announcement.contact || "Особистий запис"}</small></div>
        </div>
        {announcement.isOwner && <div className="announcement-actions">
          <button className="icon-button small" onClick={() => onEdit(announcement)} aria-label="Редагувати оголошення"><Pencil size={14} /></button>
          <button className="icon-button small danger-hover" onClick={() => onDelete(announcement.id)} aria-label="Видалити оголошення"><Trash2 size={14} /></button>
        </div>}
      </div>
    </article>
  );
}
