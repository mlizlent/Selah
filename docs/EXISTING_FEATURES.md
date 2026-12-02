# Existing Features Inventory (Selah v2)

Generated before the `v2-pages` additive work. Every entry below exists on `main` and must remain intact and working after this feature work.

## Frontend (frontend/src)

### App & routing
- `src/App.tsx` — App shell: `AuthProvider` wrapper, `BrowserRouter`, `Nav`, `Footer`, `AccountModal`, suspense boundary with `CardSkeleton` fallback, error boundary. Routes:
  - `/` → `Home`
  - `/prayer` → `PrayerHub` (tabs: share/mine/wall); index → `/prayer/share`
    - `/prayer/share` → `PrayerRequest`
    - `/prayer/mine` → `LazyPlaceholder` (protected)
    - `/prayer/wall` → `LazyPlaceholder`
  - `/nia` → `Companion`
  - `/testimonies` → `Testimonies` (index: same feed); `/testimonies/share` → `LazyPlaceholder` (protected)
  - `/popping` → `WhatsPopping` (index → `/popping/posts`); `/popping/posts` → `WhatsPopping`; `/popping/plans`, `/popping/plans/:planId`, `/popping/plans/:planId/day/:dayNumber` → `LazyPlaceholder`
  - `/journal`, `/journal/new`, `/journal/:entryId` → `LazyPlaceholder` (protected)
  - `/settings` → `LazyPlaceholder` (protected)
  - `/help` → `Help` (public, no login guard)
  - `/bible` → `Bible`
  - `/login` → `Login`

### Pages
- `src/pages/Home.tsx` — Hero, feature cards (Nia, Prayer, Testimonies, Bible), verse banner, safety boundary.
- `src/pages/Login.tsx` — Sign in form, forgot password, auth loading state.
- `src/pages/PrayerRequest.tsx` — Send a prayer request form (anonymous/with-name, category picker via `PRAYER_CATEGORIES`, body, crisis detection banner, submit to `/api/prayer-requests`), appointment booking form, tracked requests list (localStorage + polling).
- `src/pages/PrayerHub/index.tsx` — Prayer section shell with `TabBar` (Share | My Requests | Prayer Wall) + `Outlet`.
- `src/pages/Testimonies.tsx` — Read feed of approved testimonies (cards with author, date, status, report button), `TestimonyForm` modal (anonymous/with-name, crisis-flag handling via API), `CrisisModal`, `ReportModal`.
- `src/pages/WhatsPopping.tsx` — Clergy posts feed (cards, detail modal), skeletons, empty state.
- `src/pages/MyRequests.tsx` — User's prayer requests, appointments, testimonies; status chips; delete with confirmation; crisis-flagged markers; polling refresh.
- `src/pages/Settings.tsx` — Account (display name, email read-only, password note), Bible version (KJV/WEB/swahili, NLT/NIV disabled), Notifications (master switch, daily devotion + time Africa/Nairobi, plan reminders, follow-up check-ins, email enabled, web push coming soon), Privacy & data (default visibility, export, delete account with TYPE-DELETE confirm). Uses `settingsService`.
- `src/pages/Help.tsx` — Crisis resources from `resourcesService.list('KE')`, grouped by type (emergency/hotline/text/service), tel: links, hours, languages, verified badges, emergency disclaimer, works without login.
- `src/pages/CrisisResources.tsx` — Regional crisis resources page (KE / international), selector, disclaimer.
- `src/pages/Bible.tsx` — KJV reader (static chapter files), book/chapter pickers, search by reference, bookmarks, last read, progress, attribution.
- `src/pages/Companion.tsx` — Nia chat (Groq-backed `/api/companion` via `fetchCompanionReply`), verses, crisis escalation, prayer/appointment escalation modals, suggestions.
- `src/pages/Placeholder.tsx` — "Coming soon" stub used by not-yet-built routes.
- `src/pages/Priestess.tsx` — Priestess/admin dashboard (prayer, appointments, testimonies, moderation, posts tabs).
- `src/pages/AdminDashboard.tsx` — Admin stats/activity dashboard.

