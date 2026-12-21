import { useCallback, useMemo, useRef, useState } from "react";
import {
  AlarmClock, ArrowDownUp, ArrowRight, BookOpen, CalendarDays,
  CheckCircle2, Clock3, Download, FileUp, Flame, LayoutDashboard,
  ListChecks, Plus, Search, Settings, Target, Trash2, TrendingUp,
  XCircle, Zap, Megaphone,
} from "lucide-react";
import FocusTimer from "./components/FocusTimer.jsx";
import TaskCard from "./components/TaskCard.jsx";
import TaskEditor from "./components/TaskEditor.jsx";
import LessonsPage from "./components/LessonsPage.jsx";
import BoardPage from "./components/BoardPage.jsx";
import LessonEditor from "./components/LessonEditor.jsx";
import AnnouncementEditor from "./components/AnnouncementEditor.jsx";
import { initialTasks } from "./data/initialTasks.js";
import { initialLessons, getCurrentWeekDay } from "./data/initialLessons.js";
import { initialAnnouncements } from "./data/initialAnnouncements.js";
import { findLessonConflict } from "./utils/schedule.js";
import { useLocalStorage } from "./hooks/useLocalStorage.js";
import { formatDate, getLocalDateKey, getRelativeDateLabel, getTodayString, isOverdue } from "./utils/date.js";
import { validateBackup } from "./utils/backup.js";

// Єдине джерело пунктів меню: ID перемикають сторінки, label та icon формують навігацію.
const NAVIGATION = [
  { id: "overview", label: "Огляд", icon: LayoutDashboard },
  { id: "tasks", label: "Мої завдання", icon: ListChecks },
  { id: "schedule", label: "Розклад пар", icon: CalendarDays },
  { id: "deadlines", label: "Дедлайни", icon: Clock3 },
  { id: "board", label: "Дошка оголошень", icon: Megaphone },
  { id: "focus", label: "Фокус-таймер", icon: AlarmClock },
  { id: "analytics", label: "Аналітика", icon: TrendingUp },
  { id: "settings", label: "Налаштування", icon: Settings },
];

// Назви breadcrumb створюються з меню, щоб не дублювати назви розділів вручну.
const PAGE_TITLES = Object.fromEntries(NAVIGATION.map((item) => [item.id, item.label]));

// Повертає сім локальних календарних днів для графіка активності за останній тиждень.
function getWeekDays() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return {
      key: getTodayString(date),
      label: new Intl.DateTimeFormat("uk-UA", { weekday: "short" }).format(date),
      dateLabel: new Intl.DateTimeFormat("uk-UA", { day: "numeric" }).format(date),
    };
  });
}

