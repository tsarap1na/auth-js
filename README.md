# Modern Authentication in Node.js

A small Express API demonstrating a modern authentication boundary for two client types:

- **Browser clients** — server-side sessions stored in memory, transported via an HTTP-only cookie
- **API clients** — short-lived Bearer access tokens (JWT)

## Requirements

- Node.js 22+
- npm

## Setup

```bash
npm install

cp .env.example .env

npm run dev
```

The server listens on `http://localhost:3000` by default.

### Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | yes | Secret for signing JWTs (min 32 chars) |
| `JWT_ISSUER` | yes | Expected `iss` claim when verifying tokens |
| `JWT_AUDIENCE` | yes | Expected `aud` claim when verifying tokens |
| `JWT_ACCESS_TOKEN_TTL` | no | Token lifetime (default: `15m`) |
| `SESSION_SECRET` | yes | Secret for cookie-parser (min 32 chars) |
| `SESSION_COOKIE_NAME` | no | Session cookie name (default: `sid`) |
| `SESSION_TTL_HOURS` | no | Session lifetime in hours (default: `24`) |
| `COOKIE_SECURE` | no | Force `Secure` cookie flag (defaults to `true` in production) |
| `PORT` | no | HTTP port (default: `3000`) |
| `NODE_ENV` | no | `development`, `production`, or `test` |

Invalid or missing required configuration causes the app to **fail on startup** with a clear error message.

### Seeded admin user

On first start, an admin account is created for testing:

- Email: `admin@example.com`
- Password: `AdminPass123!`
- Roles: `user`, `admin`

## Auth architecture

```
┌─────────────┐     POST /auth/login/browser    ┌──────────────────┐
│   Browser   │ ───────────────────────────────►│  Session Store   │
│   client    │◄── HTTP-only cookie (sid) ──────│  (in-memory)     │
└─────────────┘                                 └──────────────────┘
       │
       │ GET /auth/me  (Cookie: sid=...)
       ▼
┌─────────────────────────────────────────────────────────────────┐
│                     authenticate middleware                     │
│  1. Try session cookie → lookup session → load user             │
│  2. Else try Authorization: Bearer → verify JWT (iss/aud/exp)   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────┐     POST /auth/login/api        ┌──────────────────┐
│  API client │ ◄── { accessToken: "..." } ─────│  JWT (stateless) │
└─────────────┘                                 └──────────────────┘
       │
       │ GET /auth/me  (Authorization: Bearer ...)
       ▼
              same authenticate middleware
```

### Design decisions

**Password storage** — Passwords are hashed with bcrypt (12 rounds) before storage. Plain-text passwords never touch the database layer.

**Separation of concerns**

| Layer | Responsibility |
|-------|----------------|
| Routes | HTTP handling, status codes, cookie headers |
| `authenticate` middleware | Resolve identity from cookie or Bearer token |
| `requireAuth` / `requireRole` | Authorization checks (401 vs 403) |
| Services | Business logic (register, login, token creation) |
| Stores | In-memory persistence |
| `config/env.ts` | Single place that reads and validates environment variables |

**Logout and stateless tokens**

`POST /auth/logout` clears the session cookie and deletes the server-side session. Already-issued Bearer tokens are **not** revoked because JWTs are stateless — the server has no record of them. They remain valid until expiration. To revoke tokens immediately you would need a blocklist, refresh-token rotation, or very short TTLs.

## API endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | — | Register a new user |
| POST | `/auth/login/browser` | — | Login with session cookie |
| POST | `/auth/login/api` | — | Login with JWT access token |
| GET | `/auth/me` | cookie or Bearer | Current user |
| POST | `/auth/logout` | optional | Clear session cookie |
| GET | `/admin/users` | admin | List all users |

## Example requests

### Registration

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"Password123!"}'
```

### Browser login (saves session cookie)

```bash
curl -X POST http://localhost:3000/auth/login/browser \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"user@example.com","password":"Password123!"}'
```

### API login (returns Bearer token)

```bash
curl -X POST http://localhost:3000/auth/login/api \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"Password123!"}'
```

Save the `accessToken` from the response for the next request.

### Current user — session cookie

```bash
curl http://localhost:3000/auth/me -b cookies.txt
```

Expected response:

```json
{
  "user": { "id": "...", "email": "user@example.com", "roles": ["user"] },
  "authType": "session-cookie"
}
```

### Current user — Bearer token

```bash
curl http://localhost:3000/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

Expected response:

```json
{
  "user": { "id": "...", "email": "user@example.com", "roles": ["user"] },
  "authType": "bearer-token"
}
```

### Admin-only route

```bash
# As admin (401 if not logged in, 403 if logged in as regular user)
curl http://localhost:3000/admin/users -b admin-cookies.txt

# or with Bearer token from admin API login
curl http://localhost:3000/admin/users \
  -H "Authorization: Bearer ADMIN_ACCESS_TOKEN"
```

### Logout

```bash
curl -X POST http://localhost:3000/auth/logout -b cookies.txt -c cookies.txt
```

## Scripts

```bash
npm run dev
npm start
npm run typecheck
npm run build
```

## Stack

- **Express** — HTTP server
- **Zod** — input validation and env config validation
- **bcryptjs** — password hashing
- **jose** — JWT signing and verification (issuer + audience checks)
- **cookie-parser** — HTTP-only session cookies
