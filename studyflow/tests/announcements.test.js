import test from "node:test";
import assert from "node:assert/strict";
import {
  appendAnnouncementComment,
  getVisibleAnnouncements,
  normalizeAnnouncement,
  toggleAnnouncementLike,
} from "../src/utils/announcements.js";

const posts = [
  {
    id: "mine-old",
    title: "React hooks notes",
    description: "A guide to effects",
    category: "Навчальні матеріали",
    subject: "React",
    authorName: "Олена",
    isOwner: true,
    createdAt: "2026-12-09T09:00:00.000Z",
    comments: [{ id: "c1", authorName: "Ігор", text: "Дякую", createdAt: "2026-12-09T10:00:00.000Z" }],
  },
  {
    id: "other-new",
    title: "Need a study partner",
    description: "Preparing for SQL",
    category: "Пошук напарника",
    subject: "SQL",
    authorName: "Марія",
    isOwner: false,
    createdAt: "2026-12-10T09:00:00.000Z",
    comments: [],
  },
  {
    id: "other-discussed",
    title: "Question about recursion",
    description: "Can someone explain the base case?",
    category: "Питання",
    subject: "Algorithms",
    authorName: "Денис",
    isOwner: false,
    createdAt: "2026-12-08T09:00:00.000Z",
    comments: [
      { id: "c2", authorName: "Олена", text: "Start with the stopping condition", createdAt: "2026-12-08T10:00:00.000Z" },
      { id: "c3", authorName: "Марія", text: "That helped", createdAt: "2026-12-08T11:00:00.000Z" },
    ],
  },
];

test("normalizeAnnouncement supplies defaults for legacy records", () => {
  const result = normalizeAnnouncement({ id: "legacy", title: "Old post" });

  assert.equal(result.likedByMe, false);
  assert.deepEqual(result.comments, []);
  assert.equal(result.title, "Old post");
});

test("normalizeAnnouncement removes malformed comments without mutating the source", () => {
  const source = { id: "legacy", comments: [null, { text: "Valid", authorName: "Аня" }, { text: "" }] };
  const result = normalizeAnnouncement(source);

  assert.equal(result.comments.length, 1);
  assert.equal(result.comments[0].text, "Valid");
  assert.equal(source.comments.length, 3);
});

test("getVisibleAnnouncements searches title, body, subject, and author case-insensitively", () => {
  assert.deepEqual(
    getVisibleAnnouncements(posts, { query: "rEaCt" }).map((post) => post.id),
    ["mine-old"],
  );
  assert.deepEqual(
    getVisibleAnnouncements(posts, { query: "марія" }).map((post) => post.id),
    ["other-new"],
  );
});

test("getVisibleAnnouncements filters by category", () => {
  assert.deepEqual(
    getVisibleAnnouncements(posts, { category: "Питання" }).map((post) => post.id),
    ["other-discussed"],
  );
});

test("getVisibleAnnouncements mine scope uses the explicit ownership flag", () => {
  assert.deepEqual(
    getVisibleAnnouncements(posts, { scope: "mine", profileName: "Марія" }).map((post) => post.id),
    ["mine-old"],
  );
});

test("getVisibleAnnouncements saved scope ignores stale IDs", () => {
  assert.deepEqual(
    getVisibleAnnouncements(posts, { scope: "saved", savedIds: ["other-new", "deleted-post"] }).map((post) => post.id),
    ["other-new"],
  );
});

test("getVisibleAnnouncements sorts newest first by default", () => {
  assert.deepEqual(
    getVisibleAnnouncements(posts).map((post) => post.id),
    ["other-new", "mine-old", "other-discussed"],
  );
});

test("getVisibleAnnouncements sorts discussed posts by comment count", () => {
  assert.deepEqual(
    getVisibleAnnouncements(posts, { sortBy: "discussed" }).map((post) => post.id),
    ["other-discussed", "mine-old", "other-new"],
  );
});

test("toggleAnnouncementLike returns a toggled copy", () => {
  const result = toggleAnnouncementLike(posts[0]);

  assert.equal(result.likedByMe, true);
  assert.equal(posts[0].likedByMe, undefined);
  assert.equal(toggleAnnouncementLike(result).likedByMe, false);
});

test("appendAnnouncementComment trims text and keeps the original immutable", () => {
  const result = appendAnnouncementComment(posts[1], {
    id: "new-comment",
    authorName: "Студент",
    text: "  Корисне пояснення  ",
    createdAt: "2026-12-11T10:00:00.000Z",
  });

  assert.equal(result.comments.length, 1);
  assert.equal(result.comments[0].text, "Корисне пояснення");
  assert.equal(posts[1].comments.length, 0);
});

test("appendAnnouncementComment ignores empty text", () => {
  const result = appendAnnouncementComment(posts[1], {
    id: "empty-comment",
    authorName: "Студент",
    text: "   ",
  });

  assert.equal(result.comments.length, 0);
});
