// Резервну копію перевіряємо без UI, щоб некоректний JSON не потрапляв у сховище.
import test from "node:test";
import assert from "node:assert/strict";
import { validateBackup } from "../src/utils/backup.js";

const validBackup = {
  application: "StudyFlow",
  schemaVersion: 3,
  tasks: [{
    id: "task-1",
    title: "Підготуватися до захисту",
    subject: "Проєкт",
    date: "2026-12-22",
    priority: "Високий",
    estimateMinutes: 45,
    completed: false,
  }],
  sessions: [{
    id: "session-1",
    type: "focus",
    minutes: 25,
    taskId: "task-1",
    createdAt: "2026-12-21T10:00:00.000Z",
  }],
  lessons: [{
    id: "lesson-1",
    subject: "Програмування",
    dayOfWeek: 1,
    startTime: "09:00",
    endTime: "10:30",
  }],
  announcements: [{
    id: "post-1",
    title: "Навчальні матеріали",
    description: "Приклад публікації для дошки.",
    category: "Навчальні матеріали",
    createdAt: "2026-12-21T10:00:00.000Z",
  }],
  dailyGoal: 120,
};

test("accepts a complete StudyFlow backup", () => {
  assert.deepEqual(validateBackup(validBackup), { valid: true, message: "" });
});

test("accepts an older backup without lessons and announcements", () => {
  assert.equal(validateBackup({ tasks: validBackup.tasks, sessions: [] }).valid, true);
});

test("rejects data that is not a JSON object", () => {
  assert.equal(validateBackup(null).valid, false);
  assert.equal(validateBackup([]).valid, false);
});

test("rejects a task without its required title or subject", () => {
  const backup = { tasks: [{ id: "task-1", title: "", subject: "React" }] };
  assert.equal(validateBackup(backup).valid, false);
});

test("rejects a focus session with a non-positive duration", () => {
  const backup = { tasks: [], sessions: [{ id: "s1", type: "focus", minutes: 0, createdAt: "2026-12-21T10:00:00Z" }] };
  assert.equal(validateBackup(backup).valid, false);
});

test("rejects a lesson with an invalid weekday or reversed time range", () => {
  const invalidDay = { tasks: [], lessons: [{ id: "l1", subject: "React", dayOfWeek: 8, startTime: "09:00", endTime: "10:00" }] };
  const invalidTime = { tasks: [], lessons: [{ id: "l1", subject: "React", dayOfWeek: 1, startTime: "10:00", endTime: "09:00" }] };

  assert.equal(validateBackup(invalidDay).valid, false);
  assert.equal(validateBackup(invalidTime).valid, false);
});

test("rejects an announcement without a description", () => {
  const backup = { tasks: [], announcements: [{ id: "p1", title: "Зустріч", description: "" }] };
  assert.equal(validateBackup(backup).valid, false);
});

test("rejects a backup that identifies another application", () => {
  const backup = { ...validBackup, application: "AnotherApp" };
  assert.equal(validateBackup(backup).valid, false);
});
