const EMPTY_COMMENTS = [];

// Повертає рядок або порожнє значення, якщо отримано інший тип даних.
function safeText(value) {
  return typeof value === "string" ? value : "";
}

// Перетворює дату на часову мітку; некоректні значення замінює нулем.
function safeTimestamp(value) {
  const timestamp = value ? Date.parse(value) : 0;
  return Number.isFinite(timestamp) ? timestamp : 0;
}

// Перевіряє коментар і приводить його поля до очікуваного формату.
function normalizeComment(comment) {
  if (!comment || typeof comment !== "object") return null;

  const text = safeText(comment.text).trim();
  if (!text) return null;

  return {
    id: safeText(comment.id) || `comment-${safeTimestamp(comment.createdAt)}-${text.slice(0, 12)}`,
    authorName: safeText(comment.authorName).trim() || "Студент",
    text,
    createdAt: safeText(comment.createdAt) || new Date(0).toISOString(),
  };
}

/// Нормалізує оголошення та додає значення за замовчуванням для нових полів.
export function normalizeAnnouncement(announcement) {
  const source = announcement && typeof announcement === "object" ? announcement : {};
  const comments = Array.isArray(source.comments)
    ? source.comments.map(normalizeComment).filter(Boolean)
    : EMPTY_COMMENTS;

  return {
    ...source,
    id: safeText(source.id),
    title: safeText(source.title),
    description: safeText(source.description),
    category: safeText(source.category),
    subject: safeText(source.subject),
    authorName: safeText(source.authorName) || "Студент",
    createdAt: safeText(source.createdAt),
    likedByMe: source.likedByMe === true,
    comments,
  };
}

/// Фільтрує й сортує оголошення без зміни початкового масиву.
export function getVisibleAnnouncements(announcements, options = {}) {
  const {
    query = "",
    category = "Усі",
    scope = "all",
    savedIds = [],
    sortBy = "newest",
  } = options;
  const normalizedQuery = safeText(query).trim().toLocaleLowerCase("uk-UA");
  const savedIdSet = new Set(Array.isArray(savedIds) ? savedIds : []);

  const visible = (Array.isArray(announcements) ? announcements : [])
    .map(normalizeAnnouncement)
    .filter((post) => {
      if (scope === "mine" && post.isOwner !== true) return false;
      if (scope === "saved" && !savedIdSet.has(post.id)) return false;
      if (category !== "Усі" && post.category !== category) return false;

      if (!normalizedQuery) return true;

      const searchable = [
        post.title,
        post.description,
        post.subject,
        post.authorName,
      ].join(" ").toLocaleLowerCase("uk-UA");

      return searchable.includes(normalizedQuery);
    });

  return visible.sort((a, b) => {
    if (sortBy === "discussed") {
      const commentDifference = b.comments.length - a.comments.length;
      if (commentDifference !== 0) return commentDifference;
    }

    return safeTimestamp(b.createdAt) - safeTimestamp(a.createdAt);
  });
}

// Створює копію оголошення зі зміненим станом вподобання.
export function toggleAnnouncementLike(announcement) {
  const normalized = normalizeAnnouncement(announcement);
  return {
    ...normalized,
    likedByMe: !normalized.likedByMe,
  };
}

// Додає коректний коментар до копії оголошення.
export function appendAnnouncementComment(announcement, comment) {
  const normalized = normalizeAnnouncement(announcement);
  const nextComment = normalizeComment(comment);

  if (!nextComment) return normalized;

  return {
    ...normalized,
    comments: [...normalized.comments, nextComment],
  };
}
