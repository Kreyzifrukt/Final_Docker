import { normalizeAnnouncement } from "./announcements.js";

export const DEFAULT_PROFILE = {
  displayName: "Студент",
  group: "",
};

// Перевіряє, що значення є звичайним об'єктом, а не масивом чи null.
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Перевіряє поля профілю та підставляє безпечні значення за замовчуванням.
function normalizeProfile(profile) {
  const source = isRecord(profile) ? profile : {};
  const displayName = typeof source.displayName === "string"
    ? source.displayName.trim()
    : "";

  return {
    displayName: displayName || DEFAULT_PROFILE.displayName,
    group: typeof source.group === "string" ? source.group.trim() : "",
  };
}

/// Перевіряє резервну копію та приводить її до актуальної версії формату.
export function normalizeStudyFlowBackup(input) {
  if (!isRecord(input)) {
    throw new Error("Файл не містить коректної структури навчальних даних.");
  }

  const validTasks = Array.isArray(input.tasks) && input.tasks.every(
    (task) => isRecord(task)
      && typeof task.id !== "undefined"
      && typeof task.title === "string"
      && typeof task.subject === "string",
  );
  const sessions = input.sessions ?? [];
  const validSessions = Array.isArray(sessions);
  const validLessons = input.lessons === undefined || (
    Array.isArray(input.lessons)
    && input.lessons.every((lesson) => isRecord(lesson)
      && lesson.id
      && typeof lesson.subject === "string"
      && Number.isInteger(lesson.dayOfWeek))
  );
  const validAnnouncements = input.announcements === undefined || (
    Array.isArray(input.announcements)
    && input.announcements.every((post) => isRecord(post)
      && post.id
      && typeof post.title === "string"
      && typeof post.description === "string")
  );

  if (!validTasks || !validSessions || !validLessons || !validAnnouncements) {
    throw new Error("Файл не містить коректної структури навчальних даних.");
  }

  const dailyGoal = Number.isFinite(input.dailyGoal)
    ? Math.min(600, Math.max(15, input.dailyGoal))
    : null;

  return {
    application: "StudyFlow",
    schemaVersion: 4,
    exportedAt: typeof input.exportedAt === "string" ? input.exportedAt : null,
    tasks: input.tasks,
    sessions,
    lessons: input.lessons === undefined ? null : input.lessons,
    announcements: input.announcements === undefined
      ? null
      : input.announcements.map(normalizeAnnouncement),
    dailyGoal,
    profile: normalizeProfile(input.profile),
    savedAnnouncementIds: Array.isArray(input.savedAnnouncementIds)
      ? input.savedAnnouncementIds.filter((id) => typeof id === "string")
      : [],
  };
}
