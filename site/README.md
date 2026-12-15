# Tadka public demo

Open [Tadka](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/) to test ordering without a login. Use the sample checkout details and open [the kitchen](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/kitchen) in the same browser to simulate delivery. No money changes hands and no courier is contacted.

The Worker serves the React storefront and uses D1 for orders. Guests keep a random browser key in local storage. The API uses its SHA-256 digest to scope every order lookup and status change. Clearing browser storage removes guest access to previous orders. Existing authenticated records remain separate. The site stores submitted checkout details, so use fictional information.

Use Node 22.13 or newer. Run `npm ci`, `npm run build`, `npm test` and `npm run dev` for a loopback preview with a disposable SQLite database. In a second terminal run `npx playwright install chromium` and `node phone-check.js` to check mobile ordering and isolation between browsers. Only the compiled Worker is deployed. Generate new D1 migrations with `npm run db:generate` after schema changes.
