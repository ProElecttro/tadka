# Tadka private test deployment

The React app and Worker are packaged into a single module with embedded assets. D1 stores test orders per signed-in ChatGPT account. Both / and /kitchen use that identity, so testers can only manage their own orders. The app never charges a card or contacts a courier.

Use Node 22.13 or newer. Run npm ci, npm run build, npm test and npm run dev for a local preview on loopback. The local preview uses a sample identity and a disposable SQLite database. Only the compiled Worker is deployed. Generate new D1 migrations with npm run db:generate after schema changes.
