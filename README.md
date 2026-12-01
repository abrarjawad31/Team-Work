# Team Work Review

A clean, minimalist, single-page internal dashboard so a manager can see what every employee is working on right now and what they have completed before—all on one screen.

## Tech Stack
- **Frontend (`client/`):** React, Vite, TypeScript, Tailwind CSS, `lucide-react`
- **Backend (`server/`):** Node.js, Express, `mysql2/promise`, `cors`, `dotenv`
- **Database:** MySQL (via local XAMPP)

## Setup Instructions

### 1. Start MySQL in XAMPP
1. Open the **XAMPP Control Panel**.
2. Click **Start** next to **Apache** and **MySQL**.

### 2. Import the Database Schema
1. Open [http://localhost/phpmyadmin](http://localhost/phpmyadmin) in your browser.
2. Click the **Import** tab (or **SQL** tab).
3. Select `schema.sql` from the project root and click **Import** / **Go**.
   - This creates the `team_work_review` database, the `work_logs` table, and seed data for 5 employees.

### 3. Configure Environment
Default XAMPP MySQL settings are already pre-configured in `server/.env`:
```env
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=team_work_review
```
*(If your XAMPP MySQL root user has a password, update `DB_PASSWORD` in `server/.env`.)*

### 4. Install Dependencies
From the project root:
```bash
npm run install:all
```

### 5. Run the App
Start both the Express API server (`http://localhost:5000`) and Vite React frontend (`http://localhost:5173`) together:
```bash
npm run dev
```
Or run them in separate terminals:
```bash
# Terminal 1 - Backend
npm --prefix server run dev

# Terminal 2 - Frontend
npm --prefix client run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.
