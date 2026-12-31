# DzTech Store: Full-Stack E-Commerce Application (TD–TP 4)

## 1. Student Information
- **Student Name:** BOUDISSA Farouk Radouane
- **Institution:** Higher National School of Advanced Technologies (ENSTA)
- **Module:** WAMD (Web & Mobile Application Development)
- **Assignment:** TD–TP 4: Full-Stack Integration — Connecting the React E-Commerce Frontend (`wamd-tp2`) to the E-Commerce Backend (`wamd-tp3`)

---

## 2. Application Description
**DzTech Store** is a full-stack e-commerce web application for computer hardware and peripherals (laptops, monitors, keyboards, mice, audio gear, and PC components), uniting the React + Redux frontend from **TD–TP 2** with the Node.js + Express + MongoDB REST API from **TD–TP 3**.

- **React Frontend (`src/`):** Connects to the Express REST API via a centralized Fetch API client (`src/services/api.js`). It retrieves and displays live products from MongoDB, provides search/category filtering/sorting, manages a persistent shopping cart with **Redux**, supports user registration and login with **JWT** session persistence and startup verification (`GET /api/auth/me`), enables authenticated users to **Create, Update, and Delete** products through the UI, and handles loading states, network errors, and unsuccessful API responses with retry and inline error alerts.
- **Express REST API Backend (`backend/`):** Built with **Node.js**, **Express.js**, and **Mongoose (MongoDB)**. Provides public product listing/lookup, JWT-protected product CRUD endpoints, user registration with `bcryptjs` password hashing, JWT login, OAuth 2.0 / OIDC (PKCE) support, CORS configuration, centralized error handling, and rate limiting.

---

## 3. Technologies Used

| Tool / Technology | Purpose |
| :--- | :--- |
| **React.js (Vite)** | Web frontend UI |
| **Redux (`redux`, `react-redux`)** | Frontend shopping cart state management |
| **Fetch API (`src/services/api.js`)** | Frontend HTTP client communicating with the REST API |
| **Node.js** | Backend JavaScript runtime |
| **Express.js** | REST API web framework |
| **MongoDB / MongoDB Atlas** | NoSQL document database |
| **Mongoose** | MongoDB Object Data Modeling (ODM) |
| **JSON Web Token (`jsonwebtoken`)** | Stateless JWT authentication |
| **`bcryptjs`** | Password salting and hashing |
| **`express-rate-limit`** | API and login brute-force protection |
| **`dotenv` & `cors`** | Environment variable management and Cross-Origin Resource Sharing |
| **Docker Compose (Optional)** | One-command local MongoDB instance (`docker-compose.yml`) |
| **Postman / Thunder Client** | API and authentication testing |
| **Git / GitHub** | Version control and submission |

---

## 4. Project Structure

