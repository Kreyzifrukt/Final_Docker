import { useState } from "react";

// Початкові значення полів форми винесені окремо, щоб не дублювати їх.
const emptyForm = {
  title: "",
  category: "Навчання",
  priority: "Середній",
  dueDate: "",
};

// Форма відповідає лише за введення даних та передачу їх батьківському компоненту.
function TaskForm({ onAddTask }) {
  const [formData, setFormData] = useState(emptyForm);

  // Оновлюємо тільки те поле, у якому користувач змінив значення.
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
  }

  // Перевіряємо назву та передаємо нове завдання до App.
  function handleSubmit(event) {
    event.preventDefault();

    const title = formData.title.trim();

    if (!title) {
      return;
    }

    onAddTask({
      ...formData,
      title,
    });

    // Після успішного додавання очищуємо текстове поле та дату.
    setFormData(emptyForm);
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <div className="form-heading">
        <div>
          <p className="eyebrow">НОВЕ ЗАВДАННЯ</p>
          <h2>Що потрібно зробити?</h2>
        </div>
        <span className="form-icon" aria-hidden="true">＋</span>
      </div>

      <label className="field field-wide">
        <span>Назва завдання</span>
        <input
          type="text"
          name="title"
          value={formData.title}
          onChange={handleChange}
          placeholder="Наприклад, підготуватися до іспиту"
          maxLength="90"
          required
        />
      </label>

      <div className="form-row">
        <label className="field">
          <span>Категорія</span>
          <select name="category" value={formData.category} onChange={handleChange}>
            <option>Навчання</option>
            <option>Програмування</option>
            <option>Особисте</option>
            <option>Інше</option>
          </select>
        </label>

        <label className="field">
          <span>Пріоритет</span>
          <select name="priority" value={formData.priority} onChange={handleChange}>
            <option>Низький</option>
            <option>Середній</option>
            <option>Високий</option>
          </select>
        </label>
      </div>

      <label className="field field-wide">
        <span>Кінцевий термін <small>(необов'язково)</small></span>
        <input
          type="date"
          name="dueDate"
          value={formData.dueDate}
          onChange={handleChange}
        />
      </label>

      <button className="primary-button" type="submit">
        Додати завдання <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}

export default TaskForm;
