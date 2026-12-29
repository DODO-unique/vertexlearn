# Product Requirements Document

## Learning Management System

**Vertexon Learning Technologies Pvt. Ltd.**  
**Document version:** v1.1  
**Status:** Approved for Development  
**Project duration:** 4 weeks, one full-stack developer  
**Audience:** Final-year students, interns, hackathon teams, and portfolio builders

---

## 1. Executive Summary

Vertexon Learning Technologies is building a Learning Management System (LMS) for course authoring, enrollment, video learning, assignments, assessments, certification, discussion, and role-based workspaces for students, instructors, and administrators.

The product is a multi-tenant-ready SaaS foundation that can be demonstrated end to end in four weeks by one full-stack engineer. Engineering emphasis is on a dependable LMS core: RBAC, transactional data, operational background jobs, caching, and deployable services.

The learner interface includes a visible **Premium Study Tools** entry point. It is a frontend-only locked experience: it communicates availability through a paywall treatment but has no implemented capability, backend workflow, API, data model, provider integration, or activation path in this release.

This document is the source of truth for scope, data model, APIs, architecture, roles, delivery plan, stack, deployment, and tooling.

## 2. Problem Statement and Business Goals

### 2.1 Problem Statement

Traditional LMS platforms are often passive repositories. Learners consume video and text, then have limited structure for retaining notes, monitoring completion, and identifying areas to revisit. Instructors need a practical way to publish content, assess learners, and understand course engagement.

### 2.2 Business Goals

- Increase course completion through progress indicators, study habits, streaks, badges, and timely reminders.
- Give instructors visibility into lecture drop-off, quiz performance, and time-on-task.
- Give administrators governance for course approval, accounts, roles, moderation, and platform reporting.
- Present Premium Study Tools as a polished locked frontend offering without including those capabilities in the delivered service.

### 2.3 Success Metrics

| Metric | Target |
| --- | --- |
| Course completion rate | +25% vs. baseline |
| Student daily active usage, 7-day streak retention | >= 40% |
| Instructor course-publication completion | >= 80% of started drafts |
| API p95 latency | Under 300ms |

## 3. Product Scope

### 3.1 In Scope

- JWT authentication and role-based access control.
- Student dashboard, course catalog, enrollment, and progress tracking.
- Pre-recorded video playback with resume position and speed control.
- Timestamped notes for revisiting lesson content, assignment submission, and a manual quiz/assessment engine.
- Certificates, streaks, badges, and deterministic course/topic suggestions.
- Instructor course authoring, material upload, announcements, and analytics.
- Admin panel for user management, course approval, role management, analytics, and moderation.
- Per-course threaded discussions; in-app and email notifications; dark mode and i18n scaffolding.
- Premium Study Tools frontend presentation: navigation item, locked state, and paywall modal only.

### 3.2 Explicitly Out of Scope

- Implemented automated study assistance, content generation, chat, adaptive behavior, or content-derived analysis.
- Any service, API, database storage, background job, external provider, vector store, or key related to Premium Study Tools.
- Live conferencing, peer study rooms, payment processing, native apps, full UI translation, and offline sync.
- Plagiarism detection or automated evaluation.

## 4. User Personas

**Ananya, final-year B.Tech student** — Enrolled in several courses and needs to track lessons, prepare notes, submit work, and identify areas for revision.

**Rohit, working professional instructor** — Needs to upload content, build assessments, communicate with learners, and review engagement.

**Meera, platform admin** — Onboards instructors, approves courses, handles reported content, and monitors platform health.

## 5. Functional Requirements

### 5.1 Student Module

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-S1 | Register/login via email and password; JWT session issuance. | P0 |
| FR-S2 | Dashboard shows enrolled courses, progress, and streak counter. | P0 |
| FR-S3 | Catalog supports category, difficulty, rating filters, and search. | P0 |
| FR-S4 | Video player supports resume position and playback speed. | P0 |
| FR-S5 | Create timestamped notes on lectures to record and revisit lesson content. | P1 |
| FR-S6 | Upload assignment files before a deadline. | P0 |
| FR-S7 | Quiz engine supports MCQ, multi-select, and short answer; objective auto-grading. | P0 |
| FR-S8 | Generate a downloadable certificate on module completion. | P1 |
| FR-S9 | Award badges for milestones and streaks. | P2 |
| FR-S10 | Show rule-based next-course/topic suggestions using completed courses and quiz results. | P1 |
| FR-S11 | Display a Premium Study Tools entry point, locked card, and upgrade modal in the frontend. | P1 |

### 5.2 Premium Study Tools: Frontend-only Lock State

