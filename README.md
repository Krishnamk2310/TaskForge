# TaskForge

A full-stack web application for managing team tasks and projects. Built with React + Vite frontend, Node.js + Express backend, and PostgreSQL database.

## 📌 Features

### 🚀 Key Features Implemented
- **Authentication (Signup/Login)**: Secure JWT-based authentication with bcrypt password hashing and httpOnly cookies.
- **Project & Team Management**: Admins can create projects and add/remove members.
- **Task Creation, Assignment & Status Tracking**: Users can create tasks, assign them to members, and update statuses (`Todo`, `In-Progress`, `Done`).
- **Dashboard**: Features a comprehensive dashboard displaying "My Tasks", project overviews, and a dedicated alert system for **overdue tasks**.

- **REST APIs + Database**: Fully built REST API using Node.js/Express, connected to a robust PostgreSQL database.
- **Proper Validations & Relationships**: Uses Zod for strict backend request validation. The database uses properly constrained foreign keys (Users ↔ Projects ↔ Tasks).
- **Role-Based Access Control**: Two distinct roles: `Admin` (can manage projects and teams) and `Member` (can only update assigned task statuses).


## Tech Stack

- **Frontend**: React 18, React Router, Vite, Tailwind CSS
- **Backend**: Express.js, PostgreSQL, bcrypt, jsonwebtoken, zod validation
- **Auth**: JWT stored in httpOnly cookie
- **Deployment**: Designed for Railway (backend + frontend services)

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database

### Installation

1. **Clone the repository**

```bash
git clone <your-repo-url>
cd team-task-manager
```

2. **Setup Backend**

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database URL and JWT secret
```

Configure your `.env`:

```
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/team_task_manager
JWT_SECRET=your_super_secret_jwt_key_change_this
CORS_ORIGIN=http://localhost:5173
```

Initialize the database (creates tables and seeds admin user):

```bash
# If you have psql installed:
psql -U your_user -d team_task_manager -f init.sql
psql -U your_user -d team_task_manager -f seed.sql
```

Start the backend:

```bash
npm run dev
```

3. **Setup Frontend**

```bash
cd ../frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

### Seeded Users (for testing)

After running `seed.sql`, you can use these accounts to test role-based access:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@example.com` | `admin123` |
| **Member** | `member@example.com` | `member123` |

## Database Schema

```
users
  id, name, email, password_hash, role, created_at

projects
  id, name, description, created_by, created_at

project_members
  project_id, user_id (composite PK)

tasks
  id, project_id, title, description, assigned_to, status, due_date, created_at
```

## API Routes

### Authentication

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/signup` | Create new user account |
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/logout` | User logout |
| GET  | `/api/auth/me`   | Get current user |

### Projects

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET    | `/api/projects` | Any | List all projects user is member of |
| GET    | `/api/projects/:id` | Any | Get project details |
| POST   | `/api/projects` | Admin | Create new project |
| DELETE | `/api/projects/:id` | Admin (creator) | Delete project |
| POST   | `/api/projects/:id/members` | Admin (creator) | Add member to project |
| DELETE | `/api/projects/:id/members/:userId` | Admin (creator) | Remove member |

### Tasks

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET    | `/api/tasks` | Any | Get my tasks (assigned to current user) |
| GET    | `/api/tasks/project/:projectId` | Project member | Get tasks for a project |
| POST   | `/api/tasks` | Project member | Create new task |
| PATCH  | `/api/tasks/:id/status` | Assignee or project creator | Update task status |

**Status values**: `todo`, `in-progress`, `done`

## Environment Variables

### Backend (.env)

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port | No (default: 5000) |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_SECRET` | Secret for JWT signing | Yes |
| `NODE_ENV` | `development` or `production` | No |
| `CORS_ORIGIN` | Frontend URL for CORS | No (default: http://localhost:5173) |

## Deployment

### Railway Setup

1. **Create Railway project**
   - Go to https://railway.app
   - Create new project

2. **Add PostgreSQL plugin**

3. **Deploy Backend**
   - Connect your GitHub repo
   - Set root directory to `backend`
   - Add environment variables
   - Deploy

4. **Deploy Frontend** (Option A: Separate service)
   - Add another service
   - Set root directory to `frontend`
   - Set VITE_API_URL to your backend URL
   - Deploy

   **Option B: Serve from backend** (simpler)
   - Build frontend: `npm run build` in frontend/
   - Copy `dist/` to backend's `public/`
   - Add static middleware to Express

**Production environment variables:**

Backend:
```
NODE_ENV=production
DATABASE_URL=<from Railway PostgreSQL>
JWT_SECRET=<generate strong secret>
CORS_ORIGIN=<frontend URL>
```

Frontend (.env.production):
```
VITE_API_URL=<backend URL>
```

## Architecture Decisions

- **No Redux**: Used React Context for global auth state (simpler)
- **No Docker**: Railway handles Node.js builds natively
- **Single responsibility per file**: Each file handles one feature area
- **No barrel files**: Direct imports for clarity
- **SQL over ORM**: Direct PostgreSQL queries for simplicity
- **Zod validation**: Schema validation in route handlers

## Testing the App

1. Create an admin account during signup
2. Create a project as admin
3. Add a member (create a separate user account first)
4. Create a task and assign it to a member
5. Log in as the member and verify task appears in "My Tasks"
6. Change task status
7. Check dashboard for overdue tasks and project overview

