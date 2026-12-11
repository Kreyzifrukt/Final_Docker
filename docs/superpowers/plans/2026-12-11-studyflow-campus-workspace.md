# StudyFlow Campus Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Upgrade StudyFlow's board and timetable with meaningful local-first interactions while preserving its React/Vite/Docker architecture.

**Architecture:** Keep domain logic in pure JavaScript utilities and UI state in the existing React components and localStorage hook. The board gains profile-aware local comments, likes, saved posts, detail view, scopes, and sorting; the schedule gains a seven-day visual grid while retaining its day timeline.

**Tech Stack:** React 18, Vite 6, JavaScript ES modules, lucide-react, CSS, Node built-in test runner, localStorage.

**Spec:** `docs/superpowers/specs/2026-12-11-studyflow-campus-workspace-design.md`

## Global Constraints

- No new runtime dependencies.
- Keep all application changes under `studyflow/`.
- Keep the interface in Ukrainian.
- Keep profile, saved posts, comments, reactions, schedule, and tasks local to the current browser.
- Do not add server authentication, remote sync, or Parse/Expo/SQLite code.
- JSON backup export uses schema version 4 and remains compatible with version 3 files.
- Preserve existing task, focus, analytics, deadline, day-schedule, and Docker behavior.

## Review Focus

- Version 3 backups omit profile, saved IDs, and interaction fields; they must import with safe defaults (Task 2: add compatibility tests for missing version 4 fields).
- Corrupt or partial legacy announcement records may omit comments, timestamps, or optional text; the board must not crash (Task 1: normalization tests).
- Saved IDs may refer to deleted posts; the saved view must show only existing posts (Task 1: saved-scope test).
- Lessons may fall outside the normal day window; the grid must expand rather than clip them (Task 3: bounds tests).
- A long subject name or narrow viewport may crowd the seven-day timetable; the grid must remain readable and horizontally scrollable (Task 4: manual responsive review and build verification).

---

### Task 1: Announcement domain utilities

**Files:**
- Create: `studyflow/src/utils/announcements.js`
- Create: `studyflow/tests/announcements.test.js`

**Interfaces:**
- Produces `normalizeAnnouncement(announcement)`, `getVisibleAnnouncements(announcements, options)`, `toggleAnnouncementLike(announcement)`, and `appendAnnouncementComment(announcement, comment)`.
- `getVisibleAnnouncements` accepts `query`, `category`, `scope` (`all` | `mine` | `saved`), `sortBy` (`newest` | `discussed`), and `savedIds`; ownership uses the explicit `isOwner` flag. It returns a new filtered and sorted array without mutating its input.

- [x] **Step 1: Write tests first** for legacy normalization, case-insensitive search, category filtering, own-post filtering, saved filtering with stale IDs, newest sorting, discussion sorting, like toggling, and trimmed comment creation.
- [x] **Step 2: Run `npm test -- --test-name-pattern="announcement"`** from `studyflow/`; confirm failures identify the missing functions.
- [x] **Step 3: Implement the four pure utilities** with defensive defaults for missing text, malformed comment arrays, and invalid dates.
- [x] **Step 4: Run `npm test`** from `studyflow/`; all existing and new tests must pass.
- [x] **Step 5: Commit** as `feat: add announcement board domain utilities`.

### Task 2: Local profile and interactive announcement board

**Files:**
- Create: `studyflow/src/components/AnnouncementDetail.jsx`
- Modify: `studyflow/src/App.jsx`
- Modify: `studyflow/src/components/BoardPage.jsx`
- Modify: `studyflow/src/components/AnnouncementCard.jsx`
- Modify: `studyflow/src/components/AnnouncementEditor.jsx`
- Modify: `studyflow/src/styles.css`
- Test: `studyflow/tests/announcements.test.js`
- Test: `studyflow/tests/backup.test.js`

**Interfaces:**
- Consumes Task 1 utilities.
- `BoardPage` receives `announcements`, `profileName`, `savedIds`, and callbacks `onCreate`, `onEdit`, `onDelete`, `onToggleLike`, `onToggleSaved`, and `onAddComment`.
- `AnnouncementDetail` receives the selected announcement, saved state, close callback, like/save callbacks, and comment callback.
- `AnnouncementEditor` receives the current `profileName` and uses it as author for newly created owned posts.
- `SettingsPage` receives `profile` and `onProfileChange`; profile fields are `displayName` and `group`.

