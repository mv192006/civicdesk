# CivicDesk – Smart Citizen Grievance Management System

Citizens report civic issues (potholes, water, garbage, streetlights, drainage, public property), track every status change, and rate the resolution. Administrators assign complaints to departments and officers; officers update progress and close complaints with remarks.

**Stack:** React + Vite + Tailwind CSS · React Router · Axios · Lucide icons · Recharts · Leaflet / OpenStreetMap · Node.js + Express · MongoDB Atlas + Mongoose · JWT + bcrypt · Cloudinary (optional)

---

## 1. Prerequisites

- Node.js 18 or newer
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- (Optional) A free [Cloudinary](https://cloudinary.com) account for image uploads

## 2. MongoDB Atlas setup

1. Create a free cluster → **Database Access** → add a database user (username + password).
2. **Network Access** → add your IP (or `0.0.0.0/0` for development).
3. **Connect → Drivers** → copy the connection string and put your database name in it:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/civicdesk?retryWrites=true&w=majority`

## 3. Run the backend

```bash
cd server
cp .env.example .env        # then edit .env (MONGO_URI, JWT_SECRET, optional Cloudinary keys)
npm install
npm run seed                # fills the database with demo data (wipes existing data!)
npm run dev                 # API on http://localhost:5000
```

Check it works: open <http://localhost:5000/api/health>.

## 4. Run the frontend

```bash
cd client
npm install
npm install leaflet react-leaflet@^4.2.1 react-leaflet-cluster
npm run dev                 # app on http://localhost:5173
```

The server uses `express-rate-limit` to limit public endpoint requests.

In development Vite proxies `/api` and `/uploads` to the Express server, so no frontend `.env` is needed.
For production hosting on separate domains, copy `client/.env.example` to `client/.env` and set `VITE_API_URL` (e.g. `https://api.example.com/api`) and `VITE_SERVER_URL` (e.g. `https://api.example.com`); set `CLIENT_URL` on the server to your frontend origin.

## 5. Demo accounts (created by `npm run seed`)

| Role    | Email                          | Password     |
|---------|--------------------------------|--------------|
| Admin   | admin@civicdesk.test           | Admin@123    |
| Officer | rahul.deshmukh@civicdesk.test  | Officer@123  |
| Citizen | anita@civicdesk.test           | Citizen@123  |

Other seeded users: officers `sneha.kulkarni`, `imran.shaikh`, `pooja.patil`, `vikas.more` (`@civicdesk.test`, password `Officer@123`) and citizens `rohan`, `farah`, `suresh` (`@civicdesk.test`, password `Citizen@123`). The seed creates 5 departments, 24 complaints in every status with full status history, and 6 feedback entries.

## 6. Try the full workflow

1. Log in as **citizen** → *Submit complaint* (add a photo) → note the complaint ID.
2. Log in as **admin** → *Complaints* → **Assign** it to a department and officer (status becomes *Assigned*).
3. Log in as **officer** → *Dashboard* → **Update** → *In Progress*, then *Resolved* with remarks.
4. Back as **citizen** → open the complaint to see the status history → **Rate this resolution**.

## 7. Project structure

```
civicdesk/
├── server/
│   ├── config/db.js              MongoDB connection
│   ├── models/                   User, Department, Complaint, Feedback, Counter
│   ├── controllers/              auth, user, department, officer, complaint, feedback
│   ├── routes/                   REST routes + express-validator rules
│   ├── middleware/               auth (JWT + roles), validate, error handler
│   ├── utils/                    upload (Cloudinary / local), constants, helpers
│   ├── app.js  server.js  seed.js
│   └── .env.example
└── client/
    └── src/
        ├── api/axios.js          Axios instance + error helper
        ├── context/AuthContext   login / register / session
        ├── components/           Layout, ui kit, modals, charts dashboard, timeline
        └── pages/                the 14 pages (+ Manage Citizens)
```

## 8. API reference

All routes are prefixed with `/api`. Protected routes need `Authorization: Bearer <token>`.

| Area | Method & path | Access |
|------|---------------|--------|
| Auth | `POST /auth/register`, `POST /auth/login` | Public |
| | `GET /auth/me`, `PUT /auth/password` | Logged in |
| Public | `GET /public/stats` | Public (landing page numbers) |
| | `GET /public/track/:complaintId` | Public, rate limited (safe status timeline only) |
| | `GET /public/transparency` | Public, rate limited (aggregated service statistics) |
| Users | `GET /users?role=&search=`, `POST /users`, `PUT /users/:id`, `DELETE /users/:id` | Admin |
| | `GET /users/:id` | Admin or self |
| | `PUT /users/profile` | Logged in |
| Departments | `GET /departments`, `GET /departments/:id` | Logged in |
| | `POST`, `PUT /:id`, `DELETE /:id` | Admin |
| Officers | `GET /officers`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id` | Admin |
| Complaints | `POST /complaints` (multipart, field `image`) | Citizen |
| | `GET /complaints?search=&status=&category=&priority=&department=&sort=&page=&limit=` | Role-scoped* |
| | `GET /complaints/stats` | Role-scoped* |
| | `GET /complaints/map?category=&status=` | Admin (map-safe complaint fields) |
| | `POST /complaints/escalate` | Admin (manually run overdue SLA escalation) |
| | `GET /complaints/:id` | Owner, assigned officer, admin |
| | `PUT /complaints/:id`, `DELETE /complaints/:id` | Citizen (own, while *Submitted*), Admin |
| | `PUT /complaints/:id/assign` | Admin |
| | `PUT /complaints/:id/status` | Admin (any), Officer (*In Progress* / *Resolved*, own) |
| Feedback | `GET /feedback` | Citizen (own), Admin (all) |
| | `POST /feedback` | Citizen, own *Resolved* complaint, once |
| | `PUT /feedback/:id` | Owner |
| | `DELETE /feedback/:id` | Owner or Admin |

\* Citizens see their own complaints, officers see complaints assigned to them, admins see everything.

Import these into Postman: log in via `POST /auth/login`, copy `token`, and set it as a Bearer token.

## 9. Design notes

- **Officers are users with `role: "officer"`** linked to a department, so they log in like anyone else; the Officers page is the CRUD view for those users.
- **Public registration always creates a citizen.** Officers are created by admins; admin accounts are created by seeding or `POST /users` with `role: "admin"`.
- **Complaint IDs** look like `CD-2026-00012`, generated from an atomic counter.
- **Status history** is stored on each complaint. Every assignment and status change appends an entry (who, when, remarks). *Resolved* and *Rejected* require remarks.
- **Pending** on the dashboards means *Submitted + Under Review + Assigned*.
- Complaint reports can include optional map coordinates. Category SLAs set due dates (High priority halves the duration); overdue active reports are escalated hourly and shown on dashboards. Seeded sample pins are around Pimpri-Chinchwad.
- On backend startup, complaints created before the SLA feature are given a due date based on their original category, priority, and submission date. Older active complaints can therefore appear overdue immediately.
- The public `/track` page reveals only a complaint ID, category, status, submission time, department, and status dates; `/transparency` shows aggregated statistics.
- Leaflet maps use free OpenStreetMap tiles and require no key.
- **Images:** if Cloudinary keys are set, files go to Cloudinary; otherwise they are saved to `server/uploads` (fine for demos, not for hosts with ephemeral disks).
- **bcryptjs** is used instead of native `bcrypt`: same algorithm and hash format, but pure JavaScript, so it installs everywhere without compiling.
- Deleting a department is blocked while officers or complaints use it. Removing an officer returns their active complaints to *Under Review*. Deleting a citizen also deletes their complaints and feedback.

## 10. Troubleshooting

- **`MONGO_URI is missing` / connection errors:** check `.env`, the Atlas user/password (URL-encode special characters), and Network Access.
- **Login works but pages show "Cannot reach the server":** the API is not running on port 5000, or `PORT` was changed (update the proxy target in `client/vite.config.js`).
- **Images do not show in production:** set `VITE_SERVER_URL` so relative `/uploads/...` paths point at the API, or use Cloudinary.
