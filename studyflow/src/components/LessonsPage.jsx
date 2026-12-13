import { useMemo, useState } from "react";
import { CalendarDays, Clock3, Plus } from "lucide-react";
import LessonCard from "./LessonCard.jsx";
import { getCurrentWeekDay, WEEK_DAYS } from "../data/initialLessons.js";
import { getLessonLayout, getScheduleBounds } from "../utils/schedule.js";

// Форматує кількість хвилин від початку доби як час HH:00.
function formatHour(minutes) {
  const hours = Math.floor(minutes / 60);
  return `${String(hours).padStart(2, "0")}:00`;
}

// Відображає тижневу сітку або детальний розклад вибраного дня.
export default function LessonsPage({ lessons, onCreate, onEdit, onDelete }) {
  const [selectedDay, setSelectedDay] = useState(getCurrentWeekDay());
  const [viewMode, setViewMode] = useState("week");
  const currentDay = WEEK_DAYS.find((day) => day.id === selectedDay);

  const sortedLessons = useMemo(
    () => [...lessons].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)),
    [lessons],
  );
  const dayLessons = useMemo(
    () => sortedLessons.filter((lesson) => lesson.dayOfWeek === selectedDay),
    [sortedLessons, selectedDay],
  );
  const bounds = useMemo(() => getScheduleBounds(lessons), [lessons]);

  const totalMinutes = dayLessons.reduce((sum, lesson) => {
    const [startHour, startMinute] = lesson.startTime.split(":").map(Number);
    const [endHour, endMinute] = lesson.endTime.split(":").map(Number);
    return sum + (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  }, 0);

  return (
    <div className="page-container">
      <div className="page-intro">
        <div><span className="eyebrow">ТИЖНЕВИЙ ПЛАН ЗАНЯТЬ</span><h1>Розклад пар</h1><p>Переглядай тиждень цілком або зосередься на конкретному дні.</p></div>
        <button className="button button-primary" onClick={onCreate}><Plus size={16} /> Додати заняття</button>
      </div>

      <section className="week-summary">
        <div className="week-summary-copy"><span className="eyebrow">УСЬОГО В РОЗКЛАДІ</span><strong>{lessons.length} <small>занять на тиждень</small></strong></div>
        <div className="week-day-counts">{WEEK_DAYS.map((day) => {
          const count = lessons.filter((lesson) => lesson.dayOfWeek === day.id).length;
          return <button key={day.id} className={selectedDay === day.id ? "week-day-count active" : "week-day-count"} onClick={() => { setSelectedDay(day.id); setViewMode("day"); }}><span>{day.shortName}</span><strong>{count}</strong></button>;
        })}</div>
      </section>

      <div className="schedule-view-toolbar">
        <div className="lesson-view-switch" role="tablist" aria-label="Режим перегляду розкладу">
          <button role="tab" aria-selected={viewMode === "week"} className={viewMode === "week" ? "active" : ""} onClick={() => setViewMode("week")}>Тиждень</button>
          <button role="tab" aria-selected={viewMode === "day"} className={viewMode === "day" ? "active" : ""} onClick={() => setViewMode("day")}>Один день</button>
        </div>
        <span className="schedule-range-label"><Clock3 size={13} /> {formatHour(bounds.startMinutes)} – {formatHour(bounds.endMinutes)}</span>
      </div>

      {viewMode === "week" ? (
        <section className="panel week-grid-panel">
          <div className="week-grid-scroll">
            <div className="week-grid-inner">
              <div className="week-grid-head">
                <div className="week-time-heading">ЧАС</div>
                {WEEK_DAYS.map((day) => {
                  const count = lessons.filter((lesson) => lesson.dayOfWeek === day.id).length;
                  return (
                    <button key={day.id} className={selectedDay === day.id ? "week-day-heading selected" : "week-day-heading"} onClick={() => { setSelectedDay(day.id); setViewMode("day"); }}>
                      <strong>{day.shortName}</strong><span>{day.name}</span><small>{count} пар</small>
                    </button>
                  );
                })}
              </div>
              <div className="week-grid-body">
                <div className="week-time-track" style={{ height: `${bounds.totalMinutes}px` }}>
                  {bounds.hourMarks.map((minute) => (
                    <span key={minute} className="week-time-label" style={{ top: `${((minute - bounds.startMinutes) / bounds.totalMinutes) * 100}%` }}>{formatHour(minute)}</span>
                  ))}
                </div>
                {WEEK_DAYS.map((day) => {
                  const dayItems = sortedLessons.filter((lesson) => lesson.dayOfWeek === day.id);
                  return (
                    <div className="week-day-track" key={day.id} style={{ height: `${bounds.totalMinutes}px` }}>
                      {bounds.hourMarks.map((minute) => (
                        <span key={minute} className="week-hour-line" style={{ top: `${((minute - bounds.startMinutes) / bounds.totalMinutes) * 100}%` }} />
                      ))}
                      {dayItems.map((lesson) => {
                        const layout = getLessonLayout(lesson, bounds);
                        return (
                          <button
                            key={lesson.id}
                            className="week-lesson-block"
                            style={{ top: `${layout.topPercent}%`, height: `${layout.heightPercent}%` }}
                            onClick={() => onEdit(lesson)}
                            title={`${lesson.subject} · ${lesson.startTime}–${lesson.endTime}`}
                          >
                            <strong>{lesson.subject}</strong>
                            <span>{lesson.startTime}–{lesson.endTime}</span>
                            {lesson.room && <small>{lesson.room}</small>}
                          </button>
                        );
                      })}
                      {!dayItems.length && <button className="week-day-empty" onClick={() => { setSelectedDay(day.id); setViewMode("day"); }}>Немає пар</button>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <p className="week-grid-hint">Обери пару, щоб переглянути або змінити її. Натисни на день, щоб відкрити детальний список.</p>
        </section>
      ) : (
        <>
          <div className="weekday-tabs">
            {WEEK_DAYS.map((day) => <button key={day.id} className={selectedDay === day.id ? "weekday-tab active" : "weekday-tab"} onClick={() => setSelectedDay(day.id)}><span>{day.name}</span><small>{lessons.filter((lesson) => lesson.dayOfWeek === day.id).length} занять</small></button>)}
          </div>

          <section className="panel day-schedule-panel">
            <div className="day-schedule-heading">
              <div><span className="eyebrow"><CalendarDays size={12} /> ОБРАНИЙ ДЕНЬ</span><h2>{currentDay?.name}</h2></div>
              <span className="day-workload">{dayLessons.length} занять · {Math.floor(totalMinutes / 60)} год {totalMinutes % 60} хв</span>
            </div>
            {dayLessons.length ? <div className="lesson-timeline">{dayLessons.map((lesson) => <LessonCard key={lesson.id} lesson={lesson} onEdit={onEdit} onDelete={onDelete} />)}</div> : <div className="schedule-empty"><span className="empty-icon"><CalendarDays size={22} /></span><strong>На цей день занять немає</strong><p>Додай пару, щоб вона з'явилася в тижневому розкладі.</p><button className="button button-outline" onClick={onCreate}>Додати перше заняття</button></div>}
          </section>
        </>
      )}
    </div>
  );
}
