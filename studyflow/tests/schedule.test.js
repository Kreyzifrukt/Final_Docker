import test from "node:test";
import assert from "node:assert/strict";
import { findLessonConflict, formatDuration, getLessonDuration, getLessonLayout, getScheduleBounds } from "../src/utils/schedule.js";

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


test("getScheduleBounds defaults to a daytime timetable range", () => {
  const bounds = getScheduleBounds([]);

  assert.equal(bounds.startMinutes, 8 * 60);
  assert.equal(bounds.endMinutes, 19 * 60);
  assert.equal(bounds.totalMinutes, 11 * 60);
  assert.deepEqual(bounds.hourMarks, Array.from({ length: 12 }, (_, index) => (8 + index) * 60));
});

test("getScheduleBounds expands to include early and late lessons", () => {
  const bounds = getScheduleBounds([
    { startTime: "07:15", endTime: "08:00" },
    { startTime: "18:30", endTime: "19:30" },
  ]);

  assert.equal(bounds.startMinutes, 7 * 60);
  assert.equal(bounds.endMinutes, 20 * 60);
  assert.equal(bounds.totalMinutes, 13 * 60);
  assert.equal(bounds.hourMarks[0], 7 * 60);
  assert.equal(bounds.hourMarks.at(-1), 20 * 60);
});

test("getScheduleBounds ignores lessons with invalid time values", () => {
  const bounds = getScheduleBounds([
    { startTime: "not-a-time", endTime: "25:00" },
  ]);

  assert.equal(bounds.startMinutes, 8 * 60);
  assert.equal(bounds.endMinutes, 19 * 60);
});

test("getLessonLayout converts lesson time into percentages within bounds", () => {
  const layout = getLessonLayout(
    { startTime: "09:00", endTime: "10:30" },
    { startMinutes: 8 * 60, endMinutes: 19 * 60, totalMinutes: 11 * 60 },
  );

  assert.equal(layout.topPercent, (60 / 660) * 100);
  assert.equal(layout.heightPercent, (90 / 660) * 100);
});

test("getLessonLayout safely ignores invalid lesson times", () => {
  assert.deepEqual(
    getLessonLayout(
      { startTime: "invalid", endTime: "10:00" },
      { startMinutes: 8 * 60, endMinutes: 19 * 60, totalMinutes: 11 * 60 },
    ),
    { topPercent: 0, heightPercent: 0 },
  );
});
