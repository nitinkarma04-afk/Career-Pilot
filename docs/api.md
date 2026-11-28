# CareerPilot AI — REST API Documentation

All API requests accept and return JSON format (`Content-Type: application/json`). Protected routes require a Bearer token in the `Authorization` header: `Authorization: Bearer <JWT_TOKEN>`.

## Base URL
`/api`

---

## Auth Endpoints (`/api/auth`)

### `POST /api/auth/register`
Creates a new student account.
- **Request Body**: `{ "name": "Alex", "email": "alex@example.com", "password": "password123", "targetRole": "Software Development Engineer" }`
- **Response**: `{ "success": true, "token": "...", "user": { ... } }`

### `POST /api/auth/login`
Authenticates a user.
- **Request Body**: `{ "email": "alex@example.com", "password": "password123" }`
- **Response**: `{ "success": true, "token": "...", "user": { ... } }`

### `GET /api/auth/me` *(Protected)*
Retrieves current user details.

---

## Student Profile Endpoints (`/api/profile`)

### `GET /api/profile` *(Protected)*
Fetches student profile data.

### `PUT /api/profile` *(Protected)*
Updates student profile fields and skills array.

---

## Resume Endpoints (`/api/resume`)

### `POST /api/resume/upload` *(Protected, multipart/form-data)*
Uploads PDF resume file and executes AI ATS Analysis.

### `GET /api/resume` *(Protected)*
Fetches stored resume analysis details.

### `POST /api/resume/analyze` *(Protected)*
Re-executes AI ATS analysis.

---

## Skill-Gap Endpoints (`/api/skills`)

### `GET /api/skills` *(Protected)*
Fetches latest skill gap breakdown.

### `POST /api/skills/analyze` *(Protected)*
Runs skill gap comparison against target job requirements.

---

## Roadmap Endpoints (`/api/roadmap`)

### `GET /api/roadmap` *(Protected)*
Fetches personalized learning roadmap.

### `PUT /api/roadmap/task` *(Protected)*
Updates task status (`pending` -> `completed`) and recalculates progress.

### `POST /api/roadmap/generate` *(Protected)*
Regenerates personalized roadmap.

---

## DSA Endpoints (`/api/dsa`)

### `GET /api/dsa/problems` *(Protected)*
Retrieves practice problems.

### `POST /api/dsa/assessment` *(Protected)*
Submits assessment answers, triggers topic evaluation and feedback loop.

---

## AI Mock Interview Endpoints (`/api/interview`)

### `POST /api/interview/start` *(Protected)*
Generates mock interview questions.

### `POST /api/interview/submit` *(Protected)*
Submits answers for AI technical and communication scoring.

---

## AI Career Mentor Endpoints (`/api/mentor`)

### `GET /api/mentor/chat` *(Protected)*
Fetches chat history.

### `POST /api/mentor/chat` *(Protected)*
Sends a question to the AI Mentor with full student context injection.

---

## Courses & Distraction-Free YouTube Learning Endpoints (`/api/courses`)

### `POST /api/courses/import` *(Protected)*
Imports a YouTube playlist by URL or Playlist ID for the authenticated student.
- **Request Body**: `{ "playlistUrl": "https://www.youtube.com/playlist?list=...", "category": "Web Development" }`
- **Response**: `{ "success": true, "message": "...", "course": { ... } }`

### `GET /api/courses` *(Protected)*
Lists all courses saved by the authenticated student with optional filters.
- **Query Parameters**: `category`, `status` ('not_started' | 'in_progress' | 'completed'), `search`, `sortBy` ('recent' | 'progress_desc' | 'progress_asc' | 'lessons_desc' | 'title_asc')
- **Response**: `{ "success": true, "count": 2, "courses": [ ... ] }`

### `GET /api/courses/analytics/summary` *(Protected)*
Retrieves aggregated student-wide learning metrics across all courses.
- **Response**: `{ "success": true, "analytics": { "totalCourses": 2, "totalLessons": 10, "completedLessons": 2, "overallCompletionPercentage": 20, ... } }`

### `GET /api/courses/:courseId` *(Protected)*
Retrieves complete course details and full lesson checklist.
- **Response**: `{ "success": true, "course": { ... } }`

### `PATCH /api/courses/:courseId` *(Protected)*
Updates editable course metadata (e.g. category or title).
- **Request Body**: `{ "category": "System Design" }`

### `DELETE /api/courses/:courseId` *(Protected)*
Removes a course from the student's personal learning hub.

### `POST /api/courses/:courseId/refresh` *(Protected)*
Refetches YouTube playlist metadata while preserving all completed lessons, timestamps, and playback positions.

### `PATCH /api/courses/:courseId/lessons/:videoId/progress` *(Protected)*
Updates lesson completion status and/or playback position for resuming.
- **Request Body**: `{ "isCompleted": true, "playbackPosition": 450 }`
- **Response**: `{ "success": true, "course": { ... }, "updatedLesson": { ... } }`