- The course player and dashboard may display a branded locked card or entry point.
- Selecting it opens a static paywall/upgrade modal with no checkout, signup, entitlement, API call, or feature response.
- Controls in the modal are presentational; a primary action may dismiss the modal or point to an existing general contact page.
- Do not create routes, client service methods, mock responses, feature flags, local persistence, analytics events, or backend contracts for this area.

### 5.3 Instructor Module

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-I1 | Create courses with title, description, category, thumbnail, and pricing tier. | P0 |
| FR-I2 | Upload video, PDF, and slide material by module and lecture. | P0 |
| FR-I3 | Create assignments with rubric and deadline. | P0 |
| FR-I4 | Create and edit quiz questions manually. | P0 |
| FR-I5 | View lecture drop-off, average quiz score, and time-on-task. | P1 |
| FR-I6 | Post course announcements. | P2 |

### 5.4 Admin Module

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-AD1 | Approve or reject submitted courses before listing. | P0 |
| FR-AD2 | View, suspend, or delete user accounts. | P0 |
| FR-AD3 | View DAU, enrollments, completion rate, and revenue reporting. | P1 |
| FR-AD4 | Assign and revoke student, instructor, and admin roles. | P0 |
| FR-AD5 | Moderate reported forum posts/comments. | P2 |

## 6. Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| Performance | API endpoints respond within 300ms p95 under 100 concurrent users. |
| Scalability | Stateless backend service with horizontal scaling behind a load balancer. |
| Security | bcrypt/argon2 password hashing; short-lived access and refresh tokens; RBAC; input validation. |
| Availability | 99.5% target uptime for core LMS services. |
| Data privacy | Student PII encrypted at rest; retain access logs for audit. |
| Accessibility | WCAG 2.1 AA: keyboard navigation, ARIA labels, and color contrast. |
| Observability | Structured logging, request tracing, and health checks. |
| Caching | Redis for catalog metadata and leaderboard reads. |
| Rate limiting | Per-user and per-IP limits on authentication and standard API endpoints. |
| Premium UI | Locked Premium Study Tools states render without a network dependency. |

## 7. Database Schema Design

PostgreSQL is the system of record. Redis is used only for caching and operational job queues.

### 7.1 Entities

`users`, `roles`, `user_roles`, `courses`, `modules`, `lectures`, `enrollments`, `lecture_progress`, `notes`, `bookmarks`, `assignments`, `assignment_submissions`, `quizzes`, `quiz_questions`, `quiz_options`, `quiz_attempts`, `quiz_answers`, `certificates`, `badges`, `user_badges`, `streaks`, `recommendations`, `discussion_threads`, `discussion_posts`, `announcements`, `notifications`, `course_approvals`, `payments`, and `audit_logs`.

The existing `bookmarks` table is retained in the database schema but is not used by the student workspace and has no API endpoint. Timestamped notes are the supported way to mark and revisit lesson content.

### 7.2 Core DDL

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(180) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_id UUID REFERENCES users(id),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  category VARCHAR(80),
  difficulty VARCHAR(20),
  thumbnail_url TEXT,
  price NUMERIC(10,2) DEFAULT 0,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE lectures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID REFERENCES modules(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  video_url TEXT,
  transcript TEXT,
  duration_seconds INT,
  order_index INT NOT NULL,
  resource_urls TEXT[]
);

CREATE TABLE enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  course_id UUID REFERENCES courses(id),
  enrolled_at TIMESTAMPTZ DEFAULT now(),
  progress_percent NUMERIC(5,2) DEFAULT 0,
  UNIQUE (user_id, course_id)
);

CREATE TABLE recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  recommended_course_id UUID REFERENCES courses(id),
  reason TEXT,
  score NUMERIC(5,2),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 7.3 Indexes and Data Boundary

- Unique indexes on `users.email` and the enrollment user/course pair.
- Index `lecture_progress.enrollment_id` for course-player reads.
- Partial index on pending courses for the approval queue.
- Add a GIN index on discussion content only if full-text search is introduced.
- No data model exists for Premium Study Tools. Do not add tables or columns for conversations, generated content, provider responses, embeddings, entitlements, or usage events.

## 8. API Documentation

Base URL: `/api/v1`. Except for authentication and public catalog reads, endpoints require `Authorization: Bearer <JWT>`.

### 8.1 Auth

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Register a new student. |
| POST | `/auth/login` | Return access and refresh tokens. |
| POST | `/auth/refresh` | Issue a new access token. |
| POST | `/auth/logout` | Invalidate refresh token. |
| GET | `/auth/me` | Return current profile. |

