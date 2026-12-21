import { useMemo, useState } from "react";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import AnnouncementCard from "./AnnouncementCard.jsx";
import { ANNOUNCEMENT_CATEGORIES } from "../data/initialAnnouncements.js";

// Дошка працює з локальним списком публікацій. Пошук і фільтри впливають лише на відображення.
export default function BoardPage({ announcements, onCreate, onEdit, onDelete }) {
  const [category, setCategory] = useState("Усі");
  const [query, setQuery] = useState("");

  // useMemo перераховує список лише після зміни публікацій, категорії або пошукового запиту.
  const visibleAnnouncements = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("uk-UA");
    return announcements
      .filter((item) => category === "Усі" || item.category === category)
      .filter((item) => `${item.title} ${item.description} ${item.subject ?? ""} ${item.authorName ?? ""}`.toLocaleLowerCase("uk-UA").includes(normalized))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [announcements, category, query]);

  const myPosts = announcements.filter((item) => item.isOwner).length;

  return (
    <div className="page-container">
      <div className="page-intro">
        <div><span className="eyebrow">ОБМІН ДОСВІДОМ ТА МАТЕРІАЛАМИ</span><h1>Дошка оголошень</h1><p>Зберігай навчальні матеріали, ідеї та запитання в особистій дошці оголошень.</p></div>
        <button className="button button-primary" onClick={onCreate}><Plus size={16} /> Створити оголошення</button>
      </div>

      <p className="board-local-note">Локальний режим: оголошення зберігаються лише в цьому браузері та не синхронізуються з іншими користувачами або пристроями.</p>

      <section className="board-overview">
        <div><span className="board-overview-icon"><SlidersHorizontal size={18} /></span><div><strong>{announcements.length}</strong><small>публікацій у цій дошці</small></div></div>
        <div><span className="board-overview-icon board-overview-mint"><Plus size={18} /></span><div><strong>{myPosts}</strong><small>мої оголошення</small></div></div>
        <div className="board-overview-note">Фільтруй записи за категорією або ключовими словами.</div>
      </section>

      <div className="board-toolbar">
        <label className="search-box board-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Пошук оголошень, предметів та тем..." /></label>
        <span className="board-results">Знайдено: <strong>{visibleAnnouncements.length}</strong></span>
      </div>

      <div className="board-categories">
        {["Усі", ...ANNOUNCEMENT_CATEGORIES].map((item) => <button key={item} className={category === item ? "board-category active" : "board-category"} onClick={() => setCategory(item)}>{item}</button>)}
      </div>

      {visibleAnnouncements.length ? <section className="announcement-grid">
        {visibleAnnouncements.map((announcement) => <AnnouncementCard key={announcement.id} announcement={announcement} onEdit={onEdit} onDelete={onDelete} />)}
      </section> : <section className="panel board-empty">
        <span className="empty-icon"><Search size={22} /></span>
        <strong>Нічого не знайдено</strong>
        <p>Спробуй іншу категорію або пошуковий запит.</p>
        <button className="button button-outline" onClick={() => { setCategory("Усі"); setQuery(""); }}>Скинути фільтри</button>
      </section>}
    </div>
  );
}
