# Payments and Billing Platform

A compact, production-lean template for issuing invoices, recording payments, and viewing revenue KPIs. Strong focus on backend quality with a clean React dashboard.

## Tech Stack
- Backend: Node.js (Express), SQLite via Prisma, JSON Web Tokens, Zod validation
- Frontend: React + Vite, React Query, Tailwind
- Tooling: Docker (optional), ESLint, Prettier

## Features
- Auth: email/password with access + refresh tokens
- Invoices: CRUD, status transitions (DRAFT -> SENT -> PAID)
- Payments: register a payment against an invoice
- KPIs: MRR, total paid, outstanding
- Basic role model: admin, user

## Quick Start

### Backend
```bash
cd backend
cp .env.example .env        # adjust secrets if needed
npm install
npx prisma migrate dev --name init
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## API Overview
- `POST /auth/register`, `POST /auth/login`
- `POST /invoices`, `GET /invoices`, `PATCH /invoices/:id`
- `POST /payments`

## Notes
This repo favors clarity and testing hooks over complexity. Replace SQLite with Postgres in `schema.prisma` when deploying.
