# StudyFlow Campus Workspace Design

**Date:** 2026-12-11  
**Status:** Implementation authorized by the user in the conversation  
**Target:** `Kreyzifrukt/Final_Docker`, StudyFlow application

## Intent

The user considers the current StudyFlow experience too simple and asked to continue development using the `board-app` and `my-scredule-app` projects in `Kreyzifrukt/Study-for-AI` as references. The aim is to turn the existing announcement board and weekly schedule into more complete student-workspace modules without replacing the working React web application.

## Goals

1. Expand the announcement board from a searchable card list into a usable local discussion board:
   - Browse all, own, and saved announcements.
   - Search by title, description, subject, or author; filter by category; sort by newest or most discussed.
   - Open a full announcement view.
   - Add a local like state, save/unsave posts, and add comments.
   - Keep ownership actions restricted to posts marked as owned by the current local profile.
2. Add a simple editable local profile with display name and study group. Use the display name for new posts and comments.
3. Add a seven-day weekly timetable grid alongside the existing single-day timeline. Keep add/edit/delete behavior and conflict detection.
4. Keep the experience responsive and accessible, with visible disclosure that board activity is stored locally and is not a shared multi-user service.
5. Extend JSON backup data to schema version 4 while continuing to import existing version 3 backups.

## Non-goals

- Server-side authentication, passwords, accounts, or remote profiles.
- A real multi-user board, remote comments, or cross-device synchronization.
- Push notifications, chat, or a backend migration.
- Replacing React, Vite, Docker, Nginx, or the existing localStorage persistence model.

## Anti-goals

- Do not transplant the React Native/Expo application or add its backend dependencies to this Vite application.
- Do not pretend local reactions or comments are visible to other users.
- Do not copy incomplete reference implementation bugs.
- Do not break existing task, focus, analytics, deadline, Docker, or backup workflows.

## Reference findings

- `Sayts/board-app` in `Study-for-AI` has a login/register flow, a post feed with search and category filters, create/display/profile screens, and a Parse-backed service. Its current home screen does not pass the announcement to `PostCard`, and its search implementation contains an `include` typo. Those defects are not requirements.
- `Sayts/my-scredule-app` defines a lesson model, SQLite schema/repository, Redux slice, and seven-day constants. Its current schedule route is still a placeholder, so the useful reference is its data organization rather than a finished timetable UI.
- The target app already uses React 18, Vite 6, lucide-react, localStorage, JSON backup, Docker, and Nginx. It already has a single-day schedule view and a category/search/owner-aware board.

## Approaches considered

1. **Rebuild around Expo, SQLite, Redux, and Parse.** Rejected: it would replace the web/Docker stack, add infrastructure and dependencies, and still would not solve the requirement for a self-contained web app.
2. **Extend the existing React/localStorage architecture.** Selected: it preserves the working application and deploy path, supports the requested board and timetable workflows, and avoids introducing a server that the current project does not have.
3. **Only polish the existing screens.** Rejected: it would make the app look denser without adding meaningful capability.

## Data and interaction decisions

- Profile is local-only and stored under `studyflow-profile-v1`; its minimum fields are `displayName` and `group`. A default profile named `Студент` preserves current behavior.
- Saved announcement IDs are stored under `studyflow-saved-announcements-v1`.
- Each announcement may contain `likedByMe: boolean` and `comments: Array<{ id, authorName, text, createdAt }>`. Missing fields in older records normalize to false and an empty array.
- Likes describe only the current browser profile. Comments and saved posts remain local. The UI must disclose this rather than implying a public community.
- Existing `isOwner` remains the ownership marker for legacy/sample records. New posts use the local profile's display name.
- The schedule keeps the existing `dayOfWeek`, `startTime`, and `endTime` model. The new week grid is a second view, not a data migration.
- Schedule bounds default to 08:00–19:00 and expand when a lesson starts earlier or finishes later. The existing single-day timeline remains available.
- JSON export moves to schema version 4 and includes profile and saved IDs. Import accepts older backups and supplies defaults for absent fields.

## Constraints

- No new runtime dependencies.
- Keep source code under `studyflow/src`, tests under `studyflow/tests`, and project-specific design/plan documents in this repository.
- Preserve Ukrainian-language UI copy.
- Keep all user data in the browser; no remote calls are added.
- Continue to use the existing GitHub Actions build, test, and Docker validation workflow.

## Acceptance criteria

- The board can reliably filter, sort, open, like, save, comment on, and manage owned posts.
- Profile edits persist and are reflected in subsequently created posts and comments.
- The weekly schedule displays all seven days and positions lessons by time; selecting a lesson opens the existing editor.
- Existing day view and overlap detection still work.
- A version 3 backup imports without losing its existing tasks, sessions, lessons, or announcements.
- New board/profile data survives export/import.
- Automated tests cover announcement filtering/normalization and schedule-grid positioning.
- The application test suite, production build, and Docker image build pass.
