# NetLearn

NetLearn is a networking-focused Learning Management System with gamification: topics and lessons, XP and levels, a leaderboard, achievements, quizzes and a full admin panel. Dark, cyan-accented developer UI built with React + Tailwind.

## Tech Stack

| Layer    | Technology                                            |
| -------- | ----------------------------------------------------- |
| Frontend | React 18, TypeScript, Vite, React Router, Tailwind CSS, Lucide icons |
| Backend  | Node.js, Express, TypeScript, JWT auth, bcrypt        |
| Database | MongoDB (Atlas or any MongoDB URI via `.env`)          |

## Project Structure

```
netlearn/
├── backend/
│   └── src/
│       ├── config/        database.ts (MongoDB connection)
│       ├── controllers/   auth, users, topics, lessons, quizzes, leaderboard,
│       │                  achievements, analytics, admin
│       ├── middleware/    authMiddleware.ts (authenticate / protect / requireRole)
│       ├── models/        User, Topic, Lesson, Quiz, QuizAttempt,
│       │                  LessonProgress, Achievement, UserAchievement
│       ├── routes/        one router per feature, mounted under /api
│       ├── services/      xpService.ts (levels), achievementService.ts (auto-unlocks),
│       │                  analyticsService.ts
│       ├── types/         shared types + Express Request augmentation
│       ├── utils/         avatarStorage.ts (multer upload service)
│       ├── seed.ts        seeds admin, demo users, topics, lessons, achievements, quizzes
│       └── server.ts      Express app, mounts /api/* + /uploads
└── frontend/
    └── src/
        ├── components/    layout (sidebar shell), user (TopicCard, AchievementCard),
        │                  common (Modal, Avatar, StatCard, ProgressBar, guards, ...)
        ├── context/       AuthContext.tsx (login/register/logout, JWT persistence)
        ├── pages/         auth/, user/, admin/
        ├── services/      api.ts (typed apiRequest with automatic Bearer token)
        ├── types/         auth, user, topic, lesson, quiz, achievement
        ├── lib/           xp.ts (frontend mirror of the level curve)
        └── App.tsx        all routes (user + protected admin)
```

## Getting Started

### 1. Backend

```bash
cd backend
cp .env.example .env        # then fill in your values
npm install
npm run seed                # optional but recommended: seeds content + admin
npm run dev                 # starts on http://localhost:5000
```

`backend/.env`:

```
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
AVATAR_STORAGE_URL=
```

- Use a MongoDB Atlas connection string (no local MongoDB or Compass required).
- `CLIENT_URL` accepts a comma-separated list of allowed CORS origins.
- Avatars are uploaded to `backend/uploads/avatars/` and served from `/uploads`. To use external object storage (S3/Cloudinary), set `AVATAR_STORAGE_URL` to its public base URL — the URL is then stored on the user and the service module is the single place to extend.

### 2. Frontend

```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # starts on http://localhost:5173
```

### 3. First admin account

