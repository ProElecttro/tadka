# Tadka public demo

Open [Tadka](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/) to test ordering without a login. Use the sample checkout details and open [the kitchen](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/kitchen) in the same browser to simulate delivery. No money changes hands and no courier is contacted.

The Worker serves the React storefront and uses D1 for orders. Guests keep a random browser key in local storage. The API uses its SHA-256 digest to scope every order lookup and status change. Clearing browser storage removes guest access to previous orders. Existing authenticated records remain separate. The site stores submitted checkout details, so use fictional information.

Use Node 22.13 or newer. Run `npm ci`, `npm run build`, `npm test` and `npm run dev` for a loopback preview with a disposable SQLite database. In a second terminal run `npx playwright install chromium` and `node phone-check.js` to check mobile ordering and isolation between browsers. Only the compiled Worker is deployed. Generate new D1 migrations with `npm run db:generate` after schema changes.

## Plan, shop and cook

Open **Plan with AI** and try “Pav Bhaji for one, I have 10 g butter”. The kit supplies 5 g of the required 15 g. The planner ranks the existing eight kits locally and searches combinations that fit time, diner count and budget. No external AI key or prompt storage is required. Prices and remaining quantities are recalculated by the Worker. Review allergens and ingredient choices manually.

Use **Copy menu link** to share the kit selection including pantry amounts, or **Shopping list & cooking** in the cart to shop without checking out. Cook mode uses browser speech synthesis if available. Keep the drawer open for the timer.
