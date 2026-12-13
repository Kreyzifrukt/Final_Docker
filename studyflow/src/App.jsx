import { useCallback, useMemo, useRef, useState } from "react";
import {
  AlarmClock, ArrowDownUp, ArrowRight, BookOpen, CalendarDays, Check,
  CheckCircle2, Clock3, Download, FileUp, Flame, LayoutDashboard,
  ListChecks, Plus, Search, Settings, Target, Trash2, TrendingUp,
  XCircle, Zap, Megaphone, UserRound,
} from "lucide-react";
import FocusTimer from "./components/FocusTimer.jsx";
import TaskCard from "./components/TaskCard.jsx";
import TaskEditor from "./components/TaskEditor.jsx";
import LessonsPage from "./components/LessonsPage.jsx";
import BoardPage from "./components/BoardPage.jsx";
import LessonEditor from "./components/LessonEditor.jsx";
import AnnouncementEditor from "./components/AnnouncementEditor.jsx";
import { initialTasks } from "./data/initialTasks.js";
import { initialLessons, WEEK_DAYS } from "./data/initialLessons.js";
import { initialAnnouncements } from "./data/initialAnnouncements.js";
import { findLessonConflict } from "./utils/schedule.js";
import { appendAnnouncementComment, normalizeAnnouncement, toggleAnnouncementLike } from "./utils/announcements.js";
import { DEFAULT_PROFILE, normalizeStudyFlowBackup } from "./utils/backup.js";
import { useLocalStorage } from "./hooks/useLocalStorage.js";
import { formatDate, getLocalDateKey, getRelativeDateLabel, getTodayString, isOverdue } from "./utils/date.js";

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

const PAGE_TITLES = Object.fromEntries(NAVIGATION.map((item) => [item.id, item.label]));

// Повертає сім останніх календарних днів для відображення статистики за тиждень.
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