// Кореневий компонент зберігає спільні дані та передає їх сторінкам через props.
// Тимчасові стани інтерфейсу (фільтри, активна сторінка, відкриті форми) залишаються локальними.
function App() {
  const [tasks, setTasks] = useLocalStorage("studyflow-tasks", initialTasks);
  const [sessions, setSessions] = useLocalStorage("studyflow-sessions-v1", []);
  const [dailyGoal, setDailyGoal] = useLocalStorage("studyflow-daily-goal", 120);
  const [lessons, setLessons] = useLocalStorage("studyflow-lessons-v1", initialLessons);
  const [announcements, setAnnouncements] = useLocalStorage("studyflow-announcements-v1", initialAnnouncements);
  const [activePage, setActivePage] = useState("overview");
  const [filter, setFilter] = useState("Усі");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [lessonEditorOpen, setLessonEditorOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [announcementEditorOpen, setAnnouncementEditorOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [notice, setNotice] = useState("");
  const fileInputRef = useRef(null);

  // Підсумки обчислюються з історії сесій, а не з окремого дубльованого стану.
  const today = getTodayString();
  const todaySessions = sessions.filter((session) => session.type === "focus" && getLocalDateKey(session.createdAt) === today);
  const todayFocusMinutes = todaySessions.reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);

  // Ці показники потрібні кільком сторінкам, тому рахуємо їх в одному місці.
  const stats = useMemo(() => {
    const completed = tasks.filter((task) => task.completed).length;
    const overdue = tasks.filter(isOverdue).length;
    const totalMinutes = sessions
      .filter((session) => session.type === "focus")
      .reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);
    return {
      total: tasks.length,
      completed,
      remaining: tasks.length - completed,
      overdue,
      percent: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
      focusHours: Math.floor(totalMinutes / 60),
      focusRemainder: totalMinutes % 60,
    };
  }, [tasks, sessions]);

  // Спочатку фільтруємо дані, потім сортуємо новий масив. Початковий tasks не мутується.
  const visibleTasks = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("uk-UA");
    const priorityRank = { Високий: 0, Середній: 1, Низький: 2 };

    return tasks
      .filter((task) => {
        const matchesFilter =
          filter === "Усі" ||
          (filter === "Активні" && !task.completed) ||
          (filter === "Виконані" && task.completed) ||
          (filter === "Прострочені" && isOverdue(task));
        const haystack = `${task.title} ${task.subject} ${task.description ?? ""}`.toLocaleLowerCase("uk-UA");
        return matchesFilter && haystack.includes(normalizedQuery);
      })
      .sort((a, b) => {
        if (sortBy === "priority") return (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1);
        if (sortBy === "newest") return new Date(b.createdAt ?? 0) - new Date(a.createdAt ?? 0);
        if (sortBy === "name") return a.title.localeCompare(b.title, "uk");
        return (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99");
      });
  }, [tasks, filter, query, sortBy]);

  // Збереження працює як upsert: оновлює запис із таким ID або додає новий.
  function saveTask(taskData) {
    setTasks((current) => {
      const exists = current.some((item) => item.id === taskData.id);
      return exists
        ? current.map((item) => item.id === taskData.id ? taskData : item)
        : [taskData, ...current];
    });
    setEditingTask(null);
  }

  // Перемикаємо лише вибране завдання та фіксуємо дату його завершення.
  function toggleTask(taskId) {
    setTasks((current) => current.map((task) => {
      if (task.id !== taskId) return task;
      const completed = !task.completed;
      return {
        ...task,
        completed,
        completedAt: completed ? new Date().toISOString() : null,
      };
    }));
  }

  // Підтвердження захищає від випадкового видалення запису.
  function deleteTask(taskId) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task || !window.confirm(`Видалити завдання «${task.title}»?`)) return;
    setTasks((current) => current.filter((item) => item.id !== taskId));
  }

  function openEditor(task = null) {
    setEditingTask(task);
    setEditorOpen(true);
  }

  function openLessonEditor(lesson = null) {
    setEditingLesson(lesson);
    setLessonEditorOpen(true);
  }

  // Перед збереженням перевіряємо часовий перетин з іншими парами того самого дня.
  function saveLesson(lessonData) {
    const conflict = findLessonConflict(lessons, lessonData);
    if (conflict) {
      return "Час перетинається із заняттям «" + conflict.subject + "» (" + conflict.startTime + "–" + conflict.endTime + ").";
    }
    setLessons((current) => current.some((item) => item.id === lessonData.id)
      ? current.map((item) => item.id === lessonData.id ? lessonData : item)
      : [...current, lessonData]);
    setEditingLesson(null);
    return null;
  }

  function deleteLesson(lessonId) {
    const lesson = lessons.find((item) => item.id === lessonId);
    if (!lesson || !window.confirm("Видалити заняття «" + lesson.subject + "» з розкладу?")) return;
    setLessons((current) => current.filter((item) => item.id !== lessonId));
  }

  function openAnnouncementEditor(announcement = null) {
    setEditingAnnouncement(announcement);
    setAnnouncementEditorOpen(true);
  }

  // Оголошення оновлюється за ID або додається на початок списку.
  function saveAnnouncement(announcementData) {
    setAnnouncements((current) => current.some((item) => item.id === announcementData.id)
      ? current.map((item) => item.id === announcementData.id ? announcementData : item)
      : [announcementData, ...current]);
    setEditingAnnouncement(null);
  }

  function deleteAnnouncement(announcementId) {
    const post = announcements.find((item) => item.id === announcementId);
    if (!post || !window.confirm("Видалити оголошення «" + post.title + "»?")) return;
    setAnnouncements((current) => current.filter((item) => item.id !== announcementId));
  }

  // Таймер передає сюди вже завершену сесію. Ліміт у 500 записів обмежує розмір LocalStorage.
  const completeFocusSession = useCallback((session) => {
    setSessions((current) => [session, ...current].slice(0, 500));
  }, [setSessions]);

  // Резервна копія включає всі дані особистого простору та версію її структури.
  function exportBackup() {
    const backup = {
      application: "StudyFlow",
      schemaVersion: 3,
      exportedAt: new Date().toISOString(),
      tasks,
      sessions,
      lessons,
      announcements,
      dailyGoal,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `studyflow-backup-${today}.json`;
    anchor.click();
    // Даємо браузеру час почати завантаження тимчасового файла, перш ніж звільнити його URL.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Резервну копію сформовано та завантажено.");
  }

  // JSON є зовнішнім файлом, тому спочатку перевіряємо структуру, і лише після підтвердження
  // перезаписуємо поточні дані. Перевірка винесена в utils/backup.js і покрита тестами.
  async function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const validation = validateBackup(parsed);
      if (!validation.valid) {
        throw new Error(validation.message);
      }
      if (!window.confirm("Імпорт замінить завдання, розклад, оголошення та історію фокусу. Продовжити?")) return;
      setTasks(parsed.tasks);
      setSessions(parsed.sessions ?? []);
      if (Array.isArray(parsed.lessons)) setLessons(parsed.lessons);
      if (Array.isArray(parsed.announcements)) setAnnouncements(parsed.announcements);
      if (Number.isFinite(parsed.dailyGoal)) setDailyGoal(Math.min(600, Math.max(15, parsed.dailyGoal)));
      setNotice("Дані успішно відновлено з резервної копії.");
    } catch (error) {
      setNotice(`Не вдалося імпортувати файл: ${error.message}`);
    } finally {
      event.target.value = "";
    }
  }

  // Скидання повертає контрольовані демодані для повторної демонстрації функцій.
  function resetData() {
    if (!window.confirm("Відновити демонстраційні завдання, розклад, оголошення, очистити історію фокусу та повернути денну ціль до 120 хв?")) return;
    setTasks(initialTasks);
    setSessions([]);
    setLessons(initialLessons);
    setAnnouncements(initialAnnouncements);
    setDailyGoal(120);
    setNotice("Демонстраційні дані та денну ціль відновлено.");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setActivePage("overview")} aria-label="Перейти на огляд">
          <span className="brand-mark"><BookOpen size={21} /></span>
          <span>study<span>flow</span><small>STUDENT WORKSPACE</small></span>
        </button>

        <div className="sidebar-label">РОБОЧИЙ ПРОСТІР</div>
        {/* Навігація перемикає розділи без перезавантаження браузерної сторінки. */}
        <nav className="navigation" aria-label="Головна навігація">
          {NAVIGATION.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} className={activePage === item.id ? "nav-link active" : "nav-link"} onClick={() => setActivePage(item.id)}>
                <Icon size={18} strokeWidth={1.9} /><span>{item.label}</span>
                {item.id === "tasks" && stats.remaining > 0 && <span className="nav-count">{stats.remaining}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-goal">
            <div className="goal-heading"><Target size={16} /><span>ДЕННА ЦІЛЬ</span></div>
            <strong>{todayFocusMinutes} <small>/ {dailyGoal} хв</small></strong>
            <div className="goal-track"><span style={{ width: `${Math.min(100, todayFocusMinutes / Math.max(1, dailyGoal) * 100)}%` }} /></div>
            <p>{todayFocusMinutes >= dailyGoal ? "Ціль досягнуто. Гарна робота!" : `Ще ${Math.max(0, dailyGoal - todayFocusMinutes)} хв до мети`}</p>
          </div>
          <div className="profile">
            <div className="avatar">С</div>
            <div><strong>Студент</strong><span>Особистий простір</span></div>
            <span className="profile-status" title="Дані зберігаються локально" />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Мій простір <span>/</span> {PAGE_TITLES[activePage]}</div>
          <div className="topbar-right">
            <span className="today-label">{new Intl.DateTimeFormat("uk-UA", { dateStyle: "full" }).format(new Date())}</span>
            <div className="top-avatar">С</div>
          </div>
        </header>

        {notice && <div className="notice-bar"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Закрити повідомлення"><XCircle size={16} /></button></div>}

        {/* Сторінки отримують спільні дані та функції дій через props. */}
        {activePage === "overview" && <OverviewPage tasks={tasks} stats={stats} sessions={sessions} lessons={lessons} announcements={announcements} todayFocusMinutes={todayFocusMinutes} dailyGoal={dailyGoal} onNavigate={setActivePage} onAdd={() => openEditor()} onToggle={toggleTask} />}
        {activePage === "tasks" && <TasksPage tasks={visibleTasks} filter={filter} query={query} sortBy={sortBy} onFilter={setFilter} onQuery={setQuery} onSort={setSortBy} onAdd={() => openEditor()} onToggle={toggleTask} onEdit={openEditor} onDelete={deleteTask} />}
        {activePage === "schedule" && <LessonsPage lessons={lessons} onCreate={() => openLessonEditor()} onEdit={openLessonEditor} onDelete={deleteLesson} />}
        {activePage === "deadlines" && <DeadlinesPage tasks={tasks} onNavigate={setActivePage} />}
        {activePage === "board" && <BoardPage announcements={announcements} onCreate={() => openAnnouncementEditor()} onEdit={openAnnouncementEditor} onDelete={deleteAnnouncement} />}
        {activePage === "focus" && <FocusPage tasks={tasks} sessions={sessions} onComplete={completeFocusSession} dailyGoal={dailyGoal} />}
        {activePage === "analytics" && <AnalyticsPage tasks={tasks} sessions={sessions} stats={stats} />}
        {activePage === "settings" && <SettingsPage dailyGoal={dailyGoal} onGoalChange={setDailyGoal} onExport={exportBackup} onImport={() => fileInputRef.current?.click()} onReset={resetData} />}

        <input ref={fileInputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={importBackup} />
      </main>

      <TaskEditor open={editorOpen} task={editingTask} onClose={() => { setEditorOpen(false); setEditingTask(null); }} onSave={saveTask} />
      <LessonEditor open={lessonEditorOpen} lesson={editingLesson} onClose={() => { setLessonEditorOpen(false); setEditingLesson(null); }} onSave={saveLesson} />
      <AnnouncementEditor open={announcementEditorOpen} announcement={editingAnnouncement} onClose={() => { setAnnouncementEditorOpen(false); setEditingAnnouncement(null); }} onSave={saveAnnouncement} />
    </div>
  );
}

// Огляд збирає короткий план дня з тих самих даних, які користувач змінює в інших розділах.
function OverviewPage({ tasks, stats, sessions, lessons, announcements, todayFocusMinutes, dailyGoal, onNavigate, onAdd, onToggle }) {
  const now = new Date();
  const currentDay = getCurrentWeekDay(now);
  const currentTime = now.toTimeString().slice(0, 5);
  const dateLabel = new Intl.DateTimeFormat("uk-UA", { weekday: "long", day: "numeric", month: "long" }).format(now);

  // Прострочені невиконані завдання показуємо першими, потім — найближчі за терміном.
  const activeTasks = tasks
    .filter((task) => !task.completed)
    .sort((a, b) => {
      const overdueRank = Number(isOverdue(b)) - Number(isOverdue(a));
      return overdueRank || (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99");
    })
    .slice(0, 4);

  const overdueTasks = tasks.filter(isOverdue).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const upcomingDeadlines = tasks
    .filter((task) => !task.completed)
    .sort((a, b) => (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99"))
    .slice(0, 3);

  const todayLessons = lessons
    .filter((lesson) => lesson.dayOfWeek === currentDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Перша пара, що ще не завершилася, є поточною або наступною.
  const nextLesson = todayLessons.find((lesson) => lesson.endTime > currentTime);
  const getLessonState = (lesson) => {
    if (lesson.startTime <= currentTime && lesson.endTime > currentTime) return "Триває";
    if (lesson.endTime <= currentTime) return "Завершено";
    return "Далі";
  };

  // Збираємо завершені фокус-сесії за локальними календарними датами.
  const weekDays = getWeekDays();
  const weekKeys = new Set(weekDays.map((day) => day.key));
  const weekSessions = sessions.filter((session) => session.type === "focus" && weekKeys.has(getLocalDateKey(session.createdAt)));
  const weekDayMinutes = weekDays.map((day) => ({
    ...day,
    minutes: weekSessions
      .filter((session) => getLocalDateKey(session.createdAt) === day.key)
      .reduce((sum, session) => sum + (Number(session.minutes) || 0), 0),
  }));
  const maxDayMinutes = Math.max(60, ...weekDayMinutes.map((day) => day.minutes));
  const weekMinutes = weekDayMinutes.reduce((sum, day) => sum + day.minutes, 0);

  return (
    <div className="page-container">
      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <div className="dashboard-hero-kicker"><span className="hero-kicker-dot" /> STUDYFLOW / STUDENT WORKSPACE</div>
          <h1>Твій навчальний день<br /><span>під контролем.</span></h1>
          <p>{dateLabel}. Усе важливе для навчання зібрано в одному робочому просторі.</p>
          <div className="dashboard-hero-actions">
            <button className="button button-hero-primary" onClick={onAdd}><Plus size={16} /> Нове завдання</button>
            <button className="button button-hero-secondary" onClick={() => onNavigate("schedule")}>Відкрити розклад <ArrowRight size={15} /></button>
          </div>
        </div>
        <div className="dashboard-hero-progress">
          <div className="hero-progress-heading"><span>ЗАГАЛЬНИЙ ПРОГРЕС</span><Target size={17} /></div>
          <div className="hero-progress-value">{stats.percent}<small>%</small></div>
          <div className="hero-progress-track"><span style={{ width: `${stats.percent}%` }} /></div>
          <div className="hero-progress-meta"><span><b>{stats.completed}</b> виконано</span><span><b>{stats.remaining}</b> залишилося</span></div>
          <div className="hero-progress-foot"><span>ДЕННА ЦІЛЬ</span><strong>{todayFocusMinutes} / {dailyGoal} хв</strong></div>
        </div>
        <div className="hero-orbit hero-orbit-one" />
        <div className="hero-orbit hero-orbit-two" />
      </section>

      <div className="section-heading"><div><span className="eyebrow">ТВОЯ СТАТИСТИКА</span><h2>Навчання в цифрах</h2></div><button className="text-button" onClick={() => onNavigate("analytics")}>Відкрити аналітику <ArrowRight size={15} /></button></div>
      <section className="stats-grid">
        <StatCard icon={ListChecks} tone="purple" label="Усього завдань" value={stats.total} note="У твоєму плані" />
        <StatCard icon={CheckCircle2} tone="green" label="Виконано" value={stats.completed} note={`${stats.percent}% від усіх`} />
        <StatCard icon={Clock3} tone="orange" label="Залишилося" value={stats.remaining} note="Потребують уваги" />
        <StatCard icon={Flame} tone="blue" label="Час фокусу" value={stats.focusHours ? `${stats.focusHours}г ${stats.focusRemainder}хв` : `${stats.focusRemainder} хв`} note="Усього зафіксовано" />
      </section>

      <div className="content-grid">
        <section className="panel task-panel">
          <div className="panel-heading"><div><span className="eyebrow">ФОКУС ДНЯ</span><h2>Завдання в роботі</h2></div><button className="text-button" onClick={() => onNavigate("tasks")}>Усі завдання <ArrowRight size={14} /></button></div>
          {activeTasks.length ? <div className="dashboard-task-list">
            {activeTasks.map((task) => <div className="compact-task" key={task.id}>
              <button className="task-check" onClick={() => onToggle(task.id)} aria-label={`Позначити «${task.title}» виконаним`} />
              <div><strong>{task.title}</strong><span>{task.subject} · {task.priority.toLowerCase()} пріоритет</span></div>
              <small className={isOverdue(task) ? "due-overdue" : ""}>{getRelativeDateLabel(task.date)}</small>
            </div>)}
          </div> : <EmptyState title="Усі завдання виконано" description="Зараз немає відкритих завдань. Можеш створити нову ціль або переглянути історію." action="Створити завдання" onAction={onAdd} />}
          {overdueTasks.length > 0 && <p className="overview-inline-warning">{overdueTasks.length} завдань потребують уваги: їхній термін уже минув.</p>}
        </section>

        <section className="panel today-panel">
          <div className="today-icon"><Target size={20} /></div><span className="eyebrow">ФОКУС СЬОГОДНІ</span>
          <h2>{todayFocusMinutes} <small>із {dailyGoal} хв</small></h2>
          <div className="progress-track"><span style={{ width: `${Math.min(100, todayFocusMinutes / Math.max(1, dailyGoal) * 100)}%` }} /></div>
          <p>{todayFocusMinutes >= dailyGoal ? "Денну ціль виконано. Збережи цей ритм." : `Ще ${Math.max(0, dailyGoal - todayFocusMinutes)} хв зосередженої роботи до мети.`}</p>
          <button className="button button-outline" onClick={() => onNavigate("focus")}><AlarmClock size={15} /> Запустити таймер</button>
          <div className="today-next-lesson">
            <span className="eyebrow">НАСТУПНА ПАРА</span>
            {nextLesson ? <><strong>{nextLesson.subject}</strong><small>{nextLesson.startTime}–{nextLesson.endTime} · {getLessonState(nextLesson).toLowerCase()}</small></> : <small>{todayLessons.length ? "Усі заняття на сьогодні завершено." : "Сьогодні занять за розкладом немає."}</small>}
          </div>
          <div className="today-extra"><span>{overdueTasks.length}</span><small>прострочено</small></div>
        </section>
      </div>

      <section className="week-strip">
        <div className="week-strip-copy"><span className="eyebrow">АКТИВНІСТЬ ЗА 7 ДНІВ</span><strong>{Math.floor(weekMinutes / 60)} год {weekMinutes % 60} хв</strong><small>{weekSessions.length} завершених фокус-сесій за останній тиждень</small></div>
        <div className="week-strip-right"><div className="mini-bars">{weekDayMinutes.map((day) => (
          <div key={day.key} title={`${day.label}: ${day.minutes} хв`}><i style={{ height: `${day.minutes ? Math.max(5, day.minutes / maxDayMinutes * 100) : 0}%` }} /><span>{day.label.slice(0, 2)}</span></div>
        ))}</div></div>
      </section>

      <div className="overview-extra-grid">
        <section className="panel overview-agenda">
          <div className="panel-heading"><div><span className="eyebrow">СЬОГОДНІ</span><h2>Розклад занять</h2></div><button className="text-button" onClick={() => onNavigate("schedule")}>Увесь розклад <ArrowRight size={14} /></button></div>
          {todayLessons.length ? todayLessons.map((lesson) => <div className="overview-lesson-row" key={lesson.id}>
            <span className="overview-time-pill">{lesson.startTime}</span>
            <div><strong>{lesson.subject}</strong><small>{lesson.teacher || "Викладач не вказаний"} · {lesson.room || "Аудиторія не вказана"}</small></div>
            <b className={`overview-lesson-status status-${getLessonState(lesson) === "Триває" ? "live" : getLessonState(lesson) === "Завершено" ? "done" : "next"}`}>{getLessonState(lesson)}</b>
          </div>) : <p className="overview-empty-copy">На сьогодні занять не заплановано. Переглянь тижневий розклад або додай пару.</p>}
        </section>

        <section className="panel overview-deadlines">
          <div className="panel-heading"><div><span className="eyebrow">НЕ ПРОГАВ ТЕРМІН</span><h2>Найближчі дедлайни</h2></div><button className="text-button" onClick={() => onNavigate("deadlines")}>Усі дедлайни <ArrowRight size={14} /></button></div>
          {upcomingDeadlines.length ? upcomingDeadlines.map((task) => <div className="overview-deadline-row" key={task.id}>
            <span className={`overview-deadline-dot ${isOverdue(task) ? "is-overdue" : ""}`} />
            <div><strong>{task.title}</strong><small>{task.subject}</small></div>
            <b className={isOverdue(task) ? "due-overdue" : ""}>{getRelativeDateLabel(task.date)}</b>
          </div>) : <p className="overview-empty-copy">Немає відкритих завдань. Час запланувати наступний крок.</p>}
        </section>

        <section className="panel overview-board">
          <div className="panel-heading"><div><span className="eyebrow">ЛОКАЛЬНА ДОШКА</span><h2>Навчальні оголошення</h2></div><button className="text-button" onClick={() => onNavigate("board")}>Відкрити <ArrowRight size={14} /></button></div>
          {announcements.slice(0, 2).map((post) => <div className="overview-post-row" key={post.id}><span className="post-category-dot" /><div><strong>{post.title}</strong><small>{post.category} · {post.authorName}</small></div></div>)}
          {!announcements.length && <p className="overview-empty-copy">Оголошень поки немає.</p>}
        </section>
      </div>
    </div>
  );
}
function StatCard({ icon: Icon, tone, label, value, note }) {
  return (
    <article className={`stat-card stat-card-${tone}`}>
      <div className="stat-card-top">
        <div className={`stat-icon ${tone}`}><Icon size={19} /></div>
        <span className="stat-card-note">{note}</span>
      </div>
      <div className="stat-copy"><strong>{value}</strong><span>{label}</span></div>
    </article>
  );
}

// Сторінка завдань відповідає за фільтри та список, а зміни делегує в App через callbacks.
function TasksPage({ tasks, filter, query, sortBy, onFilter, onQuery, onSort, onAdd, onToggle, onEdit, onDelete }) {
  const filters = ["Усі", "Активні", "Виконані", "Прострочені"];
  return (
    <div className="page-container">
      <PageIntro eyebrow="КЕРУВАННЯ НАВЧАННЯМ" title="Мої завдання" description="Створюй завдання, визначай пріоритети та контролюй дедлайни." action={<button className="button button-primary" onClick={onAdd}><Plus size={16} /> Нове завдання</button>} />
      <div className="tasks-toolbar">
        <div className="filter-tabs">{filters.map((item) => <button key={item} className={filter === item ? "filter-tab selected" : "filter-tab"} onClick={() => onFilter(item)}>{item}</button>)}</div>
        <div className="toolbar-actions">
          <label className="search-box"><Search size={16} /><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Пошук за назвою або предметом..." /></label>
          <label className="sort-box"><ArrowDownUp size={15} /><select value={sortBy} onChange={(event) => onSort(event.target.value)} aria-label="Сортування"><option value="date">За терміном</option><option value="priority">За пріоритетом</option><option value="newest">Спочатку нові</option><option value="name">За назвою</option></select></label>
        </div>
      </div>
      <section className="panel all-tasks-panel">
        <div className="list-heading"><strong>Список завдань</strong><span>Показано {tasks.length} записів</span></div>
        {tasks.length ? tasks.map((task) => <TaskCard key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />) : <EmptyState title="Завдань не знайдено" description="Зміни фільтр, пошуковий запит або створи нове завдання." action="Додати завдання" onAction={onAdd} />}
      </section>
    </div>
  );
}

function FocusPage({ tasks, sessions, onComplete, dailyGoal }) {
  return <div className="page-container"><PageIntro eyebrow="КЕРОВАНА УВАГА" title="Режим фокусу" description="Працюй короткими інтервалами, відпочивай за планом і накопичуй історію навчання." /><FocusTimer tasks={tasks} sessions={sessions} onSessionComplete={onComplete} dailyGoal={dailyGoal} /></div>;
}

// Дедлайни групуються за датою; sort виконується на копії масиву, а не в стані React.
function DeadlinesPage({ tasks, onNavigate }) {
  const sorted = [...tasks].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  const grouped = sorted.reduce((result, task) => {
    const key = task.date || "Без дати";
    (result[key] ??= []).push(task);
    return result;
  }, {});
  const groups = Object.entries(grouped);
  return (
    <div className="page-container">
      <PageIntro eyebrow="КОНТРОЛЬ ТЕРМІНІВ" title="Дедлайни завдань" description="Окремий календар контрольних дат, здачі робіт і особистих навчальних цілей." />
      {groups.length ? <div className="schedule-list">{groups.map(([date, dateTasks]) => (
        <section className="panel schedule-day" key={date}>
          <div className="schedule-date"><span>{date === "Без дати" ? "—" : new Date(`${date}T00:00:00`).getDate()}</span><div><strong>{date === "Без дати" ? "Без дати" : formatDate(date, { day: "numeric", month: "long", year: "numeric" })}</strong><small>{dateTasks.length} завдань</small></div></div>
          <div className="schedule-day-tasks">{dateTasks.map((task) => <div className={`schedule-task ${task.completed ? "is-done" : ""}`} key={task.id}><span className={`schedule-bullet ${isOverdue(task) ? "bullet-overdue" : ""}`} /><div><strong>{task.title}</strong><small>{task.subject}</small></div><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span>{task.completed && <CheckCircle2 className="schedule-done-icon" size={16} />}</div>)}</div>
        </section>
      ))}</div> : <EmptyState title="Розклад порожній" description="Створи завдання, щоб додати його до плану." action="Перейти до завдань" onAction={() => onNavigate("tasks")} />}
    </div>
  );
}

// Аналітика є похідним представленням даних: цей компонент нічого не записує у сховище.
function AnalyticsPage({ tasks, sessions, stats }) {
  const days = getWeekDays().map((day) => {
    const minutes = sessions
      .filter((session) => session.type === "focus" && getLocalDateKey(session.createdAt) === day.key)
      .reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);
    return { ...day, minutes };
  });
  const maxMinutes = Math.max(60, ...days.map((day) => day.minutes));
  const focusSessions = sessions.filter((session) => session.type === "focus");
  const weekMinutes = days.reduce((sum, day) => sum + day.minutes, 0);
  const activeDays = days.filter((day) => day.minutes > 0).length;

  const subjects = [...new Set(tasks.map((task) => task.subject))].map((subject) => {
    const subset = tasks.filter((task) => task.subject === subject);
    const completed = subset.filter((task) => task.completed).length;
    return { subject, total: subset.length, completed, percent: Math.round(completed / subset.length * 100) };
  }).sort((a, b) => b.total - a.total);

  // Map дозволяє знайти предмет за ID завдання, до якого прив’язана фокус-сесія.
  const taskSubjects = new Map(tasks.map((task) => [task.id, task.subject]));
  const focusBySubject = focusSessions.reduce((result, session) => {
    const subject = taskSubjects.get(session.taskId) || session.taskSubject || "Самостійне навчання";
    result[subject] = (result[subject] || 0) + (Number(session.minutes) || 0);
    return result;
  }, {});
  const focusSubjects = Object.entries(focusBySubject).sort((a, b) => b[1] - a[1]);
  const maxSubjectMinutes = Math.max(1, ...focusSubjects.map(([, minutes]) => minutes));

  return (
    <div className="page-container">
      <PageIntro eyebrow="АНАЛІЗ РЕЗУЛЬТАТІВ" title="Твоя аналітика" description="Оцінюй прогрес за завданнями, навчальним часом і предметами." />
      <section className="analytics-summary">
        <div className="panel analytics-total"><span className="eyebrow">ЗАГАЛЬНИЙ ПРОГРЕС</span><div className="analytics-number">{stats.percent}<small>%</small></div><div className="progress-track"><span style={{ width: `${stats.percent}%` }} /></div><p>{stats.completed} із {stats.total} завдань виконано</p></div>
        <div className="panel analytics-total"><span className="eyebrow">ПРОСТРОЧЕНІ</span><div className="analytics-number danger-number">{stats.overdue}</div><p>Завдання, термін яких минув, але вони ще не виконані.</p></div>
        <div className="panel analytics-total"><span className="eyebrow">ЧАС НАВЧАННЯ</span><div className="analytics-number">{stats.focusHours}<small>г</small> {stats.focusRemainder}<small>хв</small></div><p>Загальна тривалість завершених фокус-сесій.</p></div>
        <div className="panel analytics-total"><span className="eyebrow">ФОКУС-СЕСІЇ</span><div className="analytics-number">{focusSessions.length}</div><p>Скільки разів ти завершив таймер фокусу.</p></div>
      </section>

      <section className="panel chart-panel">
        <div className="panel-heading"><div><span className="eyebrow">АКТИВНІСТЬ</span><h2>Фокус за останні 7 днів</h2></div><span className="chart-unit">ХВИЛИНИ</span></div>
        {weekMinutes === 0 && <div className="chart-empty-note">Поки немає завершених фокус-сесій за цей період. Запусти таймер, і реальна активність з’явиться тут.</div>}
        <div className="bar-chart" aria-label="Графік хвилин фокусу за останні сім днів">{days.map((day) => <div className="bar-column" key={day.key}><strong>{day.minutes || "—"}</strong><div className="bar-track"><i style={{ height: `${day.minutes ? Math.max(3, day.minutes / maxMinutes * 100) : 0}%` }} /></div><span>{day.label}</span><small>{day.dateLabel}</small></div>)}</div>
      </section>

      <div className="analytics-detail-grid">
        <section className="panel subjects-panel">
          <div className="panel-heading"><div><span className="eyebrow">РОЗПОДІЛ ЗА НАПРЯМАМИ</span><h2>Предмети та завершення</h2></div></div>
          {subjects.length ? subjects.map((item) => <div className="subject-progress-row" key={item.subject}><div className="subject-row-top"><strong>{item.subject}</strong><span>{item.completed}/{item.total} · {item.percent}%</span></div><div className="progress-track"><span style={{ width: `${item.percent}%` }} /></div></div>) : <p className="muted-empty">Створи завдання, щоб зібрати статистику за предметами.</p>}
        </section>

        <section className="panel subjects-panel">
          <div className="panel-heading"><div><span className="eyebrow">РОЗПОДІЛ ЧАСУ</span><h2>Фокус за предметами</h2></div></div>
          {focusSubjects.length ? focusSubjects.map(([subject, minutes]) => <div className="subject-progress-row" key={subject}><div className="subject-row-top"><strong>{subject}</strong><span>{Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)} год ` : ""}${minutes % 60} хв</span></div><div className="progress-track"><span style={{ width: `${minutes / maxSubjectMinutes * 100}%` }} /></div></div>) : <p className="muted-empty">Після завершення фокус-сесій тут з’явиться розподіл часу за предметами.</p>}
        </section>
      </div>
      <p className="analytics-footnote">За останні 7 днів: {weekMinutes} хв фокусу, {activeDays} {activeDays === 1 ? "активний день" : "активних днів"}. Враховуються лише завершені сесії таймера.</p>
    </div>
  );
}
// Налаштування викликають передані дії App та не змінюють сховище напряму.
function SettingsPage({ dailyGoal, onGoalChange, onExport, onImport, onReset }) {
  return (
    <div className="page-container">
      <PageIntro eyebrow="ПЕРСОНАЛІЗАЦІЯ" title="Налаштування" description="Керуй ціллю навчання та резервними копіями. Дані зберігаються у браузері." />
      <section className="panel settings-panel">
        <div className="settings-icon"><Target size={19} /></div>
        <div className="settings-copy"><strong>Денна ціль фокусу</strong><p>Кількість хвилин зосередженої роботи, до якої прагнеш щодня.</p></div>
        <label className="goal-input"><input type="number" min="15" max="600" step="15" value={dailyGoal} onChange={(event) => onGoalChange(Math.min(600, Math.max(15, Number(event.target.value) || 15)))} /><span>хв / день</span></label>
      </section>
      <section className="panel settings-panel">
        <div className="settings-icon"><Download size={19} /></div>
        <div className="settings-copy"><strong>Резервна копія</strong><p>Збережи завдання, розклад пар, оголошення, історію фокусу та налаштування.</p></div>
        <button className="button button-outline" onClick={onExport}><Download size={15} /> Експортувати JSON</button>
      </section>
      <section className="panel settings-panel">
        <div className="settings-icon"><FileUp size={19} /></div>
        <div className="settings-copy"><strong>Відновлення даних</strong><p>Імпортуй JSON-копію. Підтримується старий формат без розкладу й оголошень.</p></div>
        <button className="button button-outline" onClick={onImport}><FileUp size={15} /> Імпортувати JSON</button>
      </section>
      <section className="panel settings-panel danger-settings">
        <div className="settings-icon danger-settings-icon"><Trash2 size={19} /></div>
        <div className="settings-copy"><strong>Скинути демонстраційні дані</strong><p>Повертає початковий список завдань і очищує історію фокусу.</p></div>
        <button className="button button-danger" onClick={onReset}>Відновити початкові</button>
      </section>
      <div className="privacy-note"><CheckCircle2 size={17} /><p><strong>Конфіденційність:</strong> StudyFlow не надсилає навчальні дані на сервер. Збереження відбувається локально у LocalStorage браузера.</p></div>
    </div>
  );
}

// Спільний заголовок допомагає зберегти однакову структуру всіх внутрішніх сторінок.
function PageIntro({ eyebrow, title, description, action }) {
  return <div className="page-intro"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

// Уніфікований вигляд для порожнього списку або відсутності результатів пошуку.
function EmptyState({ title, description, action, onAction }) {
  return <div className="empty-state"><div className="empty-icon"><BookOpen size={22} /></div><strong>{title}</strong><p>{description}</p>{action && <button className="button button-outline" onClick={onAction}>{action}</button>}</div>;
}

export default App;
