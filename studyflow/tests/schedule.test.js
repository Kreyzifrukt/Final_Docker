import test from "node:test";
import assert from "node:assert/strict";
// Тестуємо правила розкладу без React і DOM: це чисті функції з часовими значеннями.
import { findLessonConflict, formatDuration, getLessonDuration } from "../src/utils/schedule.js";

const existingLesson = {
  id: "lesson-a",
  subject: "React",
  dayOfWeek: 2,
  startTime: "09:00",
  endTime: "10:30",
};

test("findLessonConflict detects overlapping lessons on the same day", () => {
  const candidate = { id: "lesson-b", dayOfWeek: 2, startTime: "10:00", endTime: "11:00" };
  assert.equal(findLessonConflict([existingLesson], candidate), existingLesson);
});

test("adjacent lessons do not count as an overlap", () => {
  const candidate = { id: "lesson-b", dayOfWeek: 2, startTime: "10:30", endTime: "11:30" };
  assert.equal(findLessonConflict([existingLesson], candidate), null);
});

test("lessons on different days do not conflict", () => {
  const candidate = { id: "lesson-b", dayOfWeek: 3, startTime: "09:30", endTime: "10:00" };
  assert.equal(findLessonConflict([existingLesson], candidate), null);
});

test("editing a lesson ignores itself", () => {
  const candidate = { ...existingLesson, startTime: "09:15", endTime: "10:00" };
  assert.equal(findLessonConflict([existingLesson], candidate), null);
});

test("lesson duration and duration formatting are calculated correctly", () => {
  assert.equal(getLessonDuration("08:30", "10:00"), 90);
  assert.equal(formatDuration(90), "1 год 30 хв");
  assert.equal(formatDuration(45), "45 хв");
});

 
test("a new lesson conflicts when it fully contains an existing lesson", () => {
  const candidate = { id: "lesson-b", dayOfWeek: 2, startTime: "08:00", endTime: "11:00" };
  assert.equal(findLessonConflict([existingLesson], candidate), existingLesson);
});

test("zero-minute duration is formatted without a negative value", () => {
  assert.equal(getLessonDuration("09:00", "09:00"), 0);
  assert.equal(formatDuration(0), "0 хв");
});