// Керує станом StudyFlow, зберігає дані та перемикає основні розділи застосунку.
function App() {
  const [tasks, setTasks] = useLocalStorage("studyflow-tasks", initialTasks);
  const [sessions, setSessions] = useLocalStorage("studyflow-sessions-v1", []);
  const [dailyGoal, setDailyGoal] = useLocalStorage("studyflow-daily-goal", 120);
  const [lessons, setLessons] = useLocalStorage("studyflow-lessons-v1", initialLessons);
  const [announcements, setAnnouncements] = useLocalStorage("studyflow-announcements-v1", initialAnnouncements);
  const [profile, setProfile] = useLocalStorage("studyflow-profile-v1", DEFAULT_PROFILE);
  const [savedAnnouncementIds, setSavedAnnouncementIds] = useLocalStorage("studyflow-saved-announcements-v1", []);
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

  const today = getTodayString();
  const todaySessions = sessions.filter((session) => session.type === "focus" && getLocalDateKey(session.createdAt) === today);
  const todayFocusMinutes = todaySessions.reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);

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

  // Додає нове завдання або оновлює наявне за його ідентифікатором.
  function saveTask(taskData) {
    setTasks((current) => {
      const exists = current.some((item) => item.id === taskData.id);
      return exists
        ? current.map((item) => item.id === taskData.id ? taskData : item)
        : [taskData, ...current];
    });
    setEditingTask(null);
  }

  // Змінює статус завдання та фіксує час його завершення.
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

  // Запитує підтвердження й видаляє вибране завдання.
  function deleteTask(taskId) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task || !window.confirm(`Видалити завдання «${task.title}»?`)) return;
    setTasks((current) => current.filter((item) => item.id !== taskId));
  }

  // Відкриває форму створення або редагування завдання.
  function openEditor(task = null) {
    setEditingTask(task);
    setEditorOpen(true);
  }

  // Відкриває форму створення або редагування заняття.
  function openLessonEditor(lesson = null) {
    setEditingLesson(lesson);
    setLessonEditorOpen(true);
  }

  // Перевіряє перетин у розкладі та зберігає заняття.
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

  // Після підтвердження видаляє заняття з розкладу.
  function deleteLesson(lessonId) {
    const lesson = lessons.find((item) => item.id === lessonId);
    if (!lesson || !window.confirm("Видалити заняття «" + lesson.subject + "» з розкладу?")) return;
    setLessons((current) => current.filter((item) => item.id !== lessonId));
  }

  // Відкриває форму створення або редагування оголошення.
  function openAnnouncementEditor(announcement = null) {
    setEditingAnnouncement(announcement);
    setAnnouncementEditorOpen(true);
  }

  // Додає оголошення до дошки або зберігає його зміни.
  function saveAnnouncement(announcementData) {
    setAnnouncements((current) => current.some((item) => item.id === announcementData.id)
      ? current.map((item) => item.id === announcementData.id ? announcementData : item)
      : [announcementData, ...current]);
    setEditingAnnouncement(null);
  }

  // Видаляє оголошення та прибирає його зі списку збережених.
  function deleteAnnouncement(announcementId) {
    const post = announcements.find((item) => item.id === announcementId);
    if (!post || !window.confirm("Видалити оголошення «" + post.title + "»?")) return;
    setAnnouncements((current) => current.filter((item) => item.id !== announcementId));
    setSavedAnnouncementIds((current) => current.filter((id) => id !== announcementId));
  }

  // Перемикає вподобання для оголошення з указаним ідентифікатором.
  function toggleAnnouncementLikeById(announcementId) {
    setAnnouncements((current) => current.map((item) => (
      item.id === announcementId ? toggleAnnouncementLike(item) : item
    )));
  }

  // Додає оголошення до збережених або прибирає його звідти.
  function toggleAnnouncementSaved(announcementId) {
    setSavedAnnouncementIds((current) => current.includes(announcementId)
      ? current.filter((id) => id !== announcementId)
      : [...current, announcementId]);
  }

  // Створює коментар від імені поточного профілю та додає його до оголошення.
  function addAnnouncementComment(announcementId, text) {
    const comment = {
      id: crypto.randomUUID(),
      authorName: profile.displayName || DEFAULT_PROFILE.displayName,
      text,
      createdAt: new Date().toISOString(),
    };
    setAnnouncements((current) => current.map((item) => (
      item.id === announcementId ? appendAnnouncementComment(item, comment) : item
    )));
  }

  // Додає завершену фокус-сесію до історії та обмежує її розмір.
  const completeFocusSession = useCallback((session) => {
    setSessions((current) => [session, ...current].slice(0, 500));
  }, [setSessions]);

  // Формує JSON-файл із поточними даними для резервного копіювання.
  function exportBackup() {
    const backup = {
      application: "StudyFlow",
      schemaVersion: 4,
      exportedAt: new Date().toISOString(),
      tasks,
      sessions,
      lessons,
      announcements: announcements.map(normalizeAnnouncement),
      dailyGoal,
      profile,
      savedAnnouncementIds,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `studyflow-backup-${today}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setNotice("Резервну копію сформовано та завантажено.");
  }

  // Перевіряє JSON-файл і відновлює з нього дані після підтвердження.
  async function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const backup = normalizeStudyFlowBackup(JSON.parse(await file.text()));
      if (!window.confirm("Імпорт замінить завдання, розклад, оголошення, профіль та історію фокусу. Продовжити?")) return;
      setTasks(backup.tasks);
      setSessions(backup.sessions);
      if (backup.lessons) setLessons(backup.lessons);
      if (backup.announcements) setAnnouncements(backup.announcements);
      if (backup.dailyGoal !== null) setDailyGoal(backup.dailyGoal);
      setProfile(backup.profile);
      setSavedAnnouncementIds(backup.savedAnnouncementIds);
      setNotice("Дані успішно відновлено з резервної копії.");
    } catch (error) {
      setNotice(`Не вдалося імпортувати файл: ${error.message}`);
    } finally {
      event.target.value = "";
    }
  }

  // Повертає початкові демонстраційні дані після підтвердження користувача.
  function resetData() {
    if (!window.confirm("Відновити демонстраційні дані? Поточний список завдань буде замінено.")) return;
    setTasks(initialTasks);
    setSessions([]);
    setLessons(initialLessons);
    setAnnouncements(initialAnnouncements);
    setProfile(DEFAULT_PROFILE);
    setSavedAnnouncementIds([]);
    setNotice("Демонстраційні дані відновлено.");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setActivePage("overview")} aria-label="Перейти на огляд">
          <span className="brand-mark"><BookOpen size={21} /></span>
          <span>study<span>flow</span><small>STUDENT WORKSPACE</small></span>
        </button>

        <div className="sidebar-label">РОБОЧИЙ ПРОСТІР</div>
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
          <button className="profile" onClick={() => setActivePage("settings")} aria-label="Відкрити профіль та налаштування">
            <div className="avatar">{(profile.displayName || "С").slice(0, 1).toLocaleUpperCase("uk-UA")}</div>
            <div><strong>{profile.displayName || DEFAULT_PROFILE.displayName}</strong><span>{profile.group || "Особистий простір"}</span></div>
            <span className="profile-status" title="Дані зберігаються локально" />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Мій простір <span>/</span> {PAGE_TITLES[activePage]}</div>
          <div className="topbar-right">
            <span className="today-label">{new Intl.DateTimeFormat("uk-UA", { dateStyle: "full" }).format(new Date())}</span>
            <button className="top-avatar" onClick={() => setActivePage("settings")} aria-label="Відкрити профіль">{(profile.displayName || "С").slice(0, 1).toLocaleUpperCase("uk-UA")}</button>
          </div>
        </header>

        {notice && <div className="notice-bar"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Закрити повідомлення"><XCircle size={16} /></button></div>}

        {activePage === "overview" && <OverviewPage tasks={tasks} stats={stats} sessions={sessions} lessons={lessons} announcements={announcements} todayFocusMinutes={todayFocusMinutes} dailyGoal={dailyGoal} onNavigate={setActivePage} onAdd={() => openEditor()} onToggle={toggleTask} />}
        {activePage === "tasks" && <TasksPage tasks={visibleTasks} filter={filter} query={query} sortBy={sortBy} onFilter={setFilter} onQuery={setQuery} onSort={setSortBy} onAdd={() => openEditor()} onToggle={toggleTask} onEdit={openEditor} onDelete={deleteTask} />}
        {activePage === "schedule" && <LessonsPage lessons={lessons} onCreate={() => openLessonEditor()} onEdit={openLessonEditor} onDelete={deleteLesson} />}
        {activePage === "deadlines" && <DeadlinesPage tasks={tasks} onNavigate={setActivePage} />}
        {activePage === "board" && <BoardPage announcements={announcements} profileName={profile.displayName} savedIds={savedAnnouncementIds} onCreate={() => openAnnouncementEditor()} onEdit={openAnnouncementEditor} onDelete={deleteAnnouncement} onToggleLike={toggleAnnouncementLikeById} onToggleSaved={toggleAnnouncementSaved} onAddComment={addAnnouncementComment} />}
        {activePage === "focus" && <FocusPage tasks={tasks} sessions={sessions} onComplete={completeFocusSession} dailyGoal={dailyGoal} />}
        {activePage === "analytics" && <AnalyticsPage tasks={tasks} sessions={sessions} stats={stats} />}
        {activePage === "settings" && <SettingsPage profile={profile} onProfileChange={setProfile} dailyGoal={dailyGoal} onGoalChange={setDailyGoal} onExport={exportBackup} onImport={() => fileInputRef.current?.click()} onReset={resetData} />}

        <input ref={fileInputRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={importBackup} />
      </main>

      <TaskEditor open={editorOpen} task={editingTask} onClose={() => { setEditorOpen(false); setEditingTask(null); }} onSave={saveTask} />
      <LessonEditor open={lessonEditorOpen} lesson={editingLesson} onClose={() => { setLessonEditorOpen(false); setEditingLesson(null); }} onSave={saveLesson} />
      <AnnouncementEditor open={announcementEditorOpen} announcement={editingAnnouncement} profileName={profile.displayName} profileGroup={profile.group} onClose={() => { setAnnouncementEditorOpen(false); setEditingAnnouncement(null); }} onSave={saveAnnouncement} />
    </div>
  );
}

// Відображає короткий огляд завдань, розкладу та навчальної активності.
function OverviewPage({ tasks, stats, sessions, lessons, announcements, todayFocusMinutes, dailyGoal, onNavigate, onAdd, onToggle }) {
  const activeTasks = tasks.filter((task) => !task.completed).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999")).slice(0, 4);
  const overdue = tasks.filter(isOverdue).length;
  const weekKeys = new Set(getWeekDays().map((day) => day.key));
  const weekMinutes = sessions
    .filter((session) => session.type === "focus" && weekKeys.has(getLocalDateKey(session.createdAt)))
    .reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);

  return (
    <div className="page-container">
      <section className="welcome-banner">
        <div className="welcome-content">
          <div className="welcome-kicker"><Zap size={14} /> ТВОЯ СИСТЕМА НАВЧАННЯ</div>
          <h1>Працюй з фокусом.<br /><span>Бач свій прогрес.</span></h1>
          <p>Плануй навчання, розподіляй час і перетворюй великі цілі на послідовні кроки.</p>
          <button className="button button-light" onClick={onAdd}><Plus size={16} /> Створити завдання</button>
        </div>
        <div className="welcome-visual" aria-hidden="true">
          <div className="visual-ring ring-one" /><div className="visual-ring ring-two" />
          <div className="visual-stat"><span>ЗАВЕРШЕНО</span><strong>{stats.percent}%</strong><div className="visual-track"><i style={{ width: `${stats.percent}%` }} /></div><small>{stats.completed} із {stats.total} завдань</small></div>
          <div className="visual-spark">✦</div>
        </div>
      </section>

      <div className="section-heading"><div><span className="eyebrow">ПОКАЗНИКИ</span><h2>Навчання в цифрах</h2></div><button className="text-button" onClick={() => onNavigate("analytics")}>Відкрити аналітику <ArrowRight size={15} /></button></div>
      <section className="stats-grid">
        <StatCard icon={ListChecks} tone="purple" label="Усього завдань" value={stats.total} note="У твоєму плані" />
        <StatCard icon={CheckCircle2} tone="green" label="Виконано" value={stats.completed} note={`${stats.percent}% від усіх`} />
        <StatCard icon={Clock3} tone="orange" label="Залишилося" value={stats.remaining} note="Поточні завдання" />
        <StatCard icon={Flame} tone="blue" label="Час фокусу" value={stats.focusHours ? `${stats.focusHours}г ${stats.focusRemainder}хв` : `${stats.focusRemainder} хв`} note="Усього зафіксовано" />
      </section>

      <div className="content-grid">
        <section className="panel task-panel">
          <div className="panel-heading"><div><span className="eyebrow">НА ЧЕРЗІ</span><h2>Найближчі завдання</h2></div><button className="text-button" onClick={() => onNavigate("tasks")}>Усі завдання <ArrowRight size={14} /></button></div>
          {activeTasks.length ? <div className="dashboard-task-list">
            {activeTasks.map((task) => <div className="compact-task" key={task.id}>
              <button className={`task-check ${task.completed ? "checked" : ""}`} onClick={() => onToggle(task.id)} aria-label="Позначити виконаним">{task.completed && <Check size={13} />}</button>
              <div><strong>{task.title}</strong><span>{task.subject}</span></div>
              <small className={isOverdue(task) ? "due-overdue" : ""}>{getRelativeDateLabel(task.date)}</small>
            </div>)}
          </div> : <EmptyState title="План поки порожній" description="Додай перше завдання, щоб почати." action="Створити завдання" onAction={onAdd} />}
        </section>

        <section className="panel today-panel">
          <div className="today-icon"><Target size={20} /></div><span className="eyebrow">ФОКУС СЬОГОДНІ</span>
          <h2>{todayFocusMinutes} <small>із {dailyGoal} хв</small></h2>
          <div className="progress-track"><span style={{ width: `${Math.min(100, todayFocusMinutes / Math.max(1, dailyGoal) * 100)}%` }} /></div>
          <p>{todayFocusMinutes >= dailyGoal ? "Денну ціль виконано. Збережи цей ритм." : `Ще ${Math.max(0, dailyGoal - todayFocusMinutes)} хв зосередженої роботи до мети.`}</p>
          <button className="button button-outline" onClick={() => onNavigate("focus")}><AlarmClock size={15} /> Запустити таймер</button>
          <div className="today-extra"><span>{overdue}</span><small>прострочених завдань</small></div>
        </section>
      </div>

      <section className="week-strip">
        <div><span className="eyebrow">ОСТАННІ 7 ДНІВ</span><strong>{Math.floor(weekMinutes / 60)} год {weekMinutes % 60} хв</strong><small>зосередженої роботи</small></div>
        <div className="week-strip-right"><div className="mini-bars">{getWeekDays().map((day) => {
          const minutes = sessions.filter((session) => session.type === "focus" && getLocalDateKey(session.createdAt) === day.key).reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);
          return <div key={day.key} title={`${day.label}: ${minutes} хв`}><i style={{ height: `${Math.max(5, Math.min(100, minutes / 120 * 100))}%` }} /><span>{day.label.slice(0, 2)}</span></div>;
        })}</div></div>
      </section>

      <div className="overview-extra-grid">
        <section className="panel overview-agenda">
          <div className="panel-heading"><div><span className="eyebrow">ТИЖНЕВИЙ ПЛАН</span><h2>Пари у розкладі</h2></div><button className="text-button" onClick={() => onNavigate("schedule")}>Відкрити <ArrowRight size={14} /></button></div>
          {[...lessons].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)).slice(0, 3).map((lesson) => <div className="overview-lesson-row" key={lesson.id}><span>{WEEK_DAYS.find((day) => day.id === lesson.dayOfWeek)?.shortName}</span><div><strong>{lesson.subject}</strong><small>{lesson.teacher || "Викладач не вказаний"} · {lesson.room || "Аудиторія не вказана"}</small></div><b>{lesson.startTime}</b></div>)}
          {!lessons.length && <p className="muted-empty">Додай перші заняття до тижневого розкладу.</p>}
        </section>
        <section className="panel overview-board">
          <div className="panel-heading"><div><span className="eyebrow">НАВЧАЛЬНА СПІЛЬНОТА</span><h2>Нові оголошення</h2></div><button className="text-button" onClick={() => onNavigate("board")}>Відкрити дошку <ArrowRight size={14} /></button></div>
          {announcements.slice(0, 2).map((post) => <div className="overview-post-row" key={post.id}><span className="post-category-dot" /><div><strong>{post.title}</strong><small>{post.category} · {post.authorName}</small></div></div>)}
          {!announcements.length && <p className="muted-empty">Поки немає оголошень.</p>}
        </section>
      </div>
    </div>
  );
}

// Показує окремий числовий показник на панелі статистики.
function StatCard({ icon: Icon, tone, label, value, note }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18} /></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div></article>;
}

// Відображає список завдань із пошуком, фільтрами та діями користувача.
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

// Поєднує таймер Pomodoro з історією завершених фокус-сесій.
function FocusPage({ tasks, sessions, onComplete, dailyGoal }) {
  return <div className="page-container"><PageIntro eyebrow="КЕРОВАНА УВАГА" title="Режим фокусу" description="Працюй короткими інтервалами, відпочивай за планом і накопичуй історію навчання." /><FocusTimer tasks={tasks} sessions={sessions} onSessionComplete={onComplete} dailyGoal={dailyGoal} /></div>;
}

// Групує завдання за термінами виконання та показує прострочені.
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

// Підсумовує виконання завдань і витрачений на навчання час.
function AnalyticsPage({ tasks, sessions, stats }) {
  const days = getWeekDays().map((day) => {
    const minutes = sessions.filter((session) => session.type === "focus" && getLocalDateKey(session.createdAt) === day.key).reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);
    return { ...day, minutes };
  });
  const maxMinutes = Math.max(60, ...days.map((day) => day.minutes));
  const subjects = [...new Set(tasks.map((task) => task.subject))].map((subject) => {
    const subset = tasks.filter((task) => task.subject === subject);
    const completed = subset.filter((task) => task.completed).length;
    return { subject, total: subset.length, completed, percent: Math.round(completed / subset.length * 100) };
  }).sort((a, b) => b.total - a.total);

  return (
    <div className="page-container">
      <PageIntro eyebrow="АНАЛІЗ РЕЗУЛЬТАТІВ" title="Твоя аналітика" description="Оцінюй прогрес за завданнями, навчальним часом і предметами." />
      <section className="analytics-summary">
        <div className="panel analytics-total"><span className="eyebrow">ЗАГАЛЬНИЙ ПРОГРЕС</span><div className="analytics-number">{stats.percent}<small>%</small></div><div className="progress-track"><span style={{ width: `${stats.percent}%` }} /></div><p>{stats.completed} із {stats.total} завдань виконано</p></div>
        <div className="panel analytics-total"><span className="eyebrow">ПРОСТРОЧЕНІ</span><div className="analytics-number danger-number">{stats.overdue}</div><p>Завдання, термін яких минув, але вони ще не виконані.</p></div>
        <div className="panel analytics-total"><span className="eyebrow">ЧАС НАВЧАННЯ</span><div className="analytics-number">{stats.focusHours}<small>г</small> {stats.focusRemainder}<small>хв</small></div><p>Загальна тривалість завершених фокус-сесій.</p></div>
      </section>

      <section className="panel chart-panel">
        <div className="panel-heading"><div><span className="eyebrow">АКТИВНІСТЬ</span><h2>Фокус за останні 7 днів</h2></div><span className="chart-unit">ХВИЛИНИ</span></div>
        <div className="bar-chart">{days.map((day) => <div className="bar-column" key={day.key}><strong>{day.minutes || ""}</strong><div className="bar-track"><i style={{ height: `${day.minutes / maxMinutes * 100}%` }} /></div><span>{day.label}</span><small>{day.dateLabel}</small></div>)}</div>
      </section>

      <section className="panel subjects-panel">
        <div className="panel-heading"><div><span className="eyebrow">РОЗПОДІЛ ЗА НАПРЯМАМИ</span><h2>Предмети та завершення</h2></div></div>
        {subjects.length ? subjects.map((item) => <div className="subject-progress-row" key={item.subject}><div className="subject-row-top"><strong>{item.subject}</strong><span>{item.completed}/{item.total} · {item.percent}%</span></div><div className="progress-track"><span style={{ width: `${item.percent}%` }} /></div></div>) : <p className="muted-empty">Створи завдання, щоб зібрати статистику за предметами.</p>}
      </section>
    </div>
  );
}

// Надає налаштування профілю, денної цілі та резервних копій.
function SettingsPage({ profile, onProfileChange, dailyGoal, onGoalChange, onExport, onImport, onReset }) {
  return (
    <div className="page-container">
      <PageIntro eyebrow="ПЕРСОНАЛІЗАЦІЯ" title="Налаштування" description="Керуй ціллю навчання та резервними копіями. Дані зберігаються у браузері." />
      <section className="panel settings-panel profile-settings-panel">
        <div className="settings-icon"><UserRound size={19} /></div>
        <div className="settings-copy"><strong>Локальний профіль</strong><p>Ім’я та група використовуються у твоїх нових оголошеннях і коментарях.</p></div>
        <div className="profile-fields">
          <label>Ім’я для публікацій<input maxLength="40" value={profile.displayName} onChange={(event) => onProfileChange((current) => ({ ...current, displayName: event.target.value }))} /></label>
          <label>Навчальна група<input maxLength="30" value={profile.group} onChange={(event) => onProfileChange((current) => ({ ...current, group: event.target.value }))} placeholder="Наприклад, КН-21" /></label>
        </div>
      </section>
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
      <div className="privacy-note"><CheckCircle2 size={17} /><p><strong>Конфіденційність:</strong> завдання, профіль, оголошення, вподобання та коментарі зберігаються лише в LocalStorage цього браузера. Дошка не є спільною мережею користувачів і не синхронізується між пристроями.</p></div>
    </div>
  );
}

// Відображає заголовок сторінки, короткий опис і додаткову дію.
function PageIntro({ eyebrow, title, description, action }) {
  return <div className="page-intro"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

// Показує зрозуміле повідомлення, коли для розділу немає даних.
function EmptyState({ title, description, action, onAction }) {
  return <div className="empty-state"><div className="empty-icon"><BookOpen size={22} /></div><strong>{title}</strong><p>{description}</p>{action && <button className="button button-outline" onClick={onAction}>{action}</button>}</div>;
}

export default App;