Registration always creates a USER. To create the first ADMIN, either run the seed script (which creates `admin@netlearn.io` / `Admin123!` — change it or set `ADMIN_EMAIL`/`ADMIN_PASSWORD` style credentials directly in `src/seed.ts`'s USERS list), or promote an existing user from another admin account at `/admin/users`. As a shortcut from the CLI you can also promote directly:

```bash
mongosh "$MONGODB_URI" --eval 'db.users.updateOne({email:"you@example.com"},{$set:{role:"ADMIN"}})'
```

## Demo Accounts (after seeding)

| Role | Email              | Password   | Notes                        |
| ---- | ------------------ | ---------- | ---------------------------- |
| ADMIN | admin@netlearn.io | Admin123!  | Full admin panel             |
| USER | alex@example.com   | Demo123!   | 1450 XP, level 5, top of leaderboard |
| USER | sarah@example.com  | Demo123!   | 1120 XP                      |

## Feature Overview

### Learners
- **Dashboard** (`/`) — welcome header, Total XP / Level / Account / Status cards, Continue Learning and Practice Quiz quick sections, account information.
- **Topics** (`/topics`) — published networking topics (11 seeded, from Networking Fundamentals to Cisco) with lesson counts and completion percentage.
- **Topic details** (`/topics/:topicId`) — ordered lesson list with completion state, estimated time and XP reward.
- **Lesson viewer** (`/lessons/:lessonId`) — content reader with Mark as Complete, XP award ("Lesson Completed! You earned +X XP"), next-lesson navigation and duplicate protection ("You already completed this lesson.").
- **Quizzes** (`/quizzes`, `/quizzes/:quizId`) — take published quizzes, instant grading, answer review, XP on the first attempt only.
- **Leaderboard** (`/leaderboard`) — live XP ranking, champion podium with Crown for #1, ranking list for the rest.
- **Achievements** (`/achievements`) — statistics (total, unlocked, in progress, completion %) and cards with progress bars ("3 / 5 lessons", 60%), XP rewards, locked/unlocked states and unlock dates.
- **Profile** (`/profile`) — avatar upload with preview/replace/remove (first-letter fallback), username editing, XP/level progress and learning progress.
- **Logout confirmation** — logging out (user or admin) asks for confirmation first; progress is saved automatically.

### Gamification
- Lessons award `xpReward` exactly once (unique `user + lesson` progress index).
- Levels derive from XP via the centralized `xpService` curve: L1=0, L2=100, L3=250, L4=450, L5=700, then +300 per level (edit `LEVEL_THRESHOLDS` to change).
- Achievements update automatically on lesson completion, quiz submission and XP/level changes via `achievementService.checkUserAchievements(userId)`; XP rewards are granted exactly once per achievement.

### Admins (`/admin/*`, ADMIN role required)
- **Dashboard** — platform statistics and management shortcuts.
- **Users** — role changes, activate/deactivate, delete (self-protection enforced server-side).
- **Topics / Lessons / Quizzes** — full CRUD with publish/unpublish and validation.
- **Achievements** — CRUD, activate/deactivate, per-achievement statistics (unlocked / in progress / not started, users achieved with progress bars and a learner list).
- **Analytics** — totals for users, content, XP, completions, attempts and unlocks, top learners, recent quiz attempts.

## API Summary

All routes are under `/api` and return JSON errors of the shape `{ "message": "..." }`.
Authenticated requests send `Authorization: Bearer <token>` (handled automatically by `services/api.ts`).

```
GET  /api/health
POST /api/auth/register | /api/auth/login          GET /api/auth/me
GET/PUT /api/users/me | PUT /api/users/me/password
PUT/DELETE /api/users/me/avatar                    (multipart form field: avatar)
GET  /api/users            (admin)                 PUT /api/users/:id/role | /:id/status
DELETE /api/users/:id      (admin)
GET  /api/topics | /api/topics/:id
POST /api/topics | PUT/DELETE /api/topics/:id | PUT /api/topics/:id/status   (admin)
GET  /api/lessons/topic/:topicId | /api/lessons/:id
POST /api/lessons/:id/complete
POST /api/lessons | PUT/DELETE /api/lessons/:id | PUT /api/lessons/:id/status (admin)
GET  /api/quizzes | /api/quizzes/:id
POST /api/quizzes/:id/submit
POST /api/quizzes | PUT/DELETE /api/quizzes/:id | PUT /api/quizzes/:id/status (admin)
GET  /api/leaderboard
GET  /api/achievements | /api/achievements/my | /api/achievements/:id
POST /api/achievements | PUT/DELETE /api/achievements/:id
PUT  /api/achievements/:id/status | GET /api/achievements/:id/stats      (admin)
GET  /api/analytics/overview | /api/admin/stats                          (admin)
```

## Security

- bcrypt password hashing (never returned — `select: false` on the password field)
- JWT authentication with `authenticate` / `protect` / `requireRole('ADMIN')` middleware
- Role-protected admin routes both in the API and the React router
- Input validation on every mutating endpoint; unique compound indexes prevent duplicate lesson XP and duplicate achievement rewards
- CORS restricted to `CLIENT_URL`; secrets only via environment variables

## Production Builds

```bash
cd backend  && npm run build && npm start     # serves from dist/, port from .env
cd frontend && npm run build                  # static output in dist/
```
