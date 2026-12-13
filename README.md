# Havenly PG — Smart Residence & 3D Management

Havenly PG is a full-stack paying-guest residence management application. It gives administrators tools to manage rooms, residents, fees, billing, payments, and reports, while residents get a separate portal for their own room and payment information. An interactive 3D building view presents room and floor information, with customer-visible data restricted by role.

The application addresses day-to-day residence operations that otherwise need to be tracked across separate resident, room, and payment records. Its primary workflow is: an administrator creates rooms and resident accounts, assigns residents to rooms, generates monthly bills, records payments, and reviews reports; residents sign in to review their own room, profile, and payment details.

## Table of contents

- [Project overview](#project-overview)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Installation and setup](#installation-and-setup)
- [Screenshots and demo](#screenshots-and-demo)
- [AI development experience](#ai-development-experience)
- [Testing and limitations](#testing-and-limitations)
- [Developer information](#developer-information)

## Project overview

| Item | Details |
| --- | --- |
| Project name | Havenly PG — Smart Residence & 3D Management |
| Application type | MERN-style web application (MongoDB, Express, React, Node.js) |
| Target users | Residence administrators and registered residents |
| Frontend | React single-page application served by Vite |
| Backend | Express JSON API |
| Database | MongoDB accessed through Mongoose |

### Main workflow

1. An administrator signs in and creates rooms and resident accounts.
2. The administrator assigns residents to rooms; room availability is updated based on capacity.
3. The administrator manages monthly room fees, generates bills, and records full or partial payments.
4. Administrators review occupancy, billing, collection, and fee-history reports.
5. Residents sign in to view their own dashboard, assigned room, profile, and payment history.

## Features

### Administrator portal

- **Dashboard:** View resident and room totals, occupancy and bed availability, expected revenue, collected and pending fees, and collection/occupancy chart data.
- **Resident management:** Create, view, update, and delete resident records; assign or reassign rooms; retain payment history when a resident is removed.
- **Room management:** Create, view, update, and delete rooms; maintain floor, type, capacity, amenities, notes, occupancy, and availability.
- **Room-fee history:** Update a room’s monthly fee with a reason and retain a history of previous and new fees. Generated bills store the fee used when the bill was created, so later fee changes do not rewrite existing bills.
- **Billing and payments:** Generate monthly bills for active residents assigned to rooms, skip duplicate bills for the same resident and period, filter payment records, view pending/overdue balances, and record payments with transaction details. Partial payments are supported.
- **Reports:** Review monthly collection, pending payment, resident payment, room occupancy, and fee-change data. Report screens provide CSV and PDF export utilities.
- **3D building view:** Explore room and floor information in an interactive Three.js scene. Administrator data includes room and occupant details.
- **Settings:** View the configured administrator profile and switch between light and dark themes.

### Resident portal

- **Sign-in and profile:** Sign in using an email address or username, view profile details, and change the account password.
- **Personal dashboard and room:** View personal dashboard information and assigned-room details.
- **Payments:** View current payment information and payment history.
- **Restricted building view:** See the building layout, while details such as fees and resident information for other rooms are restricted by the API.

### Shared application behavior

- Role-protected administrator and resident routes.
- JWT-backed authentication using an HTTP-only cookie.
- Light/dark theme context, notifications, reusable modal and pagination components.
- Request validation and centralized API error responses.

## Technology stack

| Area | Technologies | Purpose |
| --- | --- | --- |
| Frontend framework | React 18, React DOM | Build the single-page user interface. |
| Frontend tooling | Vite, `@vitejs/plugin-react` | Local development server and production build. |
| Routing and API | React Router DOM, Axios | Client-side navigation and HTTP requests with credentials. |
| Styling and interaction | Tailwind CSS, Framer Motion, Lucide React, React Hot Toast | Utility styling, animation, icons, and notifications. |
| 3D and charts | Three.js, React Three Fiber, Drei, Recharts | Interactive 3D building scene and dashboard charts. |
| Report exports | jsPDF, jsPDF AutoTable | Generate PDF reports; CSV export is implemented in frontend utilities. |
| Backend runtime and API | Node.js, Express 4 | Run the REST-style JSON API. |
| Database access | MongoDB, Mongoose 8 | Persist users, rooms, payments, and fee history. |
| Authentication and validation | JSON Web Token, bcryptjs, Zod | Sign and validate sessions, hash resident passwords, and validate request bodies. |
| API middleware | Helmet, CORS, cookie-parser, Morgan, dotenv | Security headers, cross-origin settings, cookies, request logging, and environment configuration. |
| Backend tests | Node.js test runner, `mongodb-memory-server` | Exercise API and business rules against an in-memory MongoDB instance. |

## Architecture

The frontend is a React SPA. In local development, Vite serves it on port `5173` and proxies `/api` requests to the Express API on port `5000`. Express routes apply authentication, role checks, and Zod validation before controller functions use Mongoose models and services to access MongoDB.

```mermaid
flowchart LR
    Browser["Browser<br/>React SPA"]
    Vite["Vite dev server<br/>localhost:5173"]
    API["Express API<br/>localhost:5000"]
    Middleware["JWT cookie authentication<br/>role checks and validation"]
    Logic["Controllers and services"]
    Models["Mongoose models"]
    Mongo[("MongoDB")]

    Browser -->|"Axios requests to /api<br/>credentials included"| Vite
    Vite -->|"/api proxy"| API
    API --> Middleware
    Middleware --> Logic
    Logic --> Models
    Models -->|"queries and updates"| Mongo
    API -->|"JSON success or error response"| Browser
```

### Request and response flow

1. The frontend calls the API through the shared Axios client. It includes credentials so the browser can send the authentication cookie.
2. Express parses the request and matches it to a route under `/api`.
3. Protected routes verify the JWT and, where required, enforce the administrator or resident role. Validated routes check input against Zod schemas.
4. Controllers and services apply application rules and read or update MongoDB through Mongoose.
5. Successful API responses use a JSON envelope containing `success`, `message`, and `data`; paginated responses can also contain `meta`. Errors are handled centrally and return an error message and `data: null`.

The API configures CORS, Helmet, request logging, JSON parsing, and cookie parsing in `backend/src/app.js`. Database transactions are used when the connected MongoDB deployment supports them.

## API reference

All paths below are prefixed with `/api`. “Authenticated” means a valid session is required; administrator and resident routes additionally enforce their respective role.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API health check. |
| `POST` | `/auth/admin/login` | Public | Administrator sign-in. |
| `POST` | `/auth/customer/login` | Public | Resident sign-in. |
| `POST` | `/auth/logout` | Public | Clear the session cookie. |
| `GET` | `/auth/me` | Authenticated | Get the current user. |
| `PATCH` | `/auth/change-password` | Resident | Change the resident’s password. |
| `GET` | `/admin/dashboard` | Administrator | Get dashboard statistics and chart data. |
| `GET` | `/customers/me/dashboard` | Resident | Get the current resident’s dashboard. |
| `GET` | `/customers/me/profile` | Resident | Get the current resident’s profile. |
| `GET` | `/customers/me/payments` | Resident | Get the current resident’s payments. |
| `GET` | `/customers` | Administrator | List residents. |
| `POST` | `/customers` | Administrator | Create a resident. |
| `GET` | `/customers/:id` | Administrator | Get a resident by ID. |
| `PUT` | `/customers/:id` | Administrator | Update a resident. |
| `PATCH` | `/customers/:id/assign-room` | Administrator | Assign or reassign a room. |
| `DELETE` | `/customers/:id` | Administrator | Delete a resident while preserving payment records. |
| `GET` | `/rooms/building-3d` | Authenticated | Get role-scoped data for the 3D building view. |
| `GET` | `/rooms/fee-history` | Administrator | List room-fee change history. |
| `GET` | `/rooms` | Administrator | List and filter rooms. |
| `POST` | `/rooms` | Administrator | Create a room. |
| `GET` | `/rooms/:id` | Administrator | Get room details. |
| `PUT` | `/rooms/:id` | Administrator | Update a room. |
| `PATCH` | `/rooms/:id/fee` | Administrator | Change a room fee and record the reason. |
| `DELETE` | `/rooms/:id` | Administrator | Delete a room when allowed by occupancy rules. |
| `GET` | `/payments` | Administrator | List and filter payment records. |
| `GET` | `/payments/pending` | Administrator | List pending/partially paid bills and summary data. |
| `POST` | `/payments/generate` | Administrator | Generate bills for a billing period. |
| `GET` | `/payments/:id` | Administrator | Get a bill and its payment details. |
| `POST` | `/payments/:id/pay` | Administrator | Record a payment against a bill. |
| `GET` | `/reports/overview` | Administrator | Get billing, collection, resident, occupancy, and fee-history reports. |

## Project structure

The tree below lists the main project files and source directories. Dependency folders, build output, and local environment files are omitted.

```text
.
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── src/
│   │   ├── config/          # Environment and MongoDB connection
│   │   ├── controllers/     # API request handlers
│   │   ├── middleware/      # Authentication, validation, and error handling
│   │   ├── models/          # User, Room, Payment, and FeeHistory schemas
│   │   ├── routes/          # Express API route definitions
│   │   ├── services/        # Room occupancy operations
│   │   ├── utils/           # API responses, errors, and seed script
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.js           # Express application configuration
│   │   └── server.js        # Database connection and HTTP startup
│   └── tests/
│       └── api.test.js      # API and business-rule integration tests
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── api/             # Axios API client
│       ├── components/
│       │   ├── layout/
│       │   ├── three/
│       │   └── ui/
│       ├── context/         # Authentication and theme state
│       ├── pages/
│       │   ├── admin/
│       │   ├── auth/
│       │   └── customer/
│       ├── utils/           # Formatting and report exports
│       ├── App.jsx          # Route and provider composition
│       ├── index.css
│       └── main.jsx         # React entry point
├── .gitignore
└── README.md
```

## Installation and setup

### Prerequisites

- Node.js and npm installed. The package manifests do not specify a required Node.js version.
- A MongoDB server available locally or remotely.
- Git, if cloning the repository.

### Clone the repository

Replace `<repository-url>` with the URL for this repository:

```powershell
git clone <repository-url>
Set-Location .\<repository-directory>
```

### Configure the backend environment

From the repository root, copy the example and edit the local file:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Set a unique, strong `JWT_SECRET`, administrator name/email/password, a valid `MONGO_URI`, and the frontend origin. Do not commit `backend/.env` or use development credentials in a deployed environment.

| Variable | Purpose | Default or setup note |
| --- | --- | --- |
| `PORT` | Express listening port. | `5000` |
| `NODE_ENV` | Runtime environment. | `development` |
| `MONGO_URI` | MongoDB connection string. | Local database defaults to `mongodb://127.0.0.1:27017/pg_management`. |
| `JWT_SECRET` | Secret used to sign session tokens. | Set a strong private value; do not use the development fallback. |
| `JWT_EXPIRES_IN` | JWT lifetime. | `7d` |
| `CLIENT_URL` | Allowed client origin(s), comma-separated. | The environment example currently says port `5174`; Vite is configured for `5173`. For local use, set this to `http://localhost:5173`. |
| `ADMIN_NAME` | Administrator account display name. | `PG Administrator` |
| `ADMIN_EMAIL` | Administrator sign-in email. | Set your own value. |
| `ADMIN_PASSWORD` | Administrator sign-in password. | Set a unique strong value. |

The frontend reads optional `VITE_API_URL`; if it is unset, it uses `/api`. The Vite development server proxies `/api` to `http://127.0.0.1:5000`.

### Local development login details

Working passwords are intentionally not published in this README. Use these placeholders to identify the local credentials:

- **Admin Portal (`/admin/login`):** `[ADMIN_EMAIL from backend/.env]` / `[ADMIN_PASSWORD from backend/.env]`
- **Customer Portal (`/customer/login`):** `[seeded resident email or username]` / `[local seed password — keep private]`

Use private values for local development and never commit `.env` files or publish shared seed passwords. Before sharing the project, replace any development credentials with unique values.

### Install dependencies and start the backend

Ensure MongoDB is running and open a terminal at the repository root:

```powershell
Set-Location .\backend
npm install
```

To load sample data into a **disposable development database**, run:

```powershell
npm run seed
```

**Warning:** the seed script deletes existing customer, room, payment, and fee-history records before inserting its sample data. Do not run it against data you need to keep.

Start the API:

```powershell
npm run dev
```

The API listens on `http://localhost:5000`; its health endpoint is `http://localhost:5000/api/health`. The backend also has an `npm start` script for non-watch startup.

### Install dependencies and start the frontend

Open a second terminal at the repository root:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open `http://localhost:5173` in a browser. Keep both development servers running. To stop either one, press `Ctrl+C` in its terminal.

## Screenshots and demo

The following screenshots show application screens. Image files are stored in the repository's `screenshots/` folder.

### Landing portal

![Havenly PG landing portal](./screenshots/landing-portal.png)

### Administrator dashboard

![Administrator dashboard](./screenshots/admin-dashboard.png)

### Room and 3D building views

![Room management](./screenshots/room-management.png)

![Interactive 3D building view](./screenshots/building-3d.png)

### Resident portal

![Resident dashboard](./screenshots/resident-dashboard.png)

**Demo video:** [Watch the Havenly PG demo](https://drive.google.com/file/d/1OS1fpdp7roNRUcWL9ZawanqbIF3dUgYG/view?usp=sharing)

## AI development experience — Code0

### About Code0

[Code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0) is the Visual Studio Code extension specified by Frigga Cloud for this technical assessment. It provides AI-assisted development support that may help with understanding a codebase, planning or implementing components, backend and database work, debugging, refactoring, and testing.

AI suggestions are not a substitute for developer review. The activities and verification details below were supplied for this project’s assessment documentation.

### Code0 usage during this project

The assessment asks for 3–5 examples of Code0 use. The following four activities and independent checks were provided for this project:

| # | Development activity | How Code0 was used | What I independently checked | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Application planning and task breakdown | I used Code0 to help understand the project requirements, organize the main administrator and resident workflows, and break the application into frontend, backend, database, and 3D-view tasks. | I compared the proposed plan with the actual assessment requirements and the features needed in Havenly PG. I reviewed the proposed task order before starting implementation. | I had a clearer implementation plan and could work through the application features in a structured order. |
| 2 | Backend API debugging and error fixing | I used Code0 to help investigate backend API errors, understand the related route/controller logic, and identify possible fixes. | I reviewed the affected backend code, checked that the proposed changes matched the existing API and data model, and tested the relevant API behavior after making changes. | The debugging process was more focused, and I verified the affected API behavior before keeping the changes. |
| 3 | Frontend UI/UX improvement | I used Code0 for suggestions on page layouts, component structure, navigation, form presentation, dashboard readability, and consistency between administrator and resident screens. | I reviewed the generated UI changes in the running application and checked layout, navigation, form interactions, and usability for both user roles. | The interface was refined to make the main workflows clearer and more consistent. |
| 4 | Testing and validation | I used Code0 to help identify important test scenarios, review possible edge cases, and understand test failures during backend validation. | I ran the backend test command and reviewed the test results. I also checked the frontend production build rather than relying only on AI-generated suggestions. | Backend validation completed with 8 tests passing and no failures; the frontend production build completed, with a Vite large-chunk warning noted below. |

### How AI-generated suggestions were reviewed

- Plans were compared with assessment requirements and the project’s administrator and resident workflows.
- Backend suggestions were checked against existing routes, controllers, and data models, then relevant API behavior was tested.
- Frontend changes were reviewed in the running application, including navigation, forms, and role-specific usability.
- Backend tests and the frontend production build were run to check the result.

## Testing and limitations

### Existing automated tests

The backend runs tests with Node.js's built-in test runner. `backend/tests/api.test.js` starts an HTTP server and an in-memory MongoDB instance and exercises:

- Authentication requirements and administrator/resident role isolation.
- Room creation, occupancy capacity, and occupied-room deletion rules.
- Monthly bill generation, duplicate-bill prevention, partial payments, and overpayment rejection.
- Fee-history recording and preservation of existing bill amounts after a fee change.
- Resident reassignment/deletion behavior and payment-history retention.
- Role-scoped building data for residents.

Run the backend tests from the repository root:

```powershell
Set-Location .\backend
npm test
```

The frontend package provides a production build command; it does not define a frontend test script.

### Validation performed for this README

| Check | Result |
| --- | --- |
| `npm test` in `backend` | Passed: 8 tests, 0 failures. |
| `npm run build` in `frontend` | Passed. Vite reported a bundle-size warning for a generated JavaScript chunk larger than 500 kB. |

### Known setup and project limitations

- The backend `.env.example` sets `CLIENT_URL` to port `5174`, but the Vite config serves the frontend on `5173`. Set `CLIENT_URL=http://localhost:5173` for the documented local setup.
- There are no frontend automated tests or test script in the frontend package manifest.
- The production frontend build emits a large-chunk warning; code splitting could reduce the initial bundle size.
- Screenshot and demo-video links above are placeholders and must be replaced with actual project media.

### Suggested additional checks (not performed as part of this README update)

- Manually verify the main administrator and resident browser journeys against a local MongoDB instance.
- Add frontend unit or browser-level tests for critical navigation and user workflows.
- Profile the production bundle and consider route-level code splitting.

## Developer information

Complete these fields before submission:

- **Developer:** `[Vigneshvar pandi]`
- **Email:** `[vigneshvarpandi@gmail.com]`
- **GitHub:** `[https://github.com/vignesh0705]`
