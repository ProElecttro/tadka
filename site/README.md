# Tadka storefront and order desk

[Storefront](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/) · [Owner dashboard](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/admin)

The published React app and Worker use D1. Test mode is the initial state. Earlier demo orders appear in Test. Guests use a random browser key and can access only their orders. The store owner signs in through Sites at /admin. The server requires the platform identity and the configured site owner's email for each admin operation. The old /kitchen address opens the same protected desk.

## Connect Razorpay

1. Sign in at /admin with the account that owns the site. Open Settings and choose Test keys. Enter your Razorpay test key ID and secret. Save only in the trusted dashboard. Never post credentials in Git, chat or a support ticket.
2. For automatic updates when a customer closes the browser, configure a webhook in the corresponding Razorpay mode. Select payment_link.paid, payment_link.expired and payment_link.cancelled. Copy the exact URL shown in Settings and enter the same independent webhook secret in both places. Save all fields together. Leaving the webhook field blank disables webhook verification for that mode.
3. Use Verify and save to check API access. Check UPI availability in the merchant account. Run a test checkout with fictional details. Confirm the payment on the order desk before packing. The customer return page and Verify payment also check the gateway directly. A browser redirect alone never marks an order paid.
4. Only after reviewing pricing, food fulfilment, service areas, support, refunds, data retention and abuse controls, connect live credentials separately, confirm the store mode and type GO LIVE. Connecting credentials does not switch modes. Returning to test mode stops new live orders. Existing payment links may still accept payments until cancelled or expired. Check all outstanding orders first.
5. Use the Test and Live tabs to view each queue. Search by customer, phone, area or ID. Print the packing slip and progress each order manually. Only confirm COD delivery after collecting cash. Paid refunds and disputes must be handled in Razorpay. The totals on the desk are gross recorded collections and do not deduct refunds, fees or chargebacks. No courier is booked automatically.

Razorpay [Standard Payment Links](https://razorpay.com/docs/api/payments/payment-links/create-standard/) support hosted checkout. Other enabled methods may appear alongside UPI. The Worker verifies the matching link, reference, INR amount and paid status through the [Payment Links API](https://razorpay.com/docs/api/payments/payment-links/). Webhooks require a [valid signature](https://razorpay.com/docs/webhooks/validate-test/). Replacing keys for an account with outstanding links can interrupt reconciliation. Keep the same merchant account.

## Hosting and tests

Set TADKA_OWNER_EMAIL and TADKA_KEY as secret runtime values. TADKA_KEY is 32 random bytes encoded as base64 and protects gateway credentials in D1 using AES-GCM. Never overwrite it without migrating the encrypted values. Store data includes checkout contact and address details. Customers can cancel a COD order until packing starts. Clearing browser storage loses guest history.

Use Node 22.13 or newer. Run npm ci, npm run build, npm test and node phone-check.js. The phone check runs on loopback with an in-memory database, simulated site owner and mock Razorpay endpoint. No merchant transactions take place. The separate npm run dev preview runs anonymously on port 5186 and strips identity headers. Never host the preview as a public server. Generate schema migrations with npm run db:generate.

## Plan, shop and cook

Open Plan with AI and try “Pav Bhaji for one, I have 10 g butter”. The kit supplies 5 g of the required 15 g. Copy a menu link, combine shopping lists and use cook mode with optional voice and a timer. Verify ingredients and allergens manually.

## Order simulation

[Run a simulation](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/simulate) or [open simulated orders as owner](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/admin?simulations=1). Test checkout also opens the simulator with the current cart. The original cart stays intact.

Select a fictional customer and payment type. Use the individual buttons to test a declined UPI payment followed by a retry, an expiry, a refund before packing, or cash collection at delivery. Auto-play advances the selected order while the screen is open. Completed events persist in order history. The simulator never contacts Razorpay, a courier or a customer. Choosing a profile does not grant access to any other browser’s orders.

Run `node seed.js` here with the loopback preview running, or `node seed.js --hosted` to populate the public test queue. The script uses eight separate guest sessions and submits three orders per customer through the store API. It only runs in test mode. It stores random fictional guest session keys in an ignored, local data file. Keep this file private and reuse it to resume a run without creating duplicates. A different checkout without that file creates another independent batch. The server calculates prices and stores simulation events, including failed attempts. Test collections count simulated successful payments and delivered cash orders, excluding simulated refunds. Live orders cannot enter this flow.
