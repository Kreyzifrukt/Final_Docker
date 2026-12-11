import test from "node:test";
import assert from "node:assert/strict";
import { normalizeStudyFlowBackup } from "../src/utils/backup.js";

const legacyBackup = {
  application: "StudyFlow",
  schemaVersion: 3,
  tasks: [{ id: "task-1", title: "React", subject: "Web" }],
  sessions: [],
  lessons: [],
  announcements: [{ id: "post-1", title: "Study group", description: "Join us" }],
  dailyGoal: 120,
};

test("version 3 backup receives default local profile and saved-post state", () => {
  const backup = normalizeStudyFlowBackup(legacyBackup);

  assert.equal(backup.schemaVersion, 4);
  assert.deepEqual(backup.profile, { displayName: "Студент", group: "" });
  assert.deepEqual(backup.savedAnnouncementIds, []);
});

test("backup normalization preserves version 4 profile and saved IDs", () => {
  const backup = normalizeStudyFlowBackup({
    ...legacyBackup,
    schemaVersion: 4,
    profile: { displayName: "  Олена  ", group: "КН-21" },
    savedAnnouncementIds: ["post-1", 42, "post-2"],
  });

  assert.deepEqual(backup.profile, { displayName: "Олена", group: "КН-21" });
  assert.deepEqual(backup.savedAnnouncementIds, ["post-1", "post-2"]);
});

test("backup normalization upgrades legacy announcements with interaction defaults", () => {
  const backup = normalizeStudyFlowBackup(legacyBackup);

  assert.equal(backup.announcements[0].likedByMe, false);
  assert.deepEqual(backup.announcements[0].comments, []);
});

test("backup normalization keeps optional legacy collections distinguishable", () => {
  const backup = normalizeStudyFlowBackup({
    ...legacyBackup,
    lessons: undefined,
    announcements: undefined,
  });

  assert.equal(backup.lessons, null);
  assert.equal(backup.announcements, null);
});

test("backup normalization rejects missing or invalid required task arrays", () => {
  assert.throws(
    () => normalizeStudyFlowBackup({ ...legacyBackup, tasks: "wrong" }),
    /коректної структури/,
  );
});
