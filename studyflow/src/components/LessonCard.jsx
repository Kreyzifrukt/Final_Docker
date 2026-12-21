import { Clock3, MapPin, Pencil, UserRound } from "lucide-react";
import { formatDuration, getLessonDuration } from "../utils/schedule.js";

// Картка показує одну пару: її час, тривалість, викладача, аудиторію та примітку.
// Обчислення тривалості використовує спільні функції з utils/schedule.js.
export default function LessonCard({ lesson, onEdit, onDelete }) {
  const duration = getLessonDuration(lesson.startTime, lesson.endTime);

  return (
    <article className="lesson-card">
      <div className="lesson-time-column">
        <strong>{lesson.startTime}</strong>
        <span />
        <small>{lesson.endTime}</small>
      </div>
      <div className="lesson-card-main">
        <div className="lesson-card-top">
          <div>
            <span className="lesson-duration"><Clock3 size={12} /> {formatDuration(duration)}</span>
            <h3>{lesson.subject}</h3>
          </div>
          <div className="lesson-card-actions">
            <button className="icon-button small" onClick={() => onEdit(lesson)} aria-label="Редагувати заняття"><Pencil size={14} /></button>
            <button className="icon-button small danger-hover" onClick={() => onDelete(lesson.id)} aria-label="Видалити заняття">×</button>
          </div>
        </div>
        <div className="lesson-details">
          <span><UserRound size={13} /> {lesson.teacher || "Викладач не вказаний"}</span>
          <span><MapPin size={13} /> {lesson.room || "Аудиторія не вказана"}</span>
        </div>
        {lesson.note && <p className="lesson-note">{lesson.note}</p>}
      </div>
    </article>
  );
}
