# LostLink – Intelligent Lost & Found Network

> *"Helping lost belongings find their way home."*

A full-stack **MERN** web application built to centralize lost-and-found reporting for campuses, railway stations, bus stations, offices, shopping malls, and public spaces—powered by a **transparent 100-point weighted matching algorithm**, **privacy-preserving ownership verification**, **in-app messaging**, and an **admin moderation console**.

---

## Problem Statement

People routinely lose valuable belongings (smartphones, wallets, keys, ID cards, laptops, bags) in busy public spaces. Because reports are scattered across notice boards, chat groups, and reception desks, there is no centralized system capable of systematically matching lost reports with found reports while protecting users' private contact details.

**LostLink** solves this by offering:
- Structured reporting for both lost and found belongings with image uploads.
- Searchable, filterable, paginated discovery of active reports.
- Automatic, transparent weighted matching between opposite-type items stored in MongoDB.
- Secure ownership claims with private verification details and in-app messaging.
- Real-time in-app notifications for matches, claims, messages, and recovery handovers.
- Full role-based access control and an administrator analytics & moderation dashboard.

---

## Key Features

- **JWT Authentication & Security**: Registration, login, bcrypt password hashing (12 salt rounds), session hydration via `/api/auth/me`, role-based route protection (`user` / `admin`), Helmet headers, CORS controls, rate limiting, and `express-validator` input validation.
- **Lost & Found Reporting (Full CRUD)**: Create, view, edit, and delete reports with category, incident date, location, description, optional image upload, and private identifying clues (never exposed publicly).
- **Image Upload with Graceful Fallback**: Uses **Cloudinary** when credentials are supplied via environment variables; automatically falls back to local disk storage (`server/uploads/`) served statically at `/uploads` when unconfigured.
- **Intelligent Matching Engine**: Computes real weighted scores (0–100) from actual MongoDB records across category, title, description keywords, location, and date proximity—showing percentage score, classification badge, factor-by-factor breakdown bars, matching reasons, and key differences.
- **Ownership Claim & Recovery Workflow**: Submit private verification proof, review claims (`pending` → `approved` / `rejected` → `recovered`), record safe handovers, and communicate via a private in-claim message thread without exposing email addresses or phone numbers.
- **In-App Notifications**: Unread counter badge, dropdown panel, mark-read / mark-all-read, triggered automatically on strong matches, new claims, claim reviews, messages, recoveries, and admin moderation.
- **Dashboards & Analytics**: Interactive Recharts visualizations on both the **User Dashboard** and **Admin Dashboard** (category breakdown, lost vs. found inventory, report status distribution, recovery rate).
- **Responsive Light-Theme UI**: Clean, modern, accessible layout built with Tailwind CSS, skeleton loaders, empty states, inline validation, and toast notifications.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, React Icons, Recharts, React Hot Toast, Context API |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, Helmet, CORS, Morgan, `express-rate-limit`, Multer |
| **Database** | MongoDB / MongoDB Atlas, Mongoose ODM |
| **Storage** | Cloudinary (optional) with automatic local disk fallback |
| **Testing** | Node.js built-in test runner (`node:test`), `node:assert`, Supertest |

---

## Architecture

```text
┌───────────────────────────┐        REST API / JSON + JWT        ┌───────────────────────────┐
│   React + Vite Frontend   │  ────────────────────────────────►  │  Node.js + Express API    │
│  (Tailwind, Context API)  │  ◄────────────────────────────────  │  (Middleware, Validators) │
└───────────────────────────┘                                     └─────────────┬─────────────┘
                                                                                │
                                                        ┌───────────────────────┼───────────────────────┐
                                                        ▼                       ▼                       ▼
                                                ┌───────────────┐       ┌───────────────┐       ┌───────────────┐
                                                │ MongoDB Atlas │       │ Matching Eng. │       │ Image Storage │
                                                │  / Mongoose   │       │ (100-pt score)│       │ Cloudinary or │
                                                └───────────────┘       └───────────────┘       │ local uploads │
                                                                                                └───────────────┘
```

### Folder Structure

```text
LostLink/
├── client/
│   ├── src/
│   │   ├── components/       # Navbar, Footer, Layout, ItemCard, MatchCard, ItemForm, ClaimModal, UIState, etc.
│   │   ├── context/          # AuthContext, NotificationContext
│   │   ├── hooks/            # useDebounce
│   │   ├── pages/            # 12 pages: Landing, Register, Login, Dashboard, Browse, ItemDetails,
│   │   │                     # ReportLost, ReportFound, EditReport, MyReports, MyClaims, AdminDashboard, NotFound
│   │   ├── services/         # Axios instance & domain API services
│   │   ├── utils/            # constants, formatters
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
│
├── server/
│   ├── config/               # db.js, cloudinary.js
│   ├── controllers/          # auth, item, match, claim, notification, admin
│   ├── middleware/           # auth, error, upload (Multer), validate, rateLimit
│   ├── models/               # User, Item, Claim, Notification
│   ├── routes/               # auth, item, match, claim, notification, admin
│   ├── services/             # matchingService, storageService, notificationService
│   ├── tests/                # matching.test.js, api.test.js
│   ├── uploads/              # Local image uploads & generated demo SVGs
│   ├── utils/                # AppError, asyncHandler, constants, seed, textUtils
│   ├── app.js                # Exportable Express app (for testing & server.js)
│   ├── server.js             # Entry point
│   ├── .env.example
│   └── package.json
│
├── screenshots/              # Add app screenshots here before submission
├── .gitignore
└── README.md
```