```text
wamd-tp4/
├── api/
│   └── index.js                          # Vercel serverless entry point
├── backend/
│   ├── config/
│   │   └── db.js                         # Mongoose MongoDB connection, auto-seeding & fallback store
│   ├── controllers/
│   │   ├── authController.js             # Register, login, and /me profile controllers
│   │   ├── oauthController.js            # OAuth 2.0 / OIDC (Authorization Code + PKCE)
│   │   └── productController.js          # Product CRUD controllers
│   ├── middleware/
│   │   ├── auth.js                       # JWT & Bearer token verification middleware
│   │   ├── errorHandler.js               # Centralized error and 404 handler
│   │   └── rateLimiter.js                # General API (100/15m) & Login (5/15m) limiters
│   ├── models/
│   │   ├── Product.js                    # Mongoose Product schema & model
│   │   └── User.js                       # Mongoose User schema & model
│   ├── routes/
│   │   ├── authRoutes.js                 # /api/auth routes
│   │   ├── oauthRoutes.js                # /api/oauth routes
│   │   └── productRoutes.js              # /api/products routes
│   ├── seed/
│   │   ├── sampleProducts.js             # Initial sample hardware catalog
│   │   └── seedProducts.js               # Standalone database seeding script
│   ├── DzTech_Postman_Collection.json    # Importable Postman v2.1 collection
│   ├── DzTech_ThunderClient_Collection.json # Importable Thunder Client collection
│   ├── server.js                         # Express server entry point
│   ├── start-all.js                      # Concurrent launcher (Backend + Vite Frontend)
│   └── test-api.js                       # Automated 15-check API verification suite
├── src/
│   ├── components/
│   │   ├── AuthModal.jsx                 # Login & Registration modal (JWT auth)
│   │   ├── Cart.jsx                      # Redux-powered shopping cart
│   │   ├── Navbar.jsx                    # Navigation, cart badge, user menu & theme toggle
│   │   ├── ProductCard.jsx               # Product display card
│   │   ├── ProductFormModal.jsx          # Create (POST) & Edit (PUT) product modal
│   │   └── ProductList.jsx               # Live catalog, loading/error states & CRUD UI
│   ├── redux/
│   │   ├── actions.js                    # Cart action creators
│   │   ├── reducer.js                    # Cart reducer with localStorage persistence
│   │   └── store.js                      # Redux store configuration
│   ├── services/
│   │   └── api.js                        # Centralized REST API client with JWT & error handling
│   ├── App.jsx                           # Root component with JWT session verification
│   └── App.css                           # Application styles
├── deliverables/                         # Postman / Thunder Client test screenshots & PDF
├── docker-compose.yml                    # Local MongoDB 7 container definition
├── .env.example                          # Environment variable template
├── package.json                          # Unified scripts and dependencies
└── vercel.json                           # Full-stack deployment config
```

---

## 5. Database Models

### Product Model (`backend/models/Product.js`)
Represents a product stored in MongoDB:
- `name` (`String`, required): Product name.
- `description` (`String`, required): Detailed product overview.
- `price` (`Number`, required, `min: 0`): Product price in DZD.
- `category` (`String`, required): Hardware category (`Laptops`, `Monitors`, `Peripherals`, `Audio`, `Components`).
- `imageUrl` (`String`, required): URL of the product image.
- `stock` (`Number`, required, `min: 0`, default `10`): Available quantity in stock.
- `specs` (`String`, optional): Hardware specification summary.
- `originalPrice` (`Number`, optional): Previous price for discount calculation.
- `timestamps`: Automatic `createdAt` and `updatedAt` fields.

### User Model (`backend/models/User.js`)
Represents a registered user stored in MongoDB:
- `name` (`String`, required): Full name of the user.
- `email` (`String`, required, `unique`, lowercase): Validated unique email address.
- `passwordHash` (`String`, required): `bcryptjs` salted hash of the user's password (stripped from JSON responses).
- `timestamps`: Automatic `createdAt` and `updatedAt` fields.

---

## 6. API Endpoints and Access Requirements

### Health & Authentication Endpoints

| Method | Endpoint | Purpose | Access | Rate Limit |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Check API and MongoDB connection status | Public | 100 req / 15 min |
| `POST` | `/api/auth/register` | Register a new user account and return a JWT | Public | 100 req / 15 min |
| `POST` | `/api/auth/login` | Authenticate user and return a JWT | Public | **5 req / 15 min per IP** |
| `GET` | `/api/auth/me` | Verify token and return current user profile | **JWT Required** | 100 req / 15 min |

### Product CRUD Endpoints

| Method | Endpoint | Purpose | Access | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Retrieve all products (optional `?category=`) | Public | `200 OK` |
| `GET` | `/api/products/:id` | Retrieve a single product by MongoDB ObjectId | Public | `200 OK`, `400`, `404` |
| `POST` | `/api/products` | Create a new product | **JWT Required** | `201 Created`, `400`, `401` |
| `PUT` | `/api/products/:id` | Update an existing product | **JWT Required** | `200 OK`, `400`, `401`, `404` |
| `DELETE` | `/api/products/:id` | Delete a product | **JWT Required** | `200 OK`, `400`, `401`, `404` |

