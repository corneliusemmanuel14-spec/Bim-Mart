# BIMMART Obaile, Akure

Node.js + Express + MySQL storefront with an admin dashboard. Blue and white theme.

## Run it
1. Install Node.js 18+ and MySQL 8.
2. `cd bim` then `npm install`
3. Edit `.env` (MySQL user/password, JWT_SECRET, admin email/password).
4. `npm run init-db`  (creates the database, tables, admin account, 40 sample products)
5. `npm start` and open http://localhost:3000

Admin: http://localhost:3000/admin/login.html (use ADMIN_EMAIL / ADMIN_PASSWORD from `.env`). Change the password before going live.

## Opening in VS Code
- Best way: run `npm start`, then open http://localhost:3000 in the browser.
- Live Server also works now (all links are relative, and pages call the API at http://localhost:3000), but `npm start` must be running for products, orders and admin.

## Pages (39 besides the home page)
about, our-team, services, delivery, bulk-orders, gift-hampers, suppliers, sustainability, news, careers, media, promotions, rewards,
products, product (detail), cart, track-order, 8 aisle pages (aisle-*.html), recipes + 6 recipe pages, store-locator, contact, faq,
returns, privacy, terms, 404. The menu and footer (public/js/app.js) link to all of them.
Page text is placeholder copy written by me: please check it with the owner (hours, policies, rewards details, delivery areas and fees).

## Where to change things
- Static page text: the .html files in `public/`. Hero photos: `SLIDES` array in `public/index.html`; drop images into `public/images/`.
- WhatsApp number, address, hours: `CONFIG` at the top of `public/js/app.js`. The exact street address of BIMMART Obaile could not be verified online: please add it.
- Products, prices, stock, photos, orders, messages, categories, password: admin dashboard.
- Intro animation (8s, ~660 items ringing "Welcome to BIM"): script at top of `public/index.html`. It plays once per browser session.
- Store photos are cropped from the screenshot you supplied. Replace with real photos when the owner sends them.

## Deploying on Render
See the steps in the chat. Short version: push this folder to GitHub, create a Render Web Service (build `npm install`, start `npm start`),
use a MySQL-compatible database with SSL (for example TiDB Cloud Starter), set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL=true,
JWT_SECRET and ADMIN_EMAIL/ADMIN_PASSWORD, and run `npm run init-db` once from your computer with the same values in `.env`.
Note: on Render's free plan, photos uploaded in the admin disappear on every restart or redeploy.