---

## Intelligent Matching Algorithm

Located in `server/services/matchingService.js`, the algorithm compares a report strictly against opposite-type reports (`lost` ↔ `found`), excluding `removed` reports:

| Factor | Max Points | Method |
| --- | :---: | --- |
| **Category match** | **25** | Exact category = 25 pts; related category group (e.g., *Wallets & IDs* ↔ *Documents*) = 12 pts; else 0. |
| **Item name similarity** | **25** | Normalized token overlap (Dice + containment) blended with character-bigram Dice similarity + substring boost. |
| **Description similarity** | **20** | Stop-word filtered & light-stemmed keyword overlap (Dice + containment + Jaccard). |
| **Location similarity** | **20** | Exact normalized match = 20 pts; substring containment ≥ 17 pts; location-token overlap + bigram similarity. |
| **Date proximity** | **10** | 0–1 day = 10, 2–3 days = 8, 4–7 days = 6, 8–14 days = 4, 15–30 days = 2, >30 days = 0 (slight penalty if found >1 day before lost). |
| **Total** | **100** | |

### Match Classifications
- **80–100**: Strong Match
- **60–79**: Possible Match
- **40–59**: Weak Match
- **Below 40**: Not Recommended

Private `identifyingFeatures` are **never** leaked in public API responses or match reasons.

---

## Database Models (Mongoose)

- **User**: `name`, `email` (unique), `password` (`select: false`, bcrypt hashed), `role` (`user` | `admin`), `createdAt`.
- **Item**: `title`, `description`, `category`, `type` (`lost` | `found`), `location`, `date`, `image`, `imagePublicId` (`select: false`), `identifyingFeatures` (hidden publicly), `status` (`active` | `claimed` | `recovered` | `removed`), `reportedBy` (ref `User`), `isDemo`, `createdAt`. Indexed on `(type, status, createdAt)`, `(category, type)`, `location`, `date`, `reportedBy`, and text search `(title, description, location)`.
- **Claim**: `item` (ref `Item`), `claimant` (ref `User`), `owner` (ref `User`), `verificationDetails`, `proofReference`, `status` (`pending` | `approved` | `rejected` | `recovered`), `reviewNotes`, `handoverNotes`, `messages[]` (`sender`, `text`, `createdAt`), `reviewedBy`, `reviewedAt`, `recoveredAt`, `createdAt`.
- **Notification**: `recipient` (ref `User`), `title`, `message`, `type`, `relatedItem`, `relatedClaim`, `isRead`, `createdAt`.

---

