import { useState } from "react";

// Картка одного завдання: показує дані та дозволяє змінити його стан.
function TaskItem({ task, onToggleTask, onDeleteTask, onEditTask }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(task.title);

  // Зберігаємо нову назву, якщо після видалення пробілів вона не порожня.
  function handleSave() {
    const title = editedTitle.trim();

    if (!title) {
      return;
    }

    onEditTask(task.id, title);
    setIsEditing(false);
  }

  // Відновлюємо початкову назву, якщо користувач скасував редагування.
  function handleCancel() {
    setEditedTitle(task.title);
    setIsEditing(false);
  }

  return (
    <article className={`task-item ${task.completed ? "task-completed" : ""}`}>
      <button
        className={`task-check ${task.completed ? "checked" : ""}`}
        type="button"
        onClick={() => onToggleTask(task.id)}
        aria-label={task.completed ? "Позначити як активне" : "Позначити як виконане"}
      >
        {task.completed ? "✓" : ""}
      </button>

      <div className="task-main">
        {isEditing ? (
          <div className="edit-row">
            <input
              className="edit-input"
              value={editedTitle}
              onChange={(event) => setEditedTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") handleSave();
                if (event.key === "Escape") handleCancel();
              }}
              autoFocus
              maxLength="90"
              aria-label="Нова назва завдання"
            />
            <button className="small-action save-action" type="button" onClick={handleSave}>
              Зберегти
            </button>
            <button className="small-action" type="button" onClick={handleCancel}>
              Скасувати
            </button>
          </div>
        ) : (
          <h3 className="task-title">{task.title}</h3>
        )}

        <div className="task-meta">
          <span className="category-label">{task.category}</span>
          <span className={`priority-label priority-${task.priority.toLowerCase()}`}>
            {task.priority} пріоритет
          </span>
          {task.dueDate && (
            <span className="due-date">
              До {new Date(`${task.dueDate}T00:00:00`).toLocaleDateString("uk-UA")}
            </span>
          )}
        </div>
      </div>

      {!isEditing && (
        <div className="task-actions">
          <button
            className="icon-button"
            type="button"
            onClick={() => setIsEditing(true)}
            aria-label="Редагувати завдання"
            title="Редагувати"
          >
            ✎
          </button>
          <button
            className="icon-button delete-button"
            type="button"
            onClick={() => onDeleteTask(task.id)}
            aria-label="Видалити завдання"
            title="Видалити"
          >
            ×
          </button>
        </div>
      )}
    </article>
  );
}

export default TaskItem;