### Components
- `src/components/Nav.tsx` — Top bar: drawer toggle (top-left), language toggle (top-right), account area (avatar button when logged in → `AccountMenu`; "Log in / Sign up" text link when logged out), visible-on-mobile "Need help now?" link to `/help`, sidebar drawer with the five nav links (Home, Prayer Request, Nia, Testimonies, What's Popping), sign-in/sign-out in drawer.
- `src/components/AccountMenu.tsx` — Dropdown (role="menu"): My Journal, My Requests, Settings, Help, Log out; keyboard nav (arrows/Home/End/Escape), focus first item on open, outside-click close, `signOut` handler from auth.
- `src/components/TabBar.tsx` — `role="tablist"` segmented tab bar, `aria-selected`, keyboard not handled (click navigation), active underline with `shadow-primary-active`.
- `src/components/ConfirmDialog.tsx` — Confirm/cancel dialog with optional danger styling and custom content.
- `src/components/AccountModal.tsx` — Sign in / sign up modal.
- `src/components/Skeletons.tsx` — `CardSkeleton`, `VerseSkeleton`, `PostCardSkeleton`.
- `src/components/ErrorBoundary.tsx` — Classic error boundary with `PageErrorFallback` in App.

### Contexts / providers
- `src/contexts/AuthContext.tsx` — `AuthProvider`/`useAuth`: user, session, loading, isAdmin, username, signUp/signIn/signOut, `setUsername` (no-op). Hits `/api/auth/me`, `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`.
- `src/components/ProtectedRoute.tsx` — Redirects to `/login?from=...` while unauthenticated; `null` while loading.

### i18n
- `src/i18n/index.ts` — i18next + react-i18next + language detector (localStorage `selah-lang`, navigator), en + sw.
- `src/i18n/locales/en.json` — English strings (common, language, nav, account, tabs, footer, app, admin, home, auth, bible, testimonies, prayer, settings ×2, myRequests, crisis, help).
- `src/i18n/locales/sw.json` — Kiswahili translations.

### Libraries
- `src/lib/api.ts` — `api` client (get/post/patch/del, credentials: include, `ApiError`), `ApiUser` type. Base from `VITE_API_URL`, default same-origin.
- `src/lib/crisis.ts` — `detectCrisis` keyword heuristic + `CRISIS_RESOURCES` (US-focused fallback list).
- `src/lib/bible.ts` — `BIBLE_BOOKS` (66), `BIBLE_TRANSLATIONS` (kjv, web, bsb, swahili), `fetchChapter`/`fetchReference` with memory + localStorage cache, `BibleError`.
- `src/lib/verses.ts` — `VERSES` curated library (50 verses with themes), `matchVerses` text matcher.
- `src/lib/companion.ts` — `generateReply` rule-based companion with reflections, verses, crisis detection, `GREETING`.
- `src/lib/ai.ts` — `fetchCompanionReply` to `/api/companion`.
- `src/lib/id.ts` — `createId` (crypto.randomUUID fallback).

### Services (services layer; `USE_MOCK` = `(import.meta.env.VITE_API_MOCK ?? 'true') === 'true'`, backed by `services/client.ts` localStorage mock adapter)
- `src/services/client.ts` — `ApiClient` interface, `realClient` (= `api`), `MockClient` (localStorage-backed CRUD convention client), exported `client`.
- `src/services/burdens.ts` — `burdensService`: create/listMine/get/updateStatus/remove/setOnWall; `PrayerTheme`, `FollowUpStatus`, `PRAYER_THEMES`, `FOLLOW_UP_STATUSES`, adapters to legacy `/api/prayer-requests` shape.
- `src/services/wall.ts` — `wallService`: list (paginated, theme filter), togglePray, report, hide, shareFromBurden; `WallPost` type. Endpoint `/api/prayer-wall`.
- `src/services/journal.ts` — `journalService`: list/get/create/update/remove (mock only; real endpoints throw "not yet backed"); draft helpers `draftKey`/`loadDraft`/`saveDraft`/`clearDraft` (localStorage, try/catch); `JournalEntry` type.
- `src/services/plans.ts` — `plansService`: list/get/day/progress (start/pause/resume/restart/complete-day/reopen-day); seed plans + day content; `ReadingPlan`, `PlanDay`, `DayView` types. Mock only.
- `src/services/resources.ts` — `resourcesService.list(region)` → crisis resources; mock seed (KE) + real `/api/crisis-resources`.
- `src/services/settings.ts` — `settingsService`: get/patch/deleteAccount; `UserSettings`, `BibleVersion`, `BIBLE_VERSIONS`, `SettingsNotifications`. Mock uses `/api/settings/:id`; real uses `/api/settings`.
- `src/services/testimonies.ts` — `testimoniesService`: list/listMine/create/report/remove; `Testimony`, `CreateTestimonyInput` types. Mock + real `/api/testimonies`.

### Styles
- `src/index.css` — Tailwind base: CSS variables `--parchment-*`, `--primary-*` (50–900), `--ink-*`, `--gold-*` (light + `prefers-color-scheme: dark` variants); components `.btn-primary`/`.btn-ghost`/`.btn-gold`/`.card`/`.input-field`/`.verse-card`; utilities `.shadow-primary-active`.
- `frontend/tailwind.config.js` — theme.extend.colors (parchment/primary/ink/gold via `rgb(var(--...))`), fontFamily (serif/sans/explanation), font sizes d-*, keyframes/animations.

### Entry & config
- `src/main.tsx` — React 18 strict mode root, imports `./index.css` and `./i18n`.
- `frontend/index.html` — Vite entry, meta theme-color `#8B5CF6`, favicon `/vite.svg`.
- `frontend/vite.config.ts` — React plugin, `@` alias, `/api` + `/bible` proxies to `http://localhost:5178`.
- `frontend/tsconfig.app.json`, `frontend/tsconfig.json`, `frontend/tsconfig.node.json`, `frontend/eslint.config.js`, `frontend/postcss.config.js`.

## Backend (backend/)

### API server
- `backend/server.ts` — Express server (port 5178), CORS, sessions (HTTP-only cookie), endpoints:
  - Auth: `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/forgot-password`, `/api/auth/account` (DELETE own account + data)
  - Prayer: `/api/prayer-requests` (POST), `/api/prayer-requests/mine`, `/api/prayer-requests/:id` (GET, DELETE)
  - Appointments: `/api/appointments` (POST), `/api/appointments/mine`
  - Testimonies: `/api/testimonies` (GET approved, POST), `/api/testimonies/mine`, `/api/testimonies/:id` (DELETE), `/api/testimonies/:id/report` (POST)
  - Crisis resources: `/api/crisis-resources?region=`
  - Posts: `/api/posts` (GET; POST/PUT/DELETE admin)
  - Admin: `/api/admin/dashboard`, `/api/admin/prayer-requests/:id` (PATCH), `/api/admin/appointments/:id` (PATCH), `/api/admin/testimonies/:id` (PATCH/DELETE), `/api/admin/testimonies/queue`, `/api/admin/testimonies/:id/author`, clear-all / clear-prayer-requests / clear-appointments / clear-testimonies / clear-posts
  - Companion: `/api/companion` (Groq LLM)
  - Health: `/api/health`
- `backend/src/server/auth.ts` — session token, password hashing (scrypt), `getUserFromRequest`, `publicUser`, `setSessionCookie`.
- `backend/src/server/crisis.ts` — server-side `detectCrisis`.
- `backend/src/middleware/isAdmin.ts` — admin guard.
- `backend/src/server/db.ts` — Postgres `query` helper (`pg`).
- `backend/db/schema.sql` — `users`, `profiles`, `prayer_requests`, `testimonies`, `testimony_reports`, `moderation_audit`, `crisis_resources`, `appointments`, `priestess_posts`.

### Tests
- `backend/server.test.js`, `backend/auth.test.js` — server endpoint tests.
- `frontend/src/lib/bible.test.ts`, `frontend/src/lib/verses.test.ts` — pure function tests (run with `node --import tsx --test`).

## Notes
- `VITE_API_MOCK` defaults to `true`, so all service-layer mock adapters write to `localStorage` (`selah-mock:*` keys) and work without a backend.
- New pages in the v2 work render at routes that currently show `Placeholder` ("Coming soon"); `Placeholder.tsx` is kept (not deleted) even if no longer referenced by a route.
