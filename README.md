# rombong-web

Web app for **Rombong**, in Vue 3. One app with two faces:

- **Toko** for customers: catalog, product page, cart, *Beli sekarang*, checkout with a saved address and shipping fee, payment by VA or QRIS (simulated), order tracking, and addresses picked on a map.
- **Panel admin** for the seller (role `admin`): daily summary, orders to process and ship with a tracking number, products and stock, categories.

It talks to [rombong-api](https://github.com/aulansah/rombong-api), the same backend as the Flutter app [rombong-app](https://github.com/aulansah/rombong-app). An account works in both.

| Toko | Checkout | Alamat di peta |
| --- | --- | --- |
| ![Katalog](docs/screenshots/katalog.jpg) | ![Checkout](docs/screenshots/checkout.jpg) | ![Alamat](docs/screenshots/alamat-peta.jpg) |

| Bayar VA | Bayar QRIS | Lacak pesanan |
| --- | --- | --- |
| ![VA](docs/screenshots/bayar-va.jpg) | ![QRIS](docs/screenshots/bayar-qris.jpg) | ![Lacak](docs/screenshots/lacak-pesanan.jpg) |

| Admin: ringkasan | Admin: pesanan |
| --- | --- |
| ![Ringkasan](docs/screenshots/admin-ringkasan.jpg) | ![Pesanan](docs/screenshots/admin-pesanan.jpg) |

## Run it

You need Node 20+ and a running rombong-api (with migration 000005 or later for addresses and shipping).

```bash
# 1. Backend, in the rombong-api folder
docker compose up --build -d

# 2. Web, in this folder
npm install
npm run dev          # http://localhost:5173
```

Sign in as admin with `admin@example.com` / `Admin12345`, or register a customer account.

The API address defaults to `http://localhost:8080/api/v1`. To point elsewhere, copy `.env.example` to `.env` and set `VITE_API_BASE_URL`. The API must allow the web origin in `CORS_ALLOW_ORIGINS` (it allows `http://localhost:5173` by default).

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` | Type-check `.ts` and `.vue` files |
| `npm run build` | Type-check, then build to `dist/` |

## How it is built

| Part | Choice |
| --- | --- |
| Framework | Vue 3 (`<script setup>`, TypeScript), Vite |
| State | Pinia: `auth` (user, role) and `cart` |
| Routing | vue-router; `meta.auth` and `meta.admin` guard pages, admin lands on `/admin` |
| HTTP | Small `fetch` wrapper in `src/api/client.ts` |
| Maps | Leaflet with OpenStreetMap tiles, Nominatim for place search. Free, no API key |
| QR | `qrcode` draws the QRIS / GoPay payload |
| Style | Plain CSS with the Rombong tokens (same names and values as the Figma file and the Flutter theme), Plus Jakarta Sans |

Things worth noting:

- **One token refresh for many requests.** When several requests get 401 at once, they wait on a single `/auth/refresh` call and then retry. The backend rotates refresh tokens and treats a reused one as theft, so refreshing twice would log the user out.
- **Payments don't double.** Each order's payment attempt has an `Idempotency-Key` saved in `localStorage` before the request goes out. Reloading the payment page replays the same key and gets the same VA number back. *Ganti metode* fails the old payment and starts a new key.
- **Shipping is computed by the server.** The page asks `GET /addresses/:id/shipping` for distance and fee; the order stores a snapshot of the address so later edits don't change old orders.
- **Admin and customer share the order page.** The same view shows *Bayar* and *Pesanan sudah diterima* to the buyer, and *Proses* and *Kirim + resi* to the admin.

```
src/
├── api/           client.ts (fetch + refresh), index.ts (endpoints), types.ts
├── stores/        auth, cart
├── layouts/       ShopLayout (header), AdminLayout (sidebar)
├── views/
│   ├── shop/      Catalog, Product, Cart, Checkout, Payment, Orders, OrderDetail, Addresses
│   └── admin/     Dashboard, Orders, Products, Categories
├── components/    LeafletMap, ModalDialog, StatusChip, QtyStepper, ProductCard, ...
└── utils/         format (Rupiah, labels), idempotency, address validation, toast
```

Payments are simulated: *Saya sudah bayar* calls the API's simulate endpoint, and no money moves. When the API runs with a Midtrans sandbox key, the payment page shows a link to the Midtrans page instead.
