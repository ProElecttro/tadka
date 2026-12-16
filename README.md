# Tadka · Indian meal kits

Cooking Kadhai Paneer for two? Tadka portions 160 g of paneer and 8 g of kadhai masala. Add a third diner and the kit updates to 240 g and 12 g. Each of the eight vegetarian kits scales from one to eight people. Leave out ingredients you have at home and the price and packing list update together.

[Try Tadka without signing in](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/) · [Phone preview](docs/phone.png) · [Original prompts](PROMPTS.md) · [Contributions and timeline](BUILD.md) · [Portion research](PORTIONS.md)

![Tadka desktop menu with serving controls and four Indian dishes](docs/storefront.png)

## Try an order simulation

[Choose a fictional customer](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/simulate) and run an order through UPI approval or decline, packing, delivery, cancellation or refund. [View the simulated queue](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/admin?simulations=1) with the site owner account. The simulator works in test mode without Razorpay credentials.

## Orders and payments

[Open the owner dashboard](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/admin) and sign in with the site owner account to view orders from every customer. The public storefront defaults to test checkout. The hosted version supports Razorpay online payments including UPI and manual cash collection. [Merchant setup, security and operating instructions](site/README.md) cover keys, payment verification, the explicit live switch and order management.

## Plan tonight’s meal

Open **Plan with AI**. Try “Pav Bhaji for one, I have 10 g butter” or “3 meals for two under ₹500”. The first gives you 5 g of butter to buy, with 10 g supplied from home. The second checks distinct combinations against a total that includes packing and delivery.

- A small softmax classifier trains in your browser on menu descriptions and curated English and Hinglish examples. It ranks the eight existing dishes using words and character trigrams. It cannot generate arbitrary recipes or verify dietary restrictions. Review the allergen notes before cooking.
- The planner parses common prompts and accepts explicit controls for 1–8 people, 1–5 different meals, total rupees and minutes per dish. Review the interpreted settings. Pantry amounts are allocated once per plan. Additional plans and existing cart items have separate allocations.
- For a single kit, use **Have a partial amount?**. A fixed pantry amount stays constant as servings change. Unchecking an item supplies the full amount for any serving size. The server prices each remaining ingredient proportionally, rounded to the nearest rupee with a ₹1 minimum per packed item.
- **Copy menu link** shares dishes, servings, skipped items and pantry amounts in the URL fragment. Anyone with the link can see those choices. Order history, checkout details and guest keys stay out of the link. The recipient reviews the kits before adding them.
- **Shopping list & cooking** in the cart combines matching ingredients, saves ticks in this browser for the same cart and supports copying or sharing the list. Tap a dish to follow scaled steps with optional browser voice playback and a timer. Keep cook mode open while timing. No checkout is required.

Run `node tests/planner-browser.js` from the repository root with the [hosted preview](site/README.md) running on port 5186. This exercises sharing to another browser, partial amounts through packing, checklist persistence and step-by-step cooking.

## Campaign posters

[![Three Tadka posters for Kadhai Paneer, Pav Bhaji and Veg Biryani](campaign/posters-preview.png)](campaign/)

