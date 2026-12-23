# Feature ownership

Phase 8 runtime code uses feature-first ownership defined by EFA-233.

Feature areas: `auth`, `home`, `accounts`, `assessment`, `content`, `learning`, `progress` and `operations`.

Each feature owns its pages, components, hooks/controller logic, API mapping, schemas, types and tests. Do not deep-import another feature's internals. Move code into `src/shared` only when it is genuinely cross-cutting or a foundational primitive.

Implemented ownership: `auth` owns memory-only identity/session lifecycle and an authorized
request closure. `assessment` owns Student objective Placement and Admin review pages,
controllers, validated API projections and tests. Application bootstrap composes them;
Assessment cannot import Auth internals or access protected storage directly.

`accounts` owns the Admin screens for Student/Guardian accounts and Guardian–Student links.
`content` owns the Admin approval pages, `learning` the path, lesson, practice, quiz and review pages,
`progress` the Student progress and profile pages and the Guardian pages, and `operations` monitoring.
`src/app/routes/routes.tsx` lists the pages of each role; `RoleLayout` draws the menu from it.
Hash links are used so moving between pages keeps the memory-only session.

For parallel frontend work, a task should primarily modify its own feature area. Shared-foundation changes must be explicitly in scope to reduce merge conflicts.