- [x] **Step 1: Add tests for interaction helpers and backup normalization** before wiring them into React; prove empty comments are ignored and absent profile/saved fields default safely.
- [x] **Step 2: Run the targeted announcement tests** and confirm the new expectations fail.
- [x] **Step 3: Add persistent profile and saved-ID state** in `App.jsx`; add local like/comment handlers; prune saved IDs when a post is deleted; update reset and backup import/export to schema version 4 while accepting version 3.
- [x] **Step 4: Implement board scopes, sorting, counts, search, details, save/unsave, local likes, and comments**. Preserve `isOwner` checks for edit/delete.
- [x] **Step 5: Add editable display name and study group in Settings**; use the profile name for new posts and comments; make the sidebar profile open Settings.
- [x] **Step 6: Add responsive and keyboard-friendly detail-modal styles** and clear copy explaining that the board is local to this browser.
- [x] **Step 7: Run `npm test && npm run build`** from `studyflow/`; both must pass.
- [x] **Step 8: Commit** as `feat: add local profiles and interactive announcement board`.

### Task 3: Timetable grid domain utilities

**Files:**
- Modify: `studyflow/src/utils/schedule.js`
- Modify: `studyflow/tests/schedule.test.js`

**Interfaces:**
- Produces `getScheduleBounds(lessons)` returning `startMinutes`, `endMinutes`, `totalMinutes`, and hourly `hourMarks`.
- Produces `getLessonLayout(lesson, bounds)` returning `topPercent` and `heightPercent` for absolute placement within the grid.
- Existing `findLessonConflict`, `getLessonDuration`, and `formatDuration` behavior remains unchanged.

- [x] **Step 1: Add tests first** for default 08:00–19:00 bounds, expansion before 08:00 and after 19:00, percentage placement, and safe handling of invalid lesson times.
- [x] **Step 2: Run `npm test -- --test-name-pattern="schedule"`** from `studyflow/`; confirm the new utility tests fail.
- [x] **Step 3: Implement schedule bounds and layout helpers** without changing overlap detection.
- [x] **Step 4: Run `npm test`** from `studyflow/`; all tests must pass.
- [x] **Step 5: Commit** as `feat: add timetable grid layout utilities`.

### Task 4: Seven-day timetable UI

**Files:**
- Modify: `studyflow/src/components/LessonsPage.jsx`
- Modify: `studyflow/src/styles.css`

**Interfaces:**
- Consumes Task 3 `getScheduleBounds` and `getLessonLayout`.
- Retains the existing `lessons`, `onCreate`, `onEdit`, and `onDelete` props.
- Adds a `Тиждень / День` view switch; both modes use the same lesson data and existing edit/delete handlers.

- [x] **Step 1: Implement the week grid** with a time axis, seven day columns, dynamically sized time range, and clickable lesson blocks that open the existing edit flow.
- [x] **Step 2: Keep the single-day timeline** and let users switch between week and day views without losing the selected day.
- [x] **Step 3: Add responsive overflow behavior** so the seven-day grid remains readable on narrow screens.
- [x] **Step 4: Run `npm test && npm run build`** from `studyflow/`; verify the full test suite and production build.
- [x] **Step 5: Commit** as `feat: add interactive weekly timetable grid`.

## Completion Checklist

- [x] Announcement utility tests cover all filters and normalizers.
- [x] Existing and version 3 JSON backups remain importable.
- [x] Profile and board interactions persist after reload.
- [x] Day and week schedule views both work.
- [x] Schedule conflicts remain blocked.
- [x] Tests, Vite build, and Docker image build pass.


## Execution Record

- All four implementation tasks are complete on `feat/studyflow-campus-workspace`.
- The board, profile, backup migration, day view, and week view remain browser-local; no backend or runtime dependency was added.
- Final verified application commit: `84929ffae8e20731c274aeee3ec744ca63040a57`. GitHub Actions run **#45** passed: **30/30 tests**, Vite production build, and Docker image build. The branch was advanced afterward by a documentation-only plan status update.
- Manual browser interaction testing is not available in this remote repository workflow; narrow-screen behavior and keyboard affordances were implemented in CSS and component logic, but still merit a visual smoke test in a browser.
