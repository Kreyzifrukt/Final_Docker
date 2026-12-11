// Невеликий блок статистики, який показує загальний прогрес користувача.
function ProgressCard({ totalTasks, completedTasks }) {
  // Якщо завдань немає, прогрес дорівнює нулю, щоб уникнути ділення на нуль.
  const progress = totalTasks === 0
    ? 0
    : Math.round((completedTasks / totalTasks) * 100);

  return (
    <section className="progress-card">
      <div className="progress-top">
        <div>
          <p className="eyebrow">ВАШ ПРОГРЕС</p>
          <h2>{progress}% <span>виконано</span></h2>
        </div>
        <div className="progress-count">
          <strong>{completedTasks}/{totalTasks}</strong>
          <span>завдань</span>
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label="Загальний прогрес"
      >
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <p className="progress-note">
        {totalTasks === 0
          ? "Додайте перше завдання, щоб почати."
          : completedTasks === totalTasks
            ? "Усі завдання виконано. Чудова робота!"
            : "Кожен виконаний пункт наближає вас до мети."}
      </p>
    </section>
  );
}

export default ProgressCard;
