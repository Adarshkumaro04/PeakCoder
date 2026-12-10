# 🏔️ PeakCoder

**A Real-Time Competitive Programming & Online Judge Platform**

🔗 **Live App:** [peakcoder-client-vert.vercel.app](https://peakcoder-client-vert.vercel.app)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Database Setup & Seeding](#database-setup--seeding)
  - [Running Locally](#running-locally)
- [Deployment Architecture](#deployment-architecture)
- [License](#license)
- [Author](#author)

---

## Overview

**PeakCoder** is a full-stack online judge built for Codeforces-style competitive programming (`stdin`/`stdout`). It decouples code execution from the API server using **RabbitMQ** queues, stores hidden test cases in **AWS S3** with local `/tmp` disk caching, and pushes live verdicts directly to the browser via **Socket.IO**.

---

## Key Features

- **Interactive Split-Pane IDE:** Built with Monaco Editor, supporting **C++ 17**, **Python 3**, **Java**, and **JavaScript (Node.js)** with starter templates and custom `stdin` testing.
- **Decoupled Async Judging:** Separate RabbitMQ queues for **Run** (sample/custom input) and **Submit** (full hidden test suite with fail-fast grading) so heavy submissions never block quick runs.
- **Real-Time Verdicts:** Live `run-result` and `submission-result` updates pushed over Socket.IO (`AC`, `WA`, `TLE`, `MLE`, `CE`, `RE`) with runtime and memory metrics.
- **S3 Test Case Storage & Caching:** Hidden input/output files live in AWS S3 and are cached locally in `/tmp` on the worker to cut S3 latency.
- **First-Party Cookie Auth & Silent Refresh:** Short-lived JWT access tokens (`Authorization` header) paired with `HttpOnly` refresh cookies proxied through Vercel `/backend` rewrites, plus JWT email verification via webhook.
- **Leaderboard & Progress Tracking:** Atomic Prisma transactions update `SolvedProblem` and `UserStats` (Easy/Medium/Hard breakdown, acceptance rate, and global rankings).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, Monaco Editor |
| **State & Networking** | Redux Toolkit, `redux-persist` (SSR-safe), Axios (silent 401 refresh queue), Socket.IO Client |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM, JWT, `bcryptjs` |
| **Database & Storage** | Neon (Serverless PostgreSQL), AWS S3 (with `/tmp` disk cache) |
| **Messaging & Execution** | RabbitMQ (`amqplib`), OnlineCompiler API, Socket.IO |
| **Deployment & Ops** | Vercel, Render, Google Apps Script (Email Webhook), UptimeRobot |

---

## Architecture

1. **Submit / Run:** The user writes code in Monaco Editor and triggers **Run** (`POST /submissions/run`) or **Submit** (`POST /submissions`).
2. **Persistence & Queuing:** Express validates the request, writes a `PENDING` submission to Neon PostgreSQL (for Submit), and publishes a job to RabbitMQ (`202 Accepted`).
3. **Worker Execution:** The RabbitMQ consumer pulls the job, loads hidden test cases from AWS S3 (or `/tmp` cache), and executes them via OnlineCompiler with Codeforces-style whitespace normalization.
4. **Atomic Updates & Live Push:** On completion, the worker updates `Submission`, `SolvedProblem`, and `UserStats` inside a Prisma transaction and emits the verdict straight to the client over Socket.IO.

---

## Getting Started

### Prerequisites

- Node.js v18+
- Neon PostgreSQL database (`DATABASE_URL` & `DIRECT_URL`)
- RabbitMQ instance (local or CloudAMQP)
- AWS S3 bucket & IAM credentials
- OnlineCompiler API key

### Installation

```bash
git clone https://github.com/Adarshkumaro04/PeakCoder.git
cd PeakCoder

# Install backend dependencies
cd server && npm install

# Install frontend dependencies
cd ../client && npm install

# Return to root
cd ..
```

### Environment Variables

Create `server/.env`:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:5000

DATABASE_URL="postgresql://user:pass@ep-xxxx-pooler.region.aws.neon.tech/peakcoder?sslmode=require"
DIRECT_URL="postgresql://user:pass@ep-xxxx.region.aws.neon.tech/peakcoder?sslmode=require"

JWT_ACCESS_SECRET="your-access-secret"
JWT_REFRESH_SECRET="your-refresh-secret"
JWT_VERIFY_SECRET="your-verify-secret"

RABBITMQ_URL="amqp://localhost"
AWS_REGION="ap-south-1"
AWS_ACCESS_KEY_ID="your-aws-key"
AWS_SECRET_ACCESS_KEY="your-aws-secret"
AWS_S3_BUCKET="peakcoder-testcases"
ONLINE_COMPILER_API_KEY="your-onlinecompiler-key"
EMAIL_WEBHOOK_URL="your-email-webhook-url"
```

Create `client/.env.local`:

```env
BACKEND_ORIGIN=http://localhost:5000
NEXT_PUBLIC_BACKEND_URL=/backend
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

### Database Setup & Seeding

```bash
cd server
npx prisma migrate deploy
npx prisma generate
```

To seed the starter problemset, register an account, promote it to `ADMIN` in Neon:

```sql
UPDATE "User"
SET role = 'ADMIN', "isVerified" = true
WHERE email = 'you@example.com';
```

Then run the seeder:

```powershell
# PowerShell
$env:BACKEND_URL="http://localhost:5000"
$env:LOGIN="you@example.com"
$env:PASSWORD="yourpassword"
node scripts/seed-problems.mjs
```

### Running Locally

```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

---

## Deployment Architecture

PeakCoder splits HTTP and WebSocket transports in production to prevent third-party cookie blocking between `.vercel.app` and `.onrender.com`:

- **HTTP API (`/backend/*`):** Next.js `rewrites()` on Vercel proxy all REST requests to `BACKEND_ORIGIN` on Render, keeping the `HttpOnly` `refreshToken` cookie first-party (`SameSite=Lax`).
- **WebSockets (`NEXT_PUBLIC_SOCKET_URL`):** Socket.IO connects directly to Render so real-time `run-result` and `submission-result` events bypass Next.js rewrites.
- **Cold-Start Resilience:** UptimeRobot pings `GET /health` every 10 minutes, and the Axios `401` refresh interceptor uses a 60-second timeout without wiping Redux state on transient wake-up errors.

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Author

**Adarsh Kumar** — [GitHub](https://github.com/Adarshkumaro04)