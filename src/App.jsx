import { useEffect, useMemo, useState } from "react";
import TaskForm from "./components/TaskForm.jsx";
import TaskList from "./components/TaskList.jsx";
import ProgressCard from "./components/ProgressCard.jsx";
import { loadTasks, saveTasks } from "./utils/storage.js";

// Головний компонент зберігає стан застосунку та поєднує всі частини інтерфейсу.
function App() {
  // Початковий список завдань завантажується з LocalStorage один раз.
  const [tasks, setTasks] = useState(() => loadTasks());
  const [activeFilter, setActiveFilter] = useState("Усі");
  const [searchQuery, setSearchQuery] = useState("");

  // Кожна зміна списку автоматично зберігається у браузері.
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  // Підраховуємо виконані завдання для блоку статистики.
  const completedTasks = tasks.filter((task) => task.completed).length;

  // useMemo перераховує список лише тоді, коли змінюються завдання або фільтри.
  const visibleTasks = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesFilter =
        activeFilter === "Усі" ||
        (activeFilter === "Активні" && !task.completed) ||
        (activeFilter === "Виконані" && task.completed);

      const matchesSearch = task.title.toLowerCase().includes(normalizedQuery);

      return matchesFilter && matchesSearch;
    });
  }, [tasks, activeFilter, searchQuery]);

  // Створюємо новий об'єкт завдання та додаємо його на початок списку.
  function handleAddTask(taskData) {
    const newTask = {
      id: Date.now(),
      ...taskData,
      completed: false,
    };

    setTasks((currentTasks) => [newTask, ...currentTasks]);
  }

  // Змінюємо статус лише того завдання, на яке натиснув користувач.
  function handleToggleTask(taskId) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId
          ? { ...task, completed: !task.completed }
          : task
      )
    );
  }

  // Видаляємо завдання, залишаючи всі інші без змін.
  function handleDeleteTask(taskId) {
    setTasks((currentTasks) =>
      currentTasks.filter((task) => task.id !== taskId)
    );
  }

  // Оновлюємо назву вибраного завдання після редагування.
  function handleEditTask(taskId, newTitle) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId ? { ...task, title: newTitle } : task
      )
    );
  }

  const filters = ["Усі", "Активні", "Виконані"];

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="StudyFlow — головна сторінка">
          <span className="brand-mark">S</span>
          <span>study<span>flow</span></span>
        </a>
        <span className="topbar-caption">ПЛАНУЙ. НАВЧАЙСЯ. ДОСЯГАЙ.</span>
      </header>

      <main className="dashboard">
        <section className="welcome-section">
          <div>
            <p className="eyebrow">ВАШ ПРОСТІР ДЛЯ РОЗВИТКУ</p>
            <h1>Навчання стає простішим<span>.</span></h1>
            <p className="welcome-description">
              Організуйте завдання, розставте пріоритети та рухайтеся до своїх цілей.
            </p>
          </div>
          <div className="welcome-decoration" aria-hidden="true">✳</div>
        </section>

        <div className="dashboard-grid">
          <aside className="sidebar">
            <ProgressCard
              totalTasks={tasks.length}
              completedTasks={completedTasks}
            />
            <TaskForm onAddTask={handleAddTask} />
          </aside>

          <section className="tasks-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">ВАШ ПЛАН</p>
                <h2>Мої завдання <span>{tasks.length}</span></h2>
              </div>
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Пошук завдань"
                  aria-label="Пошук завдань"
                />
              </label>
            </div>

            <div className="filter-row" aria-label="Фільтр завдань">
              {filters.map((filter) => (
                <button
                  key={filter}
                  className={`filter-button ${activeFilter === filter ? "active" : ""}`}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter}
                  {filter === "Виконані" && completedTasks > 0 && (
                    <span>{completedTasks}</span>
                  )}
                </button>
              ))}
            </div>

            <TaskList
              tasks={visibleTasks}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onEditTask={handleEditTask}
            />
          </section>
        </div>
      </main>

      <footer className="footer">
        <span>StudyFlow</span>
        <span>Ваш прогрес починається з одного кроку.</span>
      </footer>
    </div>
  );
}

export default App;
