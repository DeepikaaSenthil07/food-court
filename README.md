<div align="center">

# 🍽️ Campus Food Court

### Order ahead. Skip the queue. Collect on time.

A real-time, multi-college food ordering platform where students and faculty order from their seat,
and the food court in-charge confirms every order before pick-up.

![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-010101?style=for-the-badge&logo=socket.io&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)

**[🚀 Live Demo](YOUR_VERCEL_LINK)** · **[✨ Features](#-features)** · **[🧱 Architecture](#-architecture)** · **[⚡ Quick Start](#-quick-start)** · **[☁️ Deploy](#-deployment)**

</div>

---

## 💡 The Problem

During lunch and break hours, college food courts turn chaotic: long queues at the order counter, a second crowd at the collection area, and no idea when the food will actually be ready.

## ✅ The Solution

Campus Food Court moves the queue onto the phone.

1. **Order** from the menu, with live stock, add-ons and veg / non-veg filters.
2. **Pay** online (dine-in or parcel).
3. **Get an estimated timer** based on how busy the kitchen is.
4. **Staff confirm** when the food is truly ready (a human in the loop, so no false alarms).
5. **Walk in, collect, leave.** No fuss, no confusion.

One platform serves **any college**. Each college registers once and gets its own isolated menu, staff and users.

---

## ✨ Features

### 🎓 Students & Faculty
| | |
|---|---|
| 🔎 **Search, filter, sort** | By category, veg / non-veg, price or name |
| 🛒 **Swiggy-style cart** | Increment / decrement, add-ons, quantity capped at live stock |
| 🌫️ **Live availability** | Sold-out items fade out instantly; no refresh needed |
| 📦 **Dine-in or parcel** | Chosen at checkout and shown to staff |
| ⏱️ **Pick-up timer** | Countdown after payment; becomes "waiting for confirmation" at zero |
| 🔔 **Real-time alerts** | In-app toasts and optional browser notifications |
| 🧾 **Order history & profile** | Every past order with timestamp and status |
| ⭐ **Feedback** | Rate and comment after collecting |

### 👨‍🍳 Food Court Staff
| | |
|---|---|
| 📥 **Live order queue** | New → Preparing → Ready, with a red badge and sound for new orders |
| ✅ **Human-in-the-loop confirmation** | Orders whose timer ended are highlighted so staff verify before marking **Ready** |
| 📦 **Stock control** | `+ / −` counters and an availability toggle, synced to every student instantly |
| 🍛 **Menu editor** | Images (Cloudinary), veg / non-veg, categories, add-ons |
| ↩️ **Cancel and refund** | Stock is restored automatically |

### 🧑‍💼 College Admin
| | |
|---|---|
| 🏫 **College onboarding** | Register once, with student and faculty email domains and prep-time settings |
| 👥 **Staff management** | Create and remove food-court staff accounts |
| 📊 **Analytics dashboard** | Revenue, orders per day, peak hours, top items, veg split, adoption |
| 🔍 **Transactions table** | Search, sort, filter and paginate every order |
| 💬 **Feedback reports** | Positive vs negative breakdown with ratings |

### 🎨 Extras
Dark / light theme · fully responsive · colored status badges · toast notifications · logout on every role · password reset by email

---

## 🧱 Architecture

```mermaid
flowchart LR
    subgraph Client["React + Vite + Tailwind (Vercel)"]
        S[Student / Faculty]
        T[Staff]
        A[Admin]
    end
    subgraph Server["Node + Express (Render)"]
        API[REST API + JWT]
        WS[Socket.IO rooms per college]
    end
    DB[(MongoDB Atlas)]
    IMG[(Cloudinary)]

    S & T & A <-->|HTTPS| API
    S & T & A <-->|WebSocket| WS
    API <--> DB
    API --> IMG
    WS --- API
```

### Order lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending: Payment succeeds
    Pending --> Preparing: Staff starts
    Preparing --> Ready: Staff confirms
    Ready --> Collected: Handed over
    Pending --> Cancelled: Staff cancels (refund and restock)
    Preparing --> Cancelled
    Ready --> Cancelled
    Collected --> [*]
    Cancelled --> [*]
```

### Design decisions worth noting

- **Multi-tenancy:** every document carries a `collegeId`, so a single database serves many colleges with fully separated data. Socket.IO rooms are scoped per college.
- **Role from email domain:** `name@student.college.edu` becomes a student, `name@college.edu` becomes faculty. Staff and admin accounts are created by the college admin.
- **No overselling:** stock is reserved with an atomic `findOneAndUpdate({ stock: { $gte: qty } })` and released automatically if payment fails.
- **Server-side pricing:** prices and add-ons are always recomputed on the server; the client is never trusted.
- **Safe status changes:** order transitions are atomic, so a double click or two staff members cannot apply the same change twice.
- **Estimated time:** `base + (items already queued + items in this order) × per-item time`, configurable per college and capped at 60 minutes.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Tailwind CSS, Recharts, Axios, Lucide |
| Backend | Node.js, Express, Mongoose, JWT, bcrypt, Helmet, rate limiting |
| Real-time | Socket.IO |
| Database | MongoDB Atlas |
| Media | Cloudinary |
| Email | Brevo HTTP API (or SMTP) |
| Hosting | Vercel (frontend), Render (backend) |

---

## 📁 Project Structure

```
food-court/
├── backend/
│   ├── server.js            # Express + Socket.IO bootstrap
│   ├── models/              # College, User, MenuItem, Order, Payment, Feedback
│   ├── routes/              # auth, colleges, staff, menu, orders, feedback, reports, upload
│   ├── middleware/          # JWT auth + role guard
│   └── utils/               # sockets, mailer, tokens
└── frontend/
    └── src/
        ├── context/         # Auth, Cart, Menu, Theme, StaffOrders (live sync)
        ├── components/      # Navbar, MenuCard, shared UI
        └── pages/           # Student, Staff and Admin screens
```
---

## 🧪 Try It in 2 Minutes

1. **Register your college** with domains such as `student.demo.edu` and `demo.edu`.
2. As admin, **create a staff account** and add a few menu items.
3. In a second window, **sign up** as `test@student.demo.edu` and place an order.
4. As staff, watch it appear live, then **Start preparing → Confirm ready**.
5. Set an item's stock to `0` and watch it fade on the student screen instantly.

---

## ⚠️ Known Limitations

- **Mock payment gateway.** No real money moves, so do not use it for real payments. Razorpay test mode is the natural next step.
- **Email ownership is not verified** at signup (domain rule only). Add an email OTP before production use.
- **College domains** are first-come-first-served, with no DNS ownership check.
- **Power BI is mocked** with in-app Recharts dashboards, since a live embed needs a Microsoft licence.

## 🗺️ Roadmap

- [ ] Razorpay integration (test → live)
- [ ] Email OTP verification at signup
- [ ] Web push notifications and SMS alerts
- [ ] Pre-order scheduling for a chosen break slot
- [ ] CSV roster upload as a stricter access mode
- [ ] Automated tests (Jest and Playwright)

---

<div align="center">

**Built by [Deepikaa Senthil](https://github.com/DeepikaaSenthil07)**

If this helped, consider giving it a ⭐

</div>
