import { useEffect, useState } from "react";
import { Bookmark, CalendarClock, Heart, MessageCircle, Send, Tag, UserRound, X } from "lucide-react";

// Перетворює дату коментаря на короткий формат українською мовою.
function formatCommentDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Дата невідома";
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Показує повний текст оголошення, коментарі та форму відповіді.
export default function AnnouncementDetail({
  announcement,
  isSaved,
  onClose,
  onToggleLike,
  onToggleSaved,
  onAddComment,
}) {
  const [comment, setComment] = useState("");

  useEffect(() => {
    setComment("");
  }, [announcement?.id]);

  useEffect(() => {
    if (!announcement) return undefined;
    // Закриває вікно деталей оголошення після натискання Escape.
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [announcement?.id, onClose]);

  if (!announcement) return null;

  const comments = Array.isArray(announcement.comments) ? announcement.comments : [];

  // Перевіряє текст коментаря, надсилає його та очищує поле введення.
  function submitComment(event) {
    event.preventDefault();
    const text = comment.trim();
    if (!text) return;
    onAddComment(announcement.id, text);
    setComment("");
  }

  return (
    <div className="modal-backdrop announcement-detail-backdrop" onMouseDown={onClose}>
      <section
        className="modal-card announcement-detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-detail-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow"><Tag size={12} /> {announcement.category || "Інше"}</span>
            <h2 id="announcement-detail-title">{announcement.title}</h2>
          </div>
          <button className="icon-button" type="button" autoFocus onClick={onClose} aria-label="Закрити"><X size={19} /></button>
        </div>

        <div className="announcement-detail-meta">
          <span><UserRound size={14} /> {announcement.authorName || "Студент"}{announcement.authorGroup ? ` · ${announcement.authorGroup}` : ""}</span>
          <span><CalendarClock size={14} /> {formatCommentDate(announcement.createdAt)}</span>
          {announcement.subject && <span>{announcement.subject}</span>}
        </div>

        <p className="announcement-detail-description">{announcement.description}</p>
        {announcement.contact && <div className="announcement-contact"><strong>Контакт / місце зустрічі</strong><span>{announcement.contact}</span></div>}

        <div className="announcement-detail-actions">
          <button className={announcement.likedByMe ? "engagement-button active" : "engagement-button"} onClick={() => onToggleLike(announcement.id)} aria-pressed={announcement.likedByMe === true}>
            <Heart size={15} fill={announcement.likedByMe ? "currentColor" : "none"} /> {announcement.likedByMe ? "Вподобано" : "Вподобати"}
          </button>
          <button className={isSaved ? "engagement-button active" : "engagement-button"} onClick={() => onToggleSaved(announcement.id)} aria-pressed={isSaved}>
            <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "У збереженому" : "Зберегти"}
          </button>
        </div>

        <section className="announcement-comments">
          <div className="announcement-comments-heading">
            <div><span className="eyebrow">ОБГОВОРЕННЯ</span><h3><MessageCircle size={17} /> Коментарі ({comments.length})</h3></div>
            <span>Локальна дискусія</span>
          </div>

          {comments.length ? <div className="announcement-comment-list">
            {[...comments].reverse().map((item) => (
              <article className="announcement-comment" key={item.id}>
                <span className="announcement-avatar">{(item.authorName || "С").slice(0, 1).toLocaleUpperCase("uk-UA")}</span>
                <div>
                  <div className="announcement-comment-top"><strong>{item.authorName || "Студент"}</strong><small>{formatCommentDate(item.createdAt)}</small></div>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div> : <p className="announcement-no-comments">Поки немає коментарів. Додай перший, щоб почати обговорення.</p>}

          <form className="announcement-comment-form" onSubmit={submitComment}>
            <label className="visually-hidden" htmlFor="announcement-comment-input">Твій коментар</label>
            <textarea id="announcement-comment-input" rows={2} maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Напиши коментар..." />
            <button className="button button-primary" type="submit" disabled={!comment.trim()}><Send size={14} /> Надіслати</button>
          </form>
          <p className="announcement-local-note">Коментар буде збережено лише в цьому браузері. Інші користувачі його не побачать.</p>
        </section>
      </section>
    </div>
  );
}
