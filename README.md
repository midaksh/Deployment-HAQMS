# HAQMS - Hospital Appointment & Queue Management System

## What This Project Is
HAQMS is a full-stack hospital operations platform for managing patient registration, appointment booking, walk-ins, live queue calling, consultation status sync, and patient history records.

It supports three roles:
- **Admin**
- **Receptionist**
- **Doctor**

---

## Complete Documentation
- Notion documentation: [Figital Labs Assignment](https://www.notion.so/Figital-Labs-Assignment-36d804b9116f8084b377c5f8f68dc50e?source=copy_link)

---

## Project Live Link
- **Click here ->** [https://midaksh-haqms-live.vercel.app/login](https://midaksh-haqms-live.vercel.app/login)

---

## Tech Stack

### Frontend
- Next.js (App Router)
- React
- Tailwind CSS
- Lucide Icons
- Context API

### Backend
- Node.js
- Express.js
- JWT Authentication
- bcryptjs

### Database & ORM
- PostgreSQL
- Prisma ORM

### Deployment
- Frontend: Vercel
- Backend + Database: Railway

---

## Issues Solved (Phases) and Fix Summary

| Phase | Problem Heading | What Was Wrong | Fix Applied (Simple Summary) |
|---|---|---|---|
| Phase 1 - Security | SQL Injection Risk | Raw query interpolation could be abused. | Switched to parameterized/Prisma-safe query patterns. |
| Phase 1 - Security | Weak JWT Validation | Token verification path had insecure behavior. | Enforced strict secret-based token verification and expiry checks. |
| Phase 1 - Security | Auth/Role Bypass Risk | Privileged actions were not consistently protected. | Added and aligned role-based authorization checks for admin-only actions. |
| Phase 1 - Security | Sensitive Logging | Security-sensitive details could leak into logs/responses. | Standardized responses to generic errors and kept details server-side only. |
| Phase 2 - Backend Performance | N+1 Query Pattern | Listing APIs made repeated per-row DB calls. | Replaced with includes/batched queries to reduce DB trips. |
| Phase 2 - Backend Performance | Sequential Slow Calls | Independent async work ran in sequence. | Used parallel async execution where safe to improve response time. |
| Phase 2 - Backend Performance | Slow Reporting Aggregation | Reports did heavy work in app loops. | Moved aggregation logic to DB-side grouping for faster results. |
| Phase 2 - Concurrency | Queue Token Race Condition | Concurrent check-ins could conflict in token assignment. | Added transaction + advisory lock based flow for safe token generation. |
| Phase 3 - Database | Missing Indexes | Common filters/scans were slower than needed. | Added Prisma indexes on frequently queried fields. |
| Phase 3 - Database | Pagination in Memory | Patient listing logic did too much in app memory. | Shifted filtering/pagination to DB-level query params. |
| Phase 3 - Database Integrity | Patient Delete Failed (FK Restrict) | Admin delete could fail if linked history existed. | Added transactional cascade delete of related queue/appointments before patient delete. |
| Phase 4 - Frontend Stability | Queue Polling Memory Leak | Interval cleanup was missing. | Added proper cleanup on unmount to stop orphan polling. |
| Phase 4 - Frontend Stability | Hook Order Crash | Conditional flows caused hook mismatch errors. | Refactored to stable hook execution order and guarded loading states. |
| Phase 4 - Frontend Stability | Doctors List Runtime Error | Non-array response caused `.map()` crash. | Added token guard and array validation before rendering. |
| Phase 5 - Feature Completion | Missing History Page | Patient history link led to missing page/404. | Implemented `patients/[id]/history-records` page with role guard + data fetch. |
| Phase 5 - Business Logic | Walk-in Not Synced with Appointment | Walk-ins could create queue entries without proper appointment linkage. | Resolved check-in flow to attach/reuse/create appointment consistently. |
| Phase 5 - Business Logic | Queue/Schedule Status Drift | Queue completion didn’t always reflect in appointment status. | Synced queue status updates to linked appointment state. |
| UI Redesign | Readability and Contrast Issues | Prior UI had low contrast and inconsistent visual hierarchy. | Redesigned theme, typography, cards, tabs, buttons, and form readability while keeping layout structure. |

---

## Run in Development

### 1) Install dependencies
```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

### 2) Configure backend environment
Create `backend/.env` using `backend/.env.example` and set:
```env
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/haqms?schema=public
JWT_SECRET=<your_jwt_secret>
PORT=5002
```

### 3) Start PostgreSQL
```bash
docker-compose up -d
```

### 4) Apply migrations and seed data
```bash
npm run db:setup --prefix backend
```

### 5) Start app (frontend + backend)
```bash
npm run dev
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5002`

---

## Deployment (Vercel + Railway)

### 1) Push project to GitHub
```bash
git add .
git commit -m "Deploy-ready HAQMS"
git push
```

### 2) Deploy backend on Railway
- Set backend service root directory to `backend`
- Add environment variables:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `NODE_ENV=production`
  - `PORT=5002`
  - `CORS_ORIGIN=<your_vercel_url>`
- Run migration:
```bash
npx prisma migrate deploy
```
- Seed production DB (if needed):
```bash
npm run prisma:seed
```

### 3) Deploy frontend on Vercel
- Set frontend root directory to `frontend`
- Add environment variable:
```env
NEXT_PUBLIC_API_BASE_URL=https://midaksh-haqms.up.railway.app/api
```

### 4) Final check
- Verify login for all roles
- Verify queue, booking, walk-in, status sync, reports, and history page

---

## Developer Credits
- LinkedIn: [https://www.linkedin.com/in/midakshpandita](https://www.linkedin.com/in/midakshpandita)
- Email: [midakshpandita@gmail.com](mailto:midakshpandita@gmail.com)
