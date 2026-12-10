# Campus Food Court (multi-college)

Order food ahead, pay (mock gateway), get an estimated-time timer, and collect only after the food court staff confirms the order is ready.

- `backend/`  Node, Express, MongoDB (Mongoose), Socket.IO, JWT
- `frontend/` React (Vite), Tailwind, Recharts

Roles: **admin** (registers the college, staff, reports, settings), **staff** (orders, stock, menu), **faculty**, **student**.
Students and faculty sign up with a college email; the domain decides the role.

## Run locally

1. Backend
   ```
   cd backend
   cp .env.example .env     # fill MONGODB_URI and JWT_SECRET (Cloudinary optional locally)
   npm install
   npm run dev
   ```
2. Frontend (new terminal)
   ```
   cd frontend
   cp .env.example .env     # VITE_API_URL=http://localhost:5000
   npm install
   npm run dev
   ```
3. Open http://localhost:5173 and click "Register your college".

## Deploy

See the step-by-step guide given in chat (Atlas -> Cloudinary -> GitHub -> Render -> Vercel).
Short version:
- Render web service: root `backend`, build `npm install`, start `npm start`, health check `/api/health`
- Vercel project: root `frontend`, env `VITE_API_URL=<your Render URL>`
- Render env `CLIENT_URL=<your Vercel URL>` (no trailing slash)

## Known limits

- Email ownership is not verified at signup (domain rule only). Anyone can create an account with any address on a registered domain. Add an email OTP step before real use.
- College domains are first-come-first-served at registration, with no DNS/ownership check.
- Payment is a mock gateway. Do not use for real money.
- Render free instances sleep when idle (first request can take 30-60 s) and block outbound SMTP, so password-reset email uses Brevo's HTTP API (or prints the link in logs if not configured).
- Power BI is mocked with in-app charts.