[Browse the posters and Stories](campaign/) · [Printable PDF](campaign/Tadka-posters.pdf) · [Download the full pack](https://github.com/ProElecttro/tadka/raw/refs/heads/main/campaign/Tadka-poster-pack.zip)

## Who built it

**[@ProElecttro](https://github.com/ProElecttro)** proposed the meal-kit service, defined the serving-size and masala requirements, suggested the first dishes and prioritised phone testing. **OpenAI Codex** researched portions, designed and implemented the storefront and kitchen dashboard, tested the ordering flow and deployed the demo.

**About 24 minutes elapsed** from creating the project folder to the first successful deployment, including about 4½ minutes preparing and publishing the hosted version. The [build notes](BUILD.md) explain the estimate.

## What runs where

| Version | Storefront and backend | Order access |
| --- | --- | --- |
| [Local app](client/) | React, Vite, Node.js and SQLite | Guest browser and a private kitchen link |
| [Hosted app](site/) | React, Cloudflare Worker and D1 on ChatGPT Sites | Guest checkout and owner-only admin dashboard |

The local SQLite version simulates cash on delivery. The hosted Worker is the deployment target for payments and the dashboard. Use sample details in test mode. Delivery is manually managed.

## Start locally

Use Node.js 22.13+ with npm. From the `tadka` directory run

```sh
npm ci
npm run dev
```

Open [Tadka](http://localhost:5173). To serve a production build locally, use `npm run build` and then `npm start` instead of the dev server. Both modes support `PORT` and `HOST` and default to port 5173 on loopback. Restart the server after changing shared menu data or backend code.

For a physical phone on a trusted Wi-Fi network, build the app and use `HOST=0.0.0.0 PORT=5174 npm start`. Visit the computer’s LAN IP on port 5174. This exposes a local HTTP demo to other devices on that network. Use sample data only and keep the kitchen link on your computer.

## Try a local order

1. Set the menu to two people. Open Kadhai Paneer and increase it to three. Paneer goes from 160 g to 240 g. All other ingredients, including 8 g to 12 g of kadhai masala, scale with it.
2. Uncheck salt if it is already in the cupboard. The three-person kit falls from ₹300 to ₹297. The recipe still tells you to season the dish. An unchecked item is supplied at home.
3. Add the kit to your cart. Other kits can use different serving sizes. Checkout accepts a sample name, a ten-digit Indian mobile number and a street in one of five demo Bengaluru areas. Choose **Place demo order**.
4. The receipt icon opens order history for this browser. Open an order to see its status or cooking steps. Customers can cancel until packing starts.

## Local kitchen

With the server running, run `npm run kitchen` in another terminal in this folder. Open the printed private link in a **new tab**. Generating a new link revokes the old one. Anyone with the current link can view the demo addresses and update orders. The website removes the key from the address bar and keeps it in tab session storage. If you set a custom port or database, use the same settings in both terminals.

Select an order for its printable packing list. Each kit shows the exact items to pack, plus a separate list of exclusions. Use **Start packing**, **Mark out for delivery** and **Mark delivered**. Open customer tracking and the kitchen refresh every five seconds. Status changes happen only when an operator advances the order.

The optional command line interface supports `npm run orders`, `npm run orders -- show ID` and `npm run orders -- advance ID`.

## Menu and assumptions

See [Portions and sources](PORTIONS.md) for all eight dishes with quantities for one, two and three people and links to recipes and restaurant menus. [Image notes](IMAGES.md) include the prompts and asset paths.

- `client/src/menu.js` holds ingredient amounts, demo prices, preparation steps, allergens, delivery areas and shared price calculations. Each ingredient tuple contains a name, an amount per diner, rupees per diner and an optional unit that defaults to grams.
- Prices are illustrative. The model adds ₹15 per kit for packing and ₹29 delivery per order below ₹499. The server recalculates prices, validates quantities and stores a snapshot of the packing list. Cooking instructions use the current menu.
- `client/src/main.jsx` handles shopping, recipe views, guest checkout and tracking. `client/src/Kitchen.jsx` handles the operator queue. `server.js` exposes the same-origin JSON API. `store.js` owns SQLite and order transitions.
- Carts, favourite kits, diner count and area stay in browser storage. A 30-day HTTP-only cookie identifies the guest. Clearing the cookie loses access to their history. Order addresses persist in the local unencrypted SQLite database at `data/orders.sqlite` or `TADKA_DB`. No real phone verification or personal account recovery is provided.
- Before taking real orders, validate weights and allergens with the kitchen and suppliers, replace sample pricing and service areas, add staff and customer authentication, retention controls, production hosting with HTTPS, stock checks, delivery dispatch and payment reconciliation.

## Verification

```sh
npm test
npx playwright install chromium
npm run test:browser
```

Unit tests cover pack scaling, rejected inputs, bill calculations, privacy, duplicate submissions, cancellation, operator access and status transitions. Browser tests build the app, start a temporary server on port 5199 and exercise guest and kitchen flows with a disposable database. For screenshots at six viewport widths, start the site on port 5173 and run `node tests/layout.js`. Screenshots go to `/tmp/tadka*.png`.

## Public phone demo

Open [Tadka](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/) or scan the QR code below. No ChatGPT login is required. Choose a kit, change the number of diners and place a demo order with the prefilled sample details. Please keep real phone numbers and home addresses out of the demo.

[![Scan to open Tadka on your phone](tadka-phone.png)](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/)

The hosted app lives in [site/](site/). The former kitchen URL now requires owner access. Guest orders are scoped to the browser that placed them. Clearing site storage removes guest access. Only the hosted app has Razorpay and live mode. The separate local demonstration uses its own database.
