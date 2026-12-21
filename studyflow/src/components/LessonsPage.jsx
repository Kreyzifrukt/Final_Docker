import { useMemo, useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import LessonCard from "./LessonCard.jsx";
import { getCurrentWeekDay, WEEK_DAYS } from "../data/initialLessons.js";
import { formatDuration, getLessonDuration } from "../utils/schedule.js";

// Сторінка перемикає сім днів тижня та показує розклад лише вибраного дня.
export default function LessonsPage({ lessons, onCreate, onEdit, onDelete }) {
  const [selectedDay, setSelectedDay] = useState(getCurrentWeekDay());
  const currentDay = WEEK_DAYS.find((day) => day.id === selectedDay);

  const dayLessons = useMemo(
    () => lessons
      .filter((lesson) => lesson.dayOfWeek === selectedDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [lessons, selectedDay]
  );

  // Тривалість обчислюється спільною функцією, щоб не дублювати формулу в різних компонентах.
  const totalMinutes = dayLessons.reduce(
    (sum, lesson) => sum + getLessonDuration(lesson.startTime, lesson.endTime),
    0
  );

  return (
    <div className="page-container">
      <div className="page-intro">
        <div><span className="eyebrow">ТИЖНЕВИЙ ПЛАН ЗАНЯТЬ</span><h1>Розклад пар</h1><p>Керуй постійними заняттями, аудиторіями та викладачами для кожного дня тижня.</p></div>
        <button className="button button-primary" onClick={onCreate}><Plus size={16} /> Додати заняття</button>
      </div>

      <section className="week-summary">
        <div className="week-summary-copy"><span className="eyebrow">УСЬОГО В РОЗКЛАДІ</span><strong>{lessons.length} <small>занять на тиждень</small></strong></div>
        <div className="week-day-counts">{WEEK_DAYS.map((day) => {
          const count = lessons.filter((lesson) => lesson.dayOfWeek === day.id).length;
          return <button key={day.id} className={selectedDay === day.id ? "week-day-count active" : "week-day-count"} onClick={() => setSelectedDay(day.id)}><span>{day.shortName}</span><strong>{count}</strong></button>;
        })}</div>
      </section>

      <div className="weekday-tabs">
        {WEEK_DAYS.map((day) => <button key={day.id} className={selectedDay === day.id ? "weekday-tab active" : "weekday-tab"} onClick={() => setSelectedDay(day.id)}><span>{day.name}</span><small>{lessons.filter((lesson) => lesson.dayOfWeek === day.id).length} занять</small></button>)}
      </div>

      <section className="panel day-schedule-panel">
        <div className="day-schedule-heading">
          <div><span className="eyebrow"><CalendarDays size={12} /> ОБРАНИЙ ДЕНЬ</span><h2>{currentDay?.name}</h2></div>
          <span className="day-workload">{dayLessons.length} занять · {formatDuration(totalMinutes)}</span>
        </div>
        {dayLessons.length ? <div className="lesson-timeline">{dayLessons.map((lesson) => <LessonCard key={lesson.id} lesson={lesson} onEdit={onEdit} onDelete={onDelete} />)}</div> : <div className="schedule-empty"><span className="empty-icon"><CalendarDays size={22} /></span><strong>На цей день занять немає</strong><p>Додай пару, щоб вона з'явилася в тижневому розкладі.</p><button className="button button-outline" onClick={onCreate}>Додати перше заняття</button></div>}
      </section>
    </div>
  );
}
