import test from "node:test";
import assert from "node:assert/strict";
import { formatDate, getLocalDateKey, getRelativeDateLabel, getTodayString, isOverdue } from "../src/utils/date.js";

// Контракт даты: календарний день має бути незалежним від часу доби.
test("getTodayString returns a YYYY-MM-DD date", () => {
  assert.match(getTodayString(), /^\d{4}-\d{2}-\d{2}$/);
});

test("getRelativeDateLabel recognizes today", () => {
  assert.equal(getRelativeDateLabel(getTodayString()), "Сьогодні");
});

test("isOverdue ignores completed tasks", () => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const taskDate = getTodayString(yesterday);

  assert.equal(isOverdue({ date: taskDate, completed: false }), true);
  assert.equal(isOverdue({ date: taskDate, completed: true }), false);
});

test("tasks without a date are not overdue", () => {
  assert.equal(isOverdue({ date: "", completed: false }), false);
});

 
// Перевіряємо відносні назви на датах, які створюються від поточного дня,
// тому тест не стає застарілим після зміни календарного місяця чи року.
test("getRelativeDateLabel recognizes tomorrow and yesterday", () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  assert.equal(getRelativeDateLabel(getTodayString(tomorrow)), "Завтра");
  assert.equal(getRelativeDateLabel(getTodayString(yesterday)), "Учора");
});

test("date helpers handle empty or invalid values safely", () => {
  assert.equal(getRelativeDateLabel(""), "Без терміну");
  assert.equal(getRelativeDateLabel("not-a-date"), "Некоректна дата");
  assert.equal(formatDate("not-a-date"), "Некоректна дата");
  assert.equal(getLocalDateKey("not-a-timestamp"), "");
});
