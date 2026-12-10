# 🏔️ PeakCoder

**A Real-Time Competitive Programming & Online Judge Platform**

[![Live Demo](https://img.shields.io/badge/Live-Vercel-black?logo=vercel)](https://peakcoder-client-vert.vercel.app)
[![Backend](https://img.shields.io/badge/API-Render-46E3B7?logo=render)](https://peakcoder-server.onrender.com/health)
![Last Commit](https://img.shields.io/github/last-commit/Adarshkumaro04/PeakCoder)
![Languages](https://img.shields.io/github/languages/count/Adarshkumaro04/PeakCoder)
![TypeScript](https://img.shields.io/badge/TypeScript-Full%20Stack-3178C6?logo=typescript)

---

## 📚 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Architecture & Submission Flow](#-architecture--submission-flow)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Database Setup & Seeding](#database-setup--seeding)
  - [Running Locally](#running-locally)
- [Deployment Architecture](#-deployment-architecture)
- [Contributions](#-contributions)
- [License](#-license)
- [Acknowledgements](#-acknowledgements)

---

## 🔍 Overview

**PeakCoder** is a full-stack online judge built for Codeforces-style competitive programming (`stdin`/`stdout`). It decouples code execution from the API layer using **RabbitMQ** queues, offloads hidden test cases to **AWS S3** with local `/tmp` caching, and pushes live verdicts directly to the browser over **Socket.IO**.

- **Live Frontend:** [peakcoder-client-vert.vercel.app](https://peakcoder-client-vert.vercel.app)
- **Live Backend Health:** [peakcoder-server.onrender.com/health](https://peakcoder-server.onrender.com/health)

<!-- Optional: Add a screenshot of your Monaco IDE with an ACCEPTED verdict here -->
<!-- ![PeakCoder Workspace](./docs/workspace-preview.png) -->

---

## 💡 Key Features

- 🧩 **Interactive Split-Pane IDE:** Built with **Monaco Editor** (`@monaco-editor/react`), supporting **C++ 17**, **Python 3**, **Java**, and **JavaScript (Node.js)** with starter templates and custom `stdin` testing.
- ⚡ **Decoupled Async Judging:** Separate **RabbitMQ** queues for **Run** (sample/custom input) and **Submit** (full hidden test suite with fail-fast grading) so heavy submissions never block quick runs.
- 📡 **Real-Time Verdicts:** Live `run-result` and `submission-result` updates pushed over **Socket.IO** (`AC`, `WA`, `TLE`, `MLE`, `CE`, `RE`) with runtime and memory metrics.
- ☁️ **S3 Test Case Storage & Caching:** Hidden input/output test cases are stored in **AWS S3** and cached locally in `/tmp` on the worker to minimize S3 latency.
- 🔐 **First-Party Cookie Auth & Silent Refresh:** Short-lived JWT access tokens (`Authorization` header) paired with HTTP-only refresh cookies proxied through Vercel `/backend` rewrites, plus JWT email verification via an HTTPS webhook.
- 🏆 **Leaderboard & Progress Tracking:** Atomic Prisma transactions update `SolvedProblem` and `UserStats` (Easy/Medium/Hard breakdown, acceptance rate, and global rankings).

---

## 🧰 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, Monaco Editor |
| **State & Networking** | Redux Toolkit, `redux-persist` (SSR-safe), Axios (silent 401 refresh queue), Socket.IO Client |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM, JWT, `bcryptjs` |
| **Database & Storage** | Neon (Serverless PostgreSQL), AWS S3 (with `/tmp` disk cache) |
| **Messaging & Execution** | RabbitMQ (`amqplib`), OnlineCompiler API, Socket.IO |
| **Deployment & Ops** | Vercel (Frontend + `/backend` proxy), Render (Backend), Google Apps Script (Email Webhook), UptimeRobot |

---

## 🧱 Architecture & Submission Flow

1. **Code Submission:** The user writes code in the Monaco Editor and clicks **Run** or **Submit** (`POST /submissions/run` or `POST /submissions`).
2. **Persistence & Queuing:** Express validates the request, creates a `PENDING` submission in **Neon PostgreSQL** (for Submit), and publishes the job to **RabbitMQ** (`202 Accepted`).
3. **Worker Execution:** The RabbitMQ consumer pulls the job, fetches hidden test cases from **AWS S3** (or `/tmp` cache), and runs them against **OnlineCompiler** with Codeforces-style whitespace normalization.
4. **Atomic Updates & Live Push:** On completion, the worker updates `Submission`, `SolvedProblem`, and `UserStats` inside a Prisma transaction and emits the verdict directly to the user's browser via **Socket.IO**.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+
- **Neon PostgreSQL** database (`DATABASE_URL` & `DIRECT_URL`)
- **RabbitMQ** instance (local or CloudAMQP)
- **AWS S3** bucket & IAM credentials
- **OnlineCompiler** API key

### Installation

```bash
git clone https://github.com/Adarshkumaro04/PeakCoder.git
cd PeakCoder

# Install backend dependencies
cd server && npm install

# Install frontend dependencies
cd ../client && npm install

# Return to the project root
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

To seed the problemset, register an account, promote it to `ADMIN` in Neon:

```sql
UPDATE "User"
SET role = 'ADMIN', "isVerified" = true
WHERE email = 'you@example.com';
```

Then run the seeder script:

```bash
# Bash / macOS / Linux
BACKEND_URL=http://localhost:5000 LOGIN=you@example.com PASSWORD=yourpassword node scripts/seed-problems.mjs
```

```powershell
# PowerShell (Windows)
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

## 🌐 Deployment Architecture

PeakCoder splits HTTP and WebSocket transports in production to avoid third-party cookie blocking between `.vercel.app` and `.onrender.com`:

- **HTTP API (`/backend/*`):** Next.js `rewrites()` on Vercel proxy all REST requests to `BACKEND_ORIGIN` on Render, keeping the `HttpOnly` `refreshToken` cookie first-party (`SameSite=Lax`).
- **WebSockets (`NEXT_PUBLIC_SOCKET_URL`):** Socket.IO connects directly to Render so real-time `run-result` and `submission-result` events bypass Next.js rewrites.
- **Cold-Start Resilience:** UptimeRobot pings `GET /health` every 10 minutes, and the Axios `401` refresh interceptor uses a 60-second timeout without wiping Redux state on transient wake-up errors.

---

## 🤝 Contributions

Contributions, issues, and feature requests are welcome. Feel free to fork the repo and open a pull request.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

## 🙏 Acknowledgements

- Built by [Adarsh Kumar](https://github.com/Adarshkumaro04)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) for the in-browser IDE
- [Neon](https://neon.tech/), [RabbitMQ](https://www.rabbitmq.com/), and [OnlineCompiler](https://onlinecompiler.io/) for powering the backend infrastructure