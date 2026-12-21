import { useEffect, useMemo, useState } from "react";
import { AlarmClock, BookOpen, CheckCircle2, Pause, Play, RotateCcw } from "lucide-react";
import { getLocalDateKey } from "../utils/date.js";

// Усі режими таймера описані разом, щоб перемикання не вимагало окремих умов.
const MODES = {
  focus: { label: "Фокус", seconds: 25 * 60, hint: "Одна справа. Жодних зайвих вкладок." },
  short: { label: "Коротка перерва", seconds: 5 * 60, hint: "Встань, розімнися та дай очам відпочити." },
  long: { label: "Довга перерва", seconds: 15 * 60, hint: "Зроби повноцінну перерву перед наступним циклом." },
};

// Перетворює кількість секунд на цифровий формат MM:SS.
function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

export default function FocusTimer({ tasks, sessions, onSessionComplete, dailyGoal }) {
  const [mode, setMode] = useState("focus");
  const [secondsLeft, setSecondsLeft] = useState(MODES.focus.seconds);
  const [running, setRunning] = useState(false);
  const [taskId, setTaskId] = useState("");

  const selectedTask = useMemo(() => tasks.find((task) => task.id === taskId), [tasks, taskId]);
  const duration = MODES[mode].seconds;
  const progress = ((duration - secondsLeft) / duration) * 100;
  const todayFocusMinutes = sessions
    .filter((session) => session.type === "focus" && getLocalDateKey(session.createdAt) === getLocalDateKey(new Date()))
    .reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);

  // Інтервал працює лише під час активного відліку. Cleanup прибирає його на паузі
  // або під час демонтування компонента, щоб не залишати фонові таймери.
  useEffect(() => {
    if (!running) return undefined;
    const interval = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  // Сесію записуємо тільки після завершення фокус-режиму. Перерви не входять до аналітики.
  useEffect(() => {
    if (!running || secondsLeft !== 0) return;
    setRunning(false);
    if (mode === "focus") {
      onSessionComplete({
        id: crypto.randomUUID(),
        type: "focus",
        minutes: Math.round(duration / 60),
        taskId: selectedTask?.id ?? null,
        taskTitle: selectedTask?.title ?? "Самостійне навчання",
        taskSubject: selectedTask?.subject ?? "Самостійне навчання",
        createdAt: new Date().toISOString(),
      });
    }
    setSecondsLeft(duration);
  }, [running, secondsLeft, mode, duration, onSessionComplete, selectedTask]);

  // Зміна режиму зупиняє попередній відлік і встановлює повну тривалість нового режиму.
  function changeMode(nextMode) {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(MODES[nextMode].seconds);
  }

  return (
    <div className="focus-layout">
      <section className="panel focus-panel">
        <div className="focus-panel-heading">
          <div><span className="eyebrow">POMODORO</span><h2>Час для зосередження</h2></div>
          <div className="focus-heading-icon"><AlarmClock size={20} /></div>
        </div>

        <div className="timer-modes">
          {Object.entries(MODES).map(([key, item]) => (
            <button key={key} className={mode === key ? "timer-mode active" : "timer-mode"} onClick={() => changeMode(key)}>{item.label}</button>
          ))}
        </div>

        <div className="timer-ring" style={{ "--timer-progress": `${progress}%` }}>
          <div className="timer-inner">
            <strong>{formatTime(secondsLeft)}</strong>
            <span>{running ? "ТАЙМЕР ПРАЦЮЄ" : "ГОТОВИЙ ДО СТАРТУ"}</span>
          </div>
        </div>
        <p className="timer-hint">{MODES[mode].hint}</p>

        <label className="focus-task-select"><span>Поточне завдання</span>
          <select value={taskId} onChange={(event) => setTaskId(event.target.value)} disabled={running}>
            <option value="">Самостійне навчання</option>
            {tasks.filter((task) => !task.completed).map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
          </select>
        </label>

        <div className="timer-controls">
          <button className="button button-primary timer-main-button" onClick={() => setRunning((value) => !value)}>
            {running ? <Pause size={17} /> : <Play size={17} />} {running ? "Пауза" : "Почати"}
          </button>
          <button className="button button-outline" onClick={() => { setRunning(false); setSecondsLeft(duration); }}><RotateCcw size={16} /> Скинути</button>
        </div>
      </section>

      <aside className="focus-side">
        <section className="panel focus-summary-card">
          <div className="summary-icon"><CheckCircle2 size={19} /></div>
          <span className="eyebrow">СЬОГОДНІ</span>
          <strong>{todayFocusMinutes} хв</strong>
          <p>Час зосередженої роботи</p>
          <div className="focus-goal-track"><span style={{ width: `${Math.min(100, (todayFocusMinutes / Math.max(1, dailyGoal)) * 100)}%` }} /></div>
          <small>Ціль: {dailyGoal} хв на день</small>
        </section>

        <section className="panel session-history">
          <div className="panel-heading"><div><span className="eyebrow">ОСТАННІ СЕСІЇ</span><h2>Історія фокусу</h2></div><BookOpen size={18} /></div>
          {sessions.filter((session) => session.type === "focus").slice(0, 5).map((session) => (
            <div className="session-row" key={session.id}>
              <span className="session-dot" />
              <div><strong>{session.taskTitle}</strong><small>{new Date(session.createdAt).toLocaleString("uk-UA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</small></div>
              <b>{session.minutes} хв</b>
            </div>
          ))}
          {!sessions.some((session) => session.type === "focus") && <p className="muted-empty">Завершені фокус-сесії з'являться тут.</p>}
        </section>
      </aside>
    </div>
  );
}