### 8.2 Courses and Learning

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/courses` | List, filter, and search catalog. |
| GET | `/courses/:id` | Course detail with modules and lectures. |
| POST | `/courses` | Create a course. |
| PUT | `/courses/:id` | Update course metadata. |
| POST | `/courses/:id/modules` | Add module. |
| POST | `/modules/:id/lectures` | Add lecture upload. |
| POST | `/courses/:id/enroll` | Enroll current student. |
| GET | `/enrollments/me` | List enrolled courses and progress. |
| GET | `/courses/:id/announcements` | List course announcements for its instructor. |
| POST | `/courses/:id/announcements` | Publish an announcement to enrolled students. |
| POST | `/lectures/:id/progress` | Update watched seconds or mark complete. |
| POST | `/lectures/:id/notes` | Add a timestamped note to revisit lesson content. |

### 8.3 Assignments, Quizzes, and Engagement

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/courses/:id/assignments` | List assignments for an instructor-owned course. |
| GET | `/courses/:id/submissions` | List submitted work and candidate names for an instructor-owned course. |
| POST | `/assignments` | Create assignment with an optional rubric and deadline. |
| POST | `/assignments/:id/submit` | Submit file. |
| PUT | `/submissions/:id/grade` | Save the final rubric score to `assignment_submissions.grade` and notify the learner; instructors may grade submissions for their own courses. |
| GET | `/notifications/me` | List the signed-in user's notifications. |
| PUT | `/notifications/:id/read` | Mark one of the signed-in user's notifications as read. |
| POST | `/quizzes` | Create manual quiz. |
| POST | `/quizzes/:id/attempt` | Start attempt. |
| POST | `/attempts/:id/submit` | Submit answers and receive objective score. |
| GET | `/recommendations/me` | Rule-based course/topic suggestions. |
| GET | `/users/me/badges` | Earned badges. |
| GET | `/users/me/streak` | Current and longest streak. |

An assignment rubric uses `rubrics: [{ title, maxPoints }]` and `total`; `total` must equal the sum of the rubric items' `maxPoints`.

Publishing an announcement also creates one unread notification per enrolled student and increments `notif:{userId}:unread-int` in Redis.
Feature code should use the shared `createNotification` (single recipient) or `createNotifications` (batch) repository helper to persist unread notifications and update recipients' Redis unread counters. When called inside a database transaction, update the Redis counters after the transaction commits.

### 8.4 Administration

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/courses/:id/approve` | Approve or reject course. |
| GET | `/admin/users` | List/search users. |
| PUT | `/admin/users/:id/role` | Assign/revoke role. |
| PUT | `/admin/users/:id/suspend` | Suspend account. |
| GET | `/admin/courses/pending` | Approval queue. |
| GET | `/admin/analytics/overview` | Platform metrics. |
| GET | `/admin/moderation/flagged-posts` | Reported forum content. |

### 8.5 Explicit API Exclusions

There are no endpoints, payloads, webhooks, proxy routes, or client-service wrappers for Premium Study Tools. The frontend paywall is self-contained and request-free.

### 8.6 Error Format and Rate Limits

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "email must be a valid email address",
    "field": "email"
  }
}
```

| Endpoint group | Limit |
| --- | --- |
| `/auth/*` | 10 requests/minute/IP |
| Other authenticated endpoints | 100 requests/minute/user |

## 9. System Architecture

```text
React SPA (Student / Instructor / Admin)
                |
         HTTPS REST/JSON
                |
       API Gateway / NGINX
                |
      Core LMS Service (Node.js)
       /           |             \
PostgreSQL     Redis          Object Storage + CDN
                              video, PDFs, certificates
```

The Premium Study Tools lock is a React presentation component only. It is not a service, does not depend on a route, and is absent from infrastructure and data-flow diagrams.

Background jobs are limited to streak evaluation, certificate PDF generation, notification dispatch, cleanup, and reporting rollups.

## 10. Folder Structure

### Workspace boundaries

The student workspace must have its own routes, layout, navigation, and student-facing pages; it must not be nested within or depend on the instructor workspace. Its initial course sidebar mirrors the instructor's section labels, but uses student-owned routes and pages. Role-neutral UI may be shared between workspaces. Keep role-specific screens and behavior scoped to their respective workspaces, and place reusable elements in common components rather than importing instructor-only workspace components into student pages.

```text
lms-platform/
|-- frontend/
|   |-- src/
|   |   |-- components/{common,student,instructor,admin}/
|   |   |-- components/premium-lock/  # presentational lock/modal only
|   |   |-- pages/{auth,dashboard,catalog,course-player,quizzes,admin-panel}/
|   |   `-- store/ hooks/ services/ layouts/ routes/ styles/ App.tsx
|-- backend/
|   `-- src/
|       |-- routes/{index,auth,courses,learning,discussions,notifications,admin}.routes.ts
|       |-- config/
|       |-- controllers/{auth,courses,learning,discussions,notifications,admin}.controller.ts
|       |-- middleware/
|       |-- repository/
|       |-- schema/
|       |-- types/
|       |-- utils/
|       |-- app.ts
|       `-- server.ts
|-- infra/{docker-compose.yml,nginx,k8s,terraform}/
|-- docs/{prd.md,api-spec.yaml,architecture.md}
`-- README.md
```

