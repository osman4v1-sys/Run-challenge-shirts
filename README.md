# The RUN Challenge — Shirt Pre-Order App

A responsive, full-stack single-page pre-order web app for the official Challenge shirt.
**No payment processing anywhere** — checkout is a reservation/order submission form only.

- Storefront: `/` — product showcase, size chart, 3-tier order form
- Admin dashboard: `/admin` — filterable orders table for Mary (password-protected)
- Database: SQLite (`preorders.db`, auto-created on first run)
- Stack: Node.js + Express + better-sqlite3, vanilla HTML/CSS/JS front end (no build step)

---

## 1. Quick start (local)

```bash
npm install
npm start
```

Open http://localhost:3000 — storefront
Open http://localhost:3000/admin — Mary's dashboard

> Requires Node.js 18+. The database file `preorders.db` is created automatically.

## 2. Deploy (get a public URL for the raiselysite button)

Any Node host works. Easiest options:

| Host | Steps |
|---|---|
| **Render** (free tier) | New → Web Service → connect repo → Build `npm install` → Start `npm start` → copy the `https://…onrender.com` URL |
| **Railway / Fly.io / DigitalOcean App Platform** | Same pattern: build `npm install`, start `npm start` |
| **VPS** | `git clone`, `npm install`, run behind nginx with `PORT=3000` |

Then paste the published URL into the button on https://the-run-challenge.raiselysite.com.
No custom domain is required (add one later in your host's settings if you want).

Set a strong `adminPassword` in `config.js` (and ideally host-level HTTPS) before going live.

---

## 3. Where to edit everything (`config.js` at the project root)

One file controls the whole site — **no code changes needed** for any of these:

| # | What | Where in `config.js` |
|---|---|---|
| 1 | **Real shirt photos** (after the Dec 15 & 17 shoots) | `products.mens.image` and `products.womens.image` — paste image URLs, or put files in `public/images/` and use `/images/shirt-mens.jpg` |
| 2 | **Jayme's final copy, pre-order deadline & shipping dates** | `hero.titleA`, `hero.subtitle`, `hero.deadlineLine`, `hero.shippingLine` |
| 3 | **Company list** (name, address, phone — used by the searchable dropdown + auto-fill) | `companies: [ … ]` |
| 4 | **Pickup point locations + schedule notes** | `pickupPoints: [ … ]` |
| 5 | **Contact mailto email** and **Mary's admin password** | `contactEmail` and `adminPassword` (⚠️ change the password before launch!) |

Also editable there: product names/sizes, size chart numbers, bulk-order message text, event URL.

**Special order links** (share with teams/companies — no extra setup):
- `https://your-app-url.com/` → Individual mode
- `https://your-app-url.com/?mode=team` → Team mode auto-unlocked (Team Name field, bulk lines)
- `https://your-app-url.com/?mode=company` → Company mode auto-unlocked (company dropdown + fields, bulk lines)

---

## 4. Feature checklist (mapped to the brief)

- ✅ Single landing page; all header/footer nav (Home / About / Contact / logo) → the-run-challenge.raiselysite.com
- ✅ Hero banner with editable deadline + shipping date copy ("Pre-Order Now" CTA)
- ✅ Men's & Women's shirt cards with placeholder images (swap in shoot photos later)
- ✅ Size selectors (Women's XS–XXL, Men's XS–3XL) + interactive Size Chart modal
- ✅ **No credit card / payment code exists in the project**
- ✅ 3-tier Customer Type flow (selector tabs + `?mode=` URL params), mailto callouts for bulk links
- ✅ Required fields: Full Name, Email, Gender & Size + Quantity (multi-line), searchable Company
  dropdown with auto-filled Address & Phone, Pickup/Delivery dropdown with schedule notes, terms checkbox
- ✅ Submission saves to the database and shows a confirmation with an Order ID (`RUN-2027-0001` style)
- ✅ `/admin` password-protected; filters: Customer Type, Company, Pickup Point, Size, Status + free-text search
- ✅ One-click Mark as Fulfilled / Back to Pending toggle
- ✅ Download Excel/CSV report (opens cleanly in Excel, includes BOM)
- ✅ README + centralized `config.js`

## 5. API summary (for developers)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/login` | — | `{ password }` → `{ token }` |
| POST | `/api/orders` | — | Create reservation order |
| GET | `/api/orders` | Bearer | List orders (`?customer_type=&company=&pickup_point=&size=&status=&q=`) |
| PATCH | `/api/orders/:id/status` | Bearer | `{ status: "pending" \| "fulfilled" }` |
| GET | `/api/orders/export.csv` | Bearer | Full CSV export |

## 6. Project structure

```
run-challenge-preorder/
├── config.js          # ⭐ EDIT THIS FILE — copy, images, companies, pickup points, password
├── server.js          # Express + SQLite server (orders, auth, CSV)
├── package.json
├── public/
│   ├── index.html     # Storefront
│   ├── app.js         # Order form logic (modes, lines, dropdowns, validation)
│   ├── admin.html     # Mary's dashboard
│   ├── admin.js       # Dashboard logic (filters, toggle, export)
│   └── styles.css     # All styling (RUN branding: ink navy / coral / sun yellow)
└── preorders.db       # Auto-created SQLite database
```
