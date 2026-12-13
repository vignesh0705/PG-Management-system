# Havenly PG — PG Management System with Interactive 3D Building Simulation

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) Paying Guest Management System featuring dual role-isolated portals (**Administrator** and **Customer/Resident**), dynamic room fee management with immutable historical billing, automated monthly rent tracking, CSV/PDF reporting, and a live Three.js / React Three Fiber 3D building twin.

## Tech Stack

- **Frontend:** React 18 (Vite), Tailwind CSS, React Router DOM, Axios, React Three Fiber, Three.js, Recharts, Framer Motion, Lucide React, jsPDF & jspdf-autotable
- **Backend:** Node.js, Express.js, MongoDB & Mongoose, JWT (HTTP-only cookies), bcryptjs, Zod validation, Helmet, CORS

## Quick Start

### 1. Backend Setup
```bash
cd backend
npm install
# Review backend/.env (MongoDB URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD)
npm run seed   # Populates sample 3-floor rooms, residents, bills & fee history
npm run dev    # Starts API server on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev    # Starts Vite app on http://localhost:5173
```

### 3. Run Automated Backend Tests
```bash
cd backend
npm test
```

## Default Credentials (from `backend/.env` & `npm run seed`)
- **Admin Portal (`/admin/login`):** `admin@pgmanager.com` / `Admin@123456`
- **Customer Portal (`/customer/login`):** `aarav@resident.com` (or username `aarav`) / `Password@123`