### OAuth 2.0 / OpenID Connect Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/.well-known/openid-configuration` | OpenID Connect Discovery metadata |
| `GET / POST` | `/api/oauth/authorize` | OAuth 2.0 Authorization Endpoint (Authorization Code + PKCE `S256`) |
| `POST` | `/api/oauth/token` | OAuth 2.0 Token Endpoint |
| `GET` | `/api/oauth/userinfo` | OpenID Connect UserInfo Endpoint (`Bearer <ACCESS_TOKEN>`) |

---

## 7. JWT Authentication Mechanism

1. **Registration (`POST /api/auth/register`):**
   - Validates `name`, `email`, and `password` (minimum 6 characters), rejects duplicate emails with `409 Conflict`, hashes the password using `bcryptjs` (10 salt rounds), stores the user in MongoDB, and returns a signed JWT (`expiresIn: '24h'`).
2. **Login (`POST /api/auth/login`):**
   - Looks up the user by email, compares the submitted password against `passwordHash` via `bcrypt.compare()`, and returns `{ token, user }` signed with `process.env.JWT_SECRET`.
3. **Frontend Token Storage & Verification (`src/App.jsx`, `src/services/api.js`):**
   - On successful login or registration via `AuthModal`, the frontend stores the JWT in `localStorage` (`dztech_auth_token`) and attaches it automatically to protected requests via:
     ```http
     Authorization: Bearer <JWT_TOKEN>
     ```
   - On page reload, `App.jsx` calls `GET /api/auth/me` to verify that any persisted JWT is still valid. If a token is expired or invalid (`401 Unauthorized`), the frontend clears the session and notifies the user to sign in again.
4. **Backend Route Protection (`backend/middleware/auth.js`):**
   - `authenticateToken` extracts the Bearer token, verifies its signature and expiration with `jwt.verify()`, attaches `req.user`, and forwards the request to the controller. Missing or invalid tokens are rejected with `401 Unauthorized`.

---

## 8. Configuring MongoDB and Environment Variables

Copy `.env.example` to `.env` in the project root:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/dztech_ecommerce
JWT_SECRET=replace_with_a_strong_secret_key
# Optional: override frontend API URL (defaults to http://localhost:3000/api in dev)
# VITE_API_URL=http://localhost:3000/api
```

### Database Options
1. **Local MongoDB via Docker Compose (Recommended):**
   ```bash
   docker compose up -d
   ```
   Starts MongoDB 7 on `mongodb://127.0.0.1:27017/dztech_ecommerce` with a persistent volume.
2. **Local MongoDB Community Server:**
   Start your local `mongod` service and keep `MONGODB_URI=mongodb://127.0.0.1:27017/dztech_ecommerce`.
3. **MongoDB Atlas (Cloud):**
   Replace `MONGODB_URI` in `.env` with your Atlas connection string:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/dztech_ecommerce?retryWrites=true&w=majority
   ```

> **Note:** On first connection to an empty database, `backend/config/db.js` automatically seeds the initial 8 sample products. If MongoDB is temporarily unreachable, the backend gracefully activates a Mongoose-validated local persistence store (`backend/data/local_store.json`) so development and testing remain uninterrupted.

---

## 9. Installing Dependencies and Running the Project

### 1. Install Dependencies
```bash
npm install
```

### 2. Start MongoDB (if using Docker Compose)
```bash
docker compose up -d
```

### 3. Seed Sample Products (Optional — auto-seeds on first startup)
```bash
npm run seed
```

### 4. Run Both Backend and Frontend Together (Single Terminal)
```bash
npm run dev:full
```
- **Express REST API:** `http://localhost:3000`
- **React Frontend:** `http://localhost:5173`

### 5. Or Run Backend and Frontend in Separate Terminals
```bash
# Terminal 1 — Start Express REST API on http://localhost:3000
npm run server

# Terminal 2 — Start React Frontend on http://localhost:5173
npm run dev
```

### 6. Verify & Test
```bash
# Run automated 15-check REST API & Auth test suite
npm run test:api

# Lint & build the React frontend
npm run lint
npm run build
```
- **Postman Collection:** Import `backend/DzTech_Postman_Collection.json`.
- **Thunder Client Collection:** Import `backend/DzTech_ThunderClient_Collection.json`.
