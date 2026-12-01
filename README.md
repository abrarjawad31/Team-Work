# Team Work Review

A clean, minimalist, single-page internal web app powered by **Supabase** (Auth + PostgreSQL) and **React + TypeScript + Tailwind CSS**.

## Features
- **Employee Authentication:** Employees register (name, department, email, password) or sign in before accessing the dashboard.
- **Projects / Tasks & Appointed Employees:** Any employee can create a project/task and appoint team members to work on it.
- **Subtasks & Progress (%):** Appointed employees can add subtasks inside a project, mark them done or stuck, and see real-time completion percentage (`0%–100%`).
- **Team-Wide Visibility & History:** Every employee can view what teammates are currently working on, which projects they are appointed to, and their expandable past completed work (`View Past Work (X)`).

## Supabase Setup

### 1. Create a Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. In your Supabase Dashboard, open **SQL Editor** → **New Query**.
3. Copy and run the contents of [`supabase_schema.sql`](./supabase_schema.sql).
   - This creates `profiles`, `tasks`, `task_assignees`, and `subtasks`, along with the automatic signup trigger and Row Level Security (RLS) policies.
4. *(Optional for instant testing)* In **Authentication** → **Providers** → **Email**, you can disable **Confirm email** so newly registered employees enter the dashboard immediately without email verification.

### 2. Configure Environment Variables
Add your Supabase Project URL and Anon Key to `client/.env`:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. Install & Run
```bash
npm --prefix client install
npm --prefix client run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.
