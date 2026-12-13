import { Bookmark, CalendarClock, Heart, MessageCircle, Pencil, Tag, Trash2 } from "lucide-react";

// Форматує дату публікації для картки оголошення.
function formatCreatedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Дата невідома";
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Відображає коротку картку оголошення та доступні дії з нею.
export default function AnnouncementCard({
  announcement,
  isSaved,
  onOpen,
  onToggleLike,
  onToggleSaved,
  onEdit,
  onDelete,
}) {
  const comments = Array.isArray(announcement.comments) ? announcement.comments : [];

  return (
    <article className="announcement-card">
      <div className="announcement-card-top">
        <span className="announcement-category"><Tag size={12} /> {announcement.category || "Інше"}</span>
        <span className="announcement-date"><CalendarClock size={12} /> {formatCreatedAt(announcement.createdAt)}</span>
      </div>
      <button className="announcement-title-button" onClick={onOpen}>{announcement.title}</button>
      {announcement.subject && <span className="announcement-subject">{announcement.subject}</span>}
      <p className="announcement-description">{announcement.description}</p>

      <div className="announcement-engagement">
        <button className={announcement.likedByMe ? "engagement-button active" : "engagement-button"} onClick={onToggleLike} aria-pressed={announcement.likedByMe === true}>
          <Heart size={14} fill={announcement.likedByMe ? "currentColor" : "none"} />
          {announcement.likedByMe ? "Вподобано" : "Вподобати"}
        </button>
        <button className={isSaved ? "engagement-button active" : "engagement-button"} onClick={onToggleSaved} aria-pressed={isSaved}>
          <Bookmark size={14} fill={isSaved ? "currentColor" : "none"} />
          {isSaved ? "Збережено" : "Зберегти"}
        </button>
        <button className="engagement-button" onClick={onOpen}>
          <MessageCircle size={14} /> {comments.length} коментарів
        </button>
      </div>

      <div className="announcement-footer">
        <div className="announcement-author">
          <span className="announcement-avatar">{(announcement.authorName || "С").slice(0, 1).toLocaleUpperCase("uk-UA")}</span>
          <div><strong>{announcement.authorName || "Студент"}</strong><small>{announcement.authorGroup || announcement.contact || "Навчальна спільнота"}</small></div>
        </div>
        {announcement.isOwner && <div className="announcement-actions">
          <button className="icon-button small" onClick={() => onEdit(announcement)} aria-label="Редагувати оголошення"><Pencil size={14} /></button>
          <button className="icon-button small danger-hover" onClick={() => onDelete(announcement.id)} aria-label="Видалити оголошення"><Trash2 size={14} /></button>
        </div>}
      </div>
    </article>
  );
}