API database access is encapsulated in `backend/src/repository/` and uses the
generated Prisma Client from `backend/prisma/schema.prisma`. Controllers call
repository functions instead of issuing database queries.

The premium-lock component may contain static display copy and local modal state only. It must not contain an API client, mock feature handler, provider configuration, or server-facing type.

## 11. Roles and Permissions

| Capability | Student | Instructor | Admin |
| --- | --- | --- | --- |
| Register/login and browse catalog | Yes | Yes | Yes |
| Enroll, watch lessons, notes, assignments, quizzes | Yes | No | No |
| See Premium Study Tools lock | Yes | Yes | Yes |
| Create/edit own course and upload material | No | Yes | Yes |
| Create manual quizzes and grade assignments | No | Yes, own course | Yes |
| View analytics | Own activity | Own course | Platform-wide |
| Approve courses, manage roles/accounts | No | No | Yes |
| Moderate forum | No | Own course | Platform-wide |

Enforce roles in API middleware and ownership in service-layer mutations. The lock state needs no authorization check because it neither unlocks nor transmits content.

## 12. Development Roadmap

### Week 1: Foundation, Auth, and Core Data

- Repository setup, Docker Compose, PostgreSQL/Redis, CI skeleton.
- Database migrations for users, roles, courses, modules, and lectures.
- Auth, refresh tokens, RBAC, course CRUD, catalog, frontend routing, dashboard, and catalog UI.

**Milestone:** Users can register, browse/enroll in courses, and instructors can create courses.

### Week 2: Learning Core

- Video upload and playback; progress and timestamped notes.
- Assignments, submission, manual grading.
- Manual quiz builder, attempts, and objective grading.
- Certificates, badges, streak job, instructor analytics.

**Milestone:** A student can complete a course loop and receive a certificate.

### Week 3: Engagement, Discussion, and Frontend Polish

- Rule-based suggestions from completions and objective quiz scores.
- Discussion forum, announcements, and notifications.
- Premium Study Tools locked card and static upgrade modal.
- Accessibility and dark-mode pass.

**Milestone:** Engagement features work end to end; the premium surface is visibly locked and self-contained.

### Week 4: Administration and Deployment

- Admin users, roles, approval queue, analytics, and moderation.
- Rate limits, caching, security review, containerization, CI/CD, staging deploy, testing, seeded demo data, and documentation.

**Milestone:** All role workspaces function end to end and the core LMS is deployed.

## 13. Suggested Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| State/data | Redux Toolkit or Zustand; TanStack Query |
| Backend | Node.js, Express or NestJS, TypeScript |
| Database | PostgreSQL 15+ |
| Cache/queue | Redis and BullMQ |
| Storage | AWS S3 or MinIO |
| Auth | JWT and bcrypt/argon2 |
| Video | HLS via CDN |
| Certificates | Puppeteer or pdf-lib |
| Containers | Docker and Docker Compose |
| CI/CD | GitHub Actions |
| Monitoring | Prometheus/Grafana or hosted APM |
| Testing | Jest, Supertest, Playwright |

## 14. Deployment Strategy

- **Local:** Docker Compose runs PostgreSQL, Redis, MinIO, backend, and frontend.
- **Staging:** A single cloud VM or managed container service with production-like configuration at smaller limits.
- **Production:** Managed containers behind a load balancer and CDN.
- **CI/CD:** Pull requests lint, test, type-check, and build. Merges deploy to staging and run smoke tests. Tagged releases promote the verified image.
- **Secrets:** Store only normal platform secrets such as database credentials and the JWT secret. Do not provision Premium Study Tools provider credentials.
- **Rollback:** Tag every deploy with its Git SHA and retain the previous known-good image.

## 15. Future Enhancements

- Live classes and collaborative whiteboards.
- Real-time peer study groups.
- Payment gateway, subscriptions, instructor payouts, coupons, and affiliates.
- Native mobile apps and offline learning.
- Full multilingual UI.
- Advanced cohort and at-risk-learner analytics.
- SSO/SAML for institutions.

## 16. Tools Required

- Node.js LTS, npm/pnpm, Docker Desktop, PostgreSQL client, Redis CLI/RedisInsight, Git, and VS Code.
- Postman or Insomnia, Jest, Supertest, Playwright, k6 or JMeter.
- Cloud account, container registry, domain/DNS, and SSL certificates.
- Figma, draw.io/Excalidraw, and versioned documentation.
- Prometheus/Grafana or hosted APM, centralized logging, and uptime monitoring.
