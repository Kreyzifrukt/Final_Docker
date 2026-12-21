import { CalendarDays, Check, Clock3, Pencil, Trash2 } from "lucide-react";
import { getRelativeDateLabel, isOverdue } from "../utils/date.js";

// Картка показує одне завдання, але не змінює спільний список самостійно.
// Для цього вона викликає callback-функції, отримані від батьківського компонента.
export default function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const overdue = isOverdue(task);

  return (
    <article className={`task-item ${task.completed ? "task-completed" : ""}`}>
      {/* Доступна назва пояснює скринридеру, що саме зробить кнопка стану. */}
      <button className={`task-check ${task.completed ? "checked" : ""}`} onClick={() => onToggle(task.id)} aria-label={task.completed ? "Повернути в активні" : "Позначити виконаним"}>
        {task.completed && <Check size={14} strokeWidth={3} />}
      </button>
      <div className="task-main">
        <strong>{task.title}</strong>
        {task.description && <p className="task-description">{task.description}</p>}
        <div className="task-meta">
          <span>{task.subject}</span><span className="meta-separator">·</span>
          <span><CalendarDays size={13} /> {getRelativeDateLabel(task.date)}</span>
          <span className="meta-separator">·</span><span><Clock3 size={13} /> {task.estimateMinutes ?? 30} хв</span>
        </div>
      </div>
      {overdue && <span className="status-pill overdue">Прострочено</span>}
      <span className={`priority priority-${(task.priority ?? "Середній").toLowerCase()}`}>{task.priority ?? "Середній"}</span>
      <div className="task-actions">
        <button className="icon-button small" onClick={() => onEdit(task)} aria-label="Редагувати"><Pencil size={15} /></button>
        <button className="icon-button small danger-hover" onClick={() => onDelete(task.id)} aria-label="Видалити"><Trash2 size={15} /></button>
      </div>
    </article>
  );
}
