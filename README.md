# 📱 **Chatty: A Realtime Chat App**

Chatty is a full-stack realtime chat application built with **React**, **TailwindCSS**, **DaisyUI**, **Zustand**, **Node.js**, **Express 5**, **MongoDB (Mongoose)**, **Cloudinary**, and **Socket.io**.

---

## 🚀 **Features**

### 🔐 **Authentication & Security**
* User registration, login, logout, and session persistence (`/api/auth/*`)
* Password hashing with `bcryptjs`
* JWT authentication via `httpOnly` cookies (with `Authorization: Bearer` header fallback)
* Authenticated Socket.io handshakes (`io.use` JWT verification)
* Configurable `COOKIE_SAME_SITE` and `CLIENT_URL` CORS origins

### 💬 **Realtime Messaging**
* Instant 1-to-1 messaging with **Socket.io**
* Multi-tab / multi-device support via Socket.io user rooms
* Live online/offline presence tracking
* Realtime **typing indicators** (`typing` / `stopTyping`)
* **Seen receipts** (`Sent` / `Seen`) and persistent **unread message counts**

### 🖼️ **Media Support**
* Image attachments in chat & profile avatar uploads via **Cloudinary**
* Client & server validation for image MIME types (`JPEG`, `PNG`, `WebP`, `GIF`) and max `5MB` size
* Upload loading states and automatic preview rollback on failure

### 🎨 **Frontend UI/UX & Themes**
* Responsive mobile-first layout (full-width contacts list & full-width chat view with back navigation on mobile)
* Contact search filter + "Show online only" toggle
* 32 **DaisyUI** themes with live preview and `localStorage` persistence
* Skeleton loaders, empty states, error retry controls, and toast notifications

---

## 🛠️ **Tech Stack**

- **Frontend:** React 19, TypeScript, Vite, TailwindCSS, DaisyUI, Zustand, Axios, React Router, Socket.io Client, Lucide React, React Hot Toast
- **Backend:** Node.js, TypeScript, Express 5, MongoDB (Mongoose 9), Socket.io, Cloudinary, JWT, Bcryptjs, Cookie Parser, CORS, Dotenv

---

## 🚀 **Getting Started**

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB (Local instance or MongoDB Atlas URI)
- Cloudinary Account (required for image & avatar uploads)

### 1. Clone the Repository

```bash
git clone https://github.com/CodecAnuj/Chat-app.git
cd Chat-app
```

### 2. Environment Configuration

Copy the backend environment template and fill in your credentials:

```bash
cp backend/.env.example backend/.env
```

Key variables in `backend/.env`:

```env
PORT=5001
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_jwt_key
CLIENT_URL=http://localhost:5173
COOKIE_SAME_SITE=strict
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

*(Optional)* If you run the frontend against a non-default backend URL, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` and `VITE_SOCKET_URL`.

### 3. Install Dependencies & Run Locally

**Backend (`http://localhost:5001`):**
```bash
cd backend
npm install
npm run dev
```

**Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm install
npm run dev
```

*(Optional)* Seed sample users (all seeded accounts use password `123456`):
```bash
cd backend
npm run seed
```

---

## 📦 **Scripts**

### Root
- `npm run build` — Installs dependencies and builds both `backend/dist` and `frontend/dist`
- `npm start` — Starts the compiled backend server (`node backend/dist/index.js`)

### Backend (`backend/`)
- `npm run dev` — Starts TypeScript server with `tsx watch`
- `npm run build` — Compiles TypeScript (`src/` -> `dist/`)
- `npm start` — Runs compiled server (`node dist/index.js`)
- `npm run typecheck` — Runs `tsc --noEmit`
- `npm run seed` — Runs `src/seeds/user.seed.ts` via `tsx`

### Frontend (`frontend/`)
- `npm run dev` — Starts Vite dev server
- `npm run build` — Runs `tsc --noEmit` and builds production bundle to `frontend/dist`
- `npm run lint` — Runs ESLint
- `npm run typecheck` — Runs `tsc --noEmit`
- `npm run preview` — Previews production build

---

## 🐳 **Docker (Local Container Testing)**

Ensure `backend/.env` exists (copied from `backend/.env.example`) with `CLIENT_URL=http://localhost:5173`, then build and start both containers from the repository root:

```bash
docker compose up --build
```

- **Frontend (Nginx):** `http://localhost:5173`
- **Backend API & Socket.io:** `http://localhost:5001` (`/api/health` for health checks)
- Stop containers: `docker compose down`

---

## 🌐 **Deployment Notes**

### Option A: Single-Service Deployment (e.g. Render / Railway)
Backend automatically serves `frontend/dist` when `NODE_ENV=production`.
1. **Build Command:** `npm run build`
2. **Start Command:** `npm start`
3. **Health Check Path:** `/api/health`
4. **Env Vars:** Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your deployed app URL), `COOKIE_SAME_SITE=strict`, and Cloudinary keys.

### Option B: Split Hosting (e.g. Vercel Frontend + Render Backend)
1. In **Backend**, set `CLIENT_URL` to your frontend URL (supports comma-separated origins) and `COOKIE_SAME_SITE=none` (required for cross-origin HTTPS cookies).
2. In **Frontend**, set `VITE_API_URL=https://your-backend-url/api` and `VITE_SOCKET_URL=https://your-backend-url`.

---

## 📂 **Project Structure**

```text
Chat-app/
├── backend/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── tsconfig.json
│   ├── src/
│   │   ├── controllers/   # Auth and Message controllers
│   │   ├── lib/           # DB, Socket.io, Cloudinary, cookie/CORS utils
│   │   ├── middleware/    # JWT protectRoute middleware
│   │   ├── models/        # Mongoose User and Message schemas
│   │   ├── routes/        # /api/auth and /api/messages routes
│   │   ├── seeds/         # Idempotent user seed script
│   │   ├── types/         # Shared backend TypeScript declarations
│   │   └── index.ts       # Express + HTTP server entry point
│   └── package.json
│
├── frontend/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── tsconfig.json
│   ├── src/
│   │   ├── components/    # Chat, Sidebar, Navbar, Input, Skeletons
│   │   ├── constants/     # DaisyUI theme list
│   │   ├── lib/           # Axios setup, image & error helpers
│   │   ├── pages/         # Home, Login, SignUp, Profile, Settings
│   │   ├── store/         # Zustand stores (Auth, Chat, Theme)
│   │   ├── types/         # Shared frontend TypeScript types
│   │   └── App.tsx        # Router & app shell
│   └── package.json
├── .dockerignore
├── docker-compose.yml
├── package.json
└── README.md
```

---

## 👨‍💻 Author

**Anuj Tiwari** — GitHub: [@CodecAnuj](https://github.com/CodecAnuj)
