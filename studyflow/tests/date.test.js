import test from "node:test";
import assert from "node:assert/strict";
import { getRelativeDateLabel, getTodayString, isOverdue } from "../src/utils/date.js";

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
