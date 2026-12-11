import TaskItem from "./TaskItem.jsx";

// Список отримує вже відфільтровані завдання та функції для роботи з ними.
function TaskList({ tasks, onToggleTask, onDeleteTask, onEditTask }) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true">☀</span>
        <h3>Тут поки що порожньо</h3>
        <p>Додайте завдання, і ваш навчальний план почне формуватися.</p>
      </div>
    );
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
          onEditTask={onEditTask}
        />
      ))}
    </div>
  );
}

export default TaskList;
