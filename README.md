# Axion – School Management System API

API and mini frontend for managing schools, classrooms, students, and users. Built with Node.js, Express, MongoDB, and Redis.

---

## Prerequisites

- **Node.js** (v18+)
- **MongoDB** (running locally or reachable URI)
- **Redis** (running locally or reachable URI)

---

## Setup Instructions

### 1. Install dependencies

```bash
npm install
```

### 2. Environment configuration

Copy the example env file and edit as needed:

```bash
cp .env.example .env
```

Edit `.env` and set at least:

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB connection string (default: `mongodb://localhost:27017/axion`) |
| `CACHE_REDIS` / `CORTEX_REDIS` | Redis URL (default: `redis://localhost:6379`) |
| `LONG_TOKEN_SECRET` | Secret for long-lived tokens (min 32 chars) |
| `SHORT_TOKEN_SECRET` | Secret for short-lived tokens (min 32 chars) |
| `NACL_SECRET` | Base64-encoded 32-byte key for encryption |

**Generate secrets** (do not use the example values in production):

```bash
# For LONG_TOKEN_SECRET and SHORT_TOKEN_SECRET (hex):
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# For NACL_SECRET (base64):
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**Optional:** To use the API tester frontend, add the frontend origin to CORS:

```env
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001,http://localhost:5222
```

### 3. Start MongoDB and Redis

Ensure MongoDB and Redis are running before starting the API.

- **MongoDB:** e.g. `mongod` or your usual MongoDB start command.
- **Redis:** e.g. `redis-server` or your usual Redis start command.

### 4. Seed the superadmin user (first run)

Creates an initial superadmin account so you can log in and manage schools:

```bash
npm run seed:superadmin
```

Default credentials (override via `.env` or flags):

- Username: `admin`
- Email: `admin@school.com`
- Password: `admin123`

Custom credentials:

```bash
SUPERADMIN_USERNAME=admin SUPERADMIN_EMAIL=admin@school.com SUPERADMIN_PASSWORD=yourpassword npm run seed:superadmin
```

Or with flags:

```bash
node scripts/seedSuperadmin.js --username admin --email admin@school.com --password yourpassword
```

### 5. Run the API

```bash
npm run dev
```

API base URL: **http://localhost:5111**

- API routes: `http://localhost:5111/api/<module>/<action>`
- Swagger docs: `http://localhost:5111/docs`

### 6. Run the API tester frontend (optional)

In a separate terminal:

```bash
npm run frontend
```

Then open **http://localhost:5222** in your browser. Use it to log in and test schools, classrooms, students, and users.

---

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start API (development, port 5111) |
| `npm start` | Start API (production-style) |
| `npm run frontend` | Serve API tester UI on port 5222 |
| `npm run seed:superadmin` | Create initial superadmin user |
| `npm test` | Run tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage |

---

## Ports

| Port | Service |
|------|---------|
| 5111 | API (USER_PORT) |
| 5222 | API tester frontend (ADMIN_PORT) |

---

## Project structure (overview)

- `app.js` / `index.js` – Entry points
- `config/` – Configuration and env
- `managers/` – Business logic (school, classroom, student, user, auth, token)
- `mws/` – Middleware (auth, security, rate limit, etc.)
- `frontend/` – Mini API tester UI
- `scripts/` – Seed and utility scripts
- `tests/` – Unit and integration tests

For full API details, see the in-repo docs and **http://localhost:5111/docs** when the API is running.