## REST API Endpoints

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user account (`role` always defaults to `user`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Auth | Fetch current authenticated user profile |

### Items & Stats
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/items/stats` | Public | Summary counts for the landing page |
| `GET` | `/api/items` | Public | List items with `search`, `type`, `category`, `location`, `dateFrom`, `dateTo`, `sort`, `page`, `limit` |
| `GET` | `/api/items/my` | Auth | List current user's reports with claim counts |
| `GET` | `/api/items/dashboard-summary` | Auth | KPIs, category chart data, and match previews |
| `GET` | `/api/items/:id` | Public | View item details (private fields shown only to owner/admin) |
| `POST` | `/api/items` | Auth | Create lost or found report (supports multipart `image` upload) |
| `PUT` | `/api/items/:id` | Owner/Admin | Update report details or image |
| `DELETE` | `/api/items/:id` | Owner/Admin | Delete report and associated claims |

### Matching
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/matches/:itemId` | Public | Rank opposite-type items using 100-pt weighted algorithm |

### Claims & In-App Messaging
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/claims` | Auth | Submit ownership claim with private proof |
| `GET` | `/api/claims/my` | Auth | Retrieve claims `submitted` by and `received` on user's items |
| `PATCH` | `/api/claims/:id/status` | Owner/Admin | Transition claim to `approved`, `rejected`, or `recovered` |
| `POST` | `/api/claims/:id/messages` | Participant/Admin | Send message inside the private claim thread |

### Notifications
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/notifications` | Auth | Fetch recent notifications and unread count |
| `PATCH` | `/api/notifications/:id/read` | Auth | Mark one notification as read |
| `PATCH` | `/api/notifications/read-all` | Auth | Mark all notifications as read |

### Admin
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Admin | Platform KPIs and chart breakdowns |
| `GET` | `/api/admin/users` | Admin | List registered users with report/claim counts |
| `GET` | `/api/admin/reports` | Admin | List all reports (including removed) with filters |
| `GET` | `/api/admin/claims` | Admin | List all claims for review |
| `PATCH` | `/api/admin/reports/:id/status` | Admin | Update or moderate report status (`removed`, `active`, `recovered`, etc.) |

---

## Setup & Installation

### Prerequisites
- **Node.js** v18+ (tested on v22.13.1)
- **npm** v9+
- **MongoDB** (local MongoDB Community Server or a **MongoDB Atlas** cluster URI)

### 1. Configure Environment Variables

Copy the example files and fill in your values (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/lostlink
JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional (leave blank to use local disk storage fallback in server/uploads/)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

`client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed Clearly Labeled Demo Data (Optional)

```bash
cd server
npm run seed
```

This creates local SVG demo thumbnails in `server/uploads/seed/` and populates MongoDB with realistic lost/found pairs (including Strong and Possible matches), sample claims, and notifications.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@lostlink.demo` | `Password123!` |
| User | `aarav@lostlink.demo` | `Password123!` |
| User | `priya@lostlink.demo` | `Password123!` |
| User | `rohan@lostlink.demo` | `Password123!` |

### 4. Run Frontend & Backend

Open two terminals:

**Terminal 1 – Backend API (`http://localhost:5000`):**
```bash
cd server
npm run dev
```

**Terminal 2 – React Frontend (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

---

## Testing

Run the automated backend unit tests (matching algorithm) and end-to-end API integration tests (uses a separate `lostlink_test` database and cleans it up after completion):

```bash
cd server
npm test
```

Build the React frontend to verify production bundling:

```bash
cd client
npm run build
```

---

## Screenshots

Add screenshots to the `screenshots/` directory and embed them below before submitting:

- `screenshots/landing-page.png` – Hero section, search bar, live stats, recently reported items
- `screenshots/browse-items.png` – Search, filters, sorting, and pagination
- `screenshots/item-matching.png` – Item details and 100-point weighted match breakdown
- `screenshots/claim-workflow.png` – Ownership verification claim and in-app messaging
- `screenshots/admin-dashboard.png` – Admin analytics charts and moderation tools

## Deployment Links

- **Frontend**: *(add deployed URL once published, e.g., Vercel / Netlify)*
- **Backend API**: *(add deployed URL once published, e.g., Render / Railway)*
- **Database**: MongoDB Atlas *(set `MONGODB_URI` in host environment variables)*

---

## Known Limitations

- **Notifications Polling**: In-app notifications currently refresh on actions and every 30 seconds via polling rather than WebSockets (Socket.IO).
- **Local Storage Fallback**: When Cloudinary credentials are omitted, uploaded images are stored on the server's local disk (`server/uploads/`). For ephemeral cloud hosting (e.g., Render free tier), configure Cloudinary credentials for persistent image storage.
- **Matching Language**: The weighted matching engine uses English stop-word removal, light stemming, and character bigram Dice similarity; it does not yet include semantic vector embeddings or image similarity.
- **Handover Verification**: Handover completion is confirmed by the reporter or admin inside the app; QR-code pickup receipts or email alerts can be added as future enhancements.

---

## AI Development Experience (Code0 VS Code Extension)

> **Note for submission:** Replace the template items below with 3–5 concrete development tasks where you personally used the [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0), accurately describing how it helped, what you independently verified, and the final outcome.

1. **Task 1 – `[e.g., Understanding / Scaffolding Feature]`**
   - **How Code0 helped:** *(Describe your prompt and assistance received.)*
   - **What I independently verified:** *(Describe code reviewed, edge cases checked, or tests run.)*
   - **Final outcome:** *(Summarize what shipped.)*

2. **Task 2 – `[e.g., Matching Algorithm Tuning / API Refactor]`**
   - **How Code0 helped:** *(Describe your prompt and assistance received.)*
   - **What I independently verified:** *(e.g., Verified scoring math against `server/tests/matching.test.js`.)*
   - **Final outcome:** *(Summarize what shipped.)*

3. **Task 3 – `[e.g., Debugging / Error Handling]`**
   - **How Code0 helped:** *(Describe the issue and how Code0 assisted.)*
   - **What I independently verified:** *(Describe manual/automated verification steps.)*
   - **Final outcome:** *(Summarize what was resolved.)*

4. **Task 4 – `[e.g., Testing / Documentation]`**
   - **How Code0 helped:** *(Describe how Code0 assisted.)*
   - **What I independently verified:** *(Describe verification performed.)*
   - **Final outcome:** *(Summarize result.)*
