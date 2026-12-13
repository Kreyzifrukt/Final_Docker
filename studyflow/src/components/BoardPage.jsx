import { useMemo, useState } from "react";
import { Bookmark, Plus, Search, SlidersHorizontal } from "lucide-react";
import AnnouncementCard from "./AnnouncementCard.jsx";
import AnnouncementDetail from "./AnnouncementDetail.jsx";
import { ANNOUNCEMENT_CATEGORIES } from "../data/initialAnnouncements.js";
import { getVisibleAnnouncements } from "../utils/announcements.js";

// Відображає дошку оголошень із пошуком, категоріями, збереженням і обговореннями.
export default function BoardPage({
  announcements,
  profileName,
  savedIds,
  onCreate,
  onEdit,
  onDelete,
  onToggleLike,
  onToggleSaved,
  onAddComment,
}) {
  const [category, setCategory] = useState("Усі");
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedId, setSelectedId] = useState(null);
  const safeSavedIds = Array.isArray(savedIds) ? savedIds : [];

  const visibleAnnouncements = useMemo(
    () => getVisibleAnnouncements(announcements, { query, category, scope, savedIds: safeSavedIds, sortBy }),
    [announcements, query, category, scope, safeSavedIds, sortBy],
  );
  const selectedAnnouncement = announcements.find((item) => item.id === selectedId) ?? null;
  const myPosts = announcements.filter((item) => item.isOwner === true).length;
  const savedCount = announcements.filter((item) => safeSavedIds.includes(item.id)).length;

  return (
    <div className="page-container">
      <div className="page-intro">
        <div>
          <span className="eyebrow">ОБМІН ДОСВІДОМ ТА МАТЕРІАЛАМИ</span>
          <h1>Дошка оголошень</h1>
          <p>Ділися матеріалами, шукай партнерів для навчання та обговорюй теми.</p>
        </div>
        <button className="button button-primary" onClick={onCreate}><Plus size={16} /> Створити оголошення</button>
      </div>

      <section className="board-overview">
        <div><span className="board-overview-icon"><SlidersHorizontal size={18} /></span><div><strong>{announcements.length}</strong><small>усіх публікацій</small></div></div>
        <div><span className="board-overview-icon board-overview-mint"><Plus size={18} /></span><div><strong>{myPosts}</strong><small>мої оголошення</small></div></div>
        <div><span className="board-overview-icon"><Bookmark size={18} /></span><div><strong>{savedCount}</strong><small>збережено</small></div></div>
        <div className="board-overview-note">Профіль: <strong>{profileName || "Студент"}</strong>. Активність на дошці зберігається локально в цьому браузері.</div>
      </section>

      <div className="board-scopes" role="tablist" aria-label="Розділи дошки">
        {[
          { id: "all", label: "Усі оголошення", count: announcements.length },
          { id: "mine", label: "Мої публікації", count: myPosts },
          { id: "saved", label: "Збережені", count: savedCount },
        ].map((item) => (
          <button key={item.id} role="tab" aria-selected={scope === item.id} className={scope === item.id ? "board-scope active" : "board-scope"} onClick={() => setScope(item.id)}>
            {item.label}<span>{item.count}</span>
          </button>
        ))}
      </div>

      <div className="board-toolbar">
        <label className="search-box board-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Пошук за темою, предметом або автором..." /></label>
        <label className="board-sort"><span>Сортування</span><select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="newest">Найновіші</option><option value="discussed">Активні обговорення</option></select></label>
        <span className="board-results">Знайдено: <strong>{visibleAnnouncements.length}</strong></span>
      </div>

      <div className="board-categories">
        {["Усі", ...ANNOUNCEMENT_CATEGORIES].map((item) => <button key={item} className={category === item ? "board-category active" : "board-category"} onClick={() => setCategory(item)}>{item}</button>)}
      </div>

      {visibleAnnouncements.length ? <section className="announcement-grid">
        {visibleAnnouncements.map((announcement) => (
          <AnnouncementCard
            key={announcement.id}
            announcement={announcement}
            isSaved={safeSavedIds.includes(announcement.id)}
            onOpen={() => setSelectedId(announcement.id)}
            onToggleLike={() => onToggleLike(announcement.id)}
            onToggleSaved={() => onToggleSaved(announcement.id)}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </section> : <section className="panel board-empty">
        <span className="empty-icon"><Search size={22} /></span>
        <strong>Нічого не знайдено</strong>
        <p>Спробуй іншу категорію або пошуковий запит.</p>
        <button className="button button-outline" onClick={() => { setCategory("Усі"); setQuery(""); setScope("all"); }}>Скинути фільтри</button>
      </section>}

      <AnnouncementDetail
        announcement={selectedAnnouncement}
        isSaved={selectedAnnouncement ? safeSavedIds.includes(selectedAnnouncement.id) : false}
        onClose={() => setSelectedId(null)}
        onToggleLike={onToggleLike}
        onToggleSaved={onToggleSaved}
        onAddComment={onAddComment}
      />
    </div>
  );
}
