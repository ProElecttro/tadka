# Building Tadka

The first design question came from [@ProElecttro](https://github.com/ProElecttro). If two friends are cooking Kadhai Paneer and a third joins them, how much more should they order?

The answer in this prototype is one more portion of every ingredient. That adds 80 g of paneer, 100 g of tomatoes and 4 g of kadhai masala, among other ingredients. If the cook already has salt, they can leave it out. The kitchen sees that choice on its packing list.

## Contributions

| Contributor | Work |
| --- | --- |
| [@ProElecttro](https://github.com/ProElecttro) · Product concept and direction | Identified the problem of buying and storing surplus ingredients, especially for people cooking for themselves. Defined the two-to-three-person example, requested masalas and per-person quantity research, suggested Kadhai Paneer, Malai Kofta and Pav Bhaji, and prioritised a phone-friendly website and an end-to-end deployment for testing. |
| OpenAI Codex · AI development assistant | Researched recipes and restaurant portions, selected the remaining five dishes, designed the interface, generated the food imagery, and implemented the ingredient calculations, pantry exclusions, checkout, order history, tracking and kitchen dashboard. Wrote and ran the tests, adapted the app for private hosting, deployed it and prepared the GitHub repository. |

The [original prompts](PROMPTS.md) record the project requests. The [portion guide](PORTIONS.md) explains where restaurant listings, recipe yields and design estimates informed the quantities.

## Time to the first deployment

**About 24 minutes elapsed**, including deployment. The following events occurred on 15 December 2026, in India Standard Time (UTC+05:30).

| Time | Milestone | Evidence |
| --- | --- | --- |
| 22:34:25 | Local project created | Creation time of the Tadka directory |
| 22:51:44 | Local build and browser testing complete, initial guide written | Creation time of the root README |
| 22:53:38 | Hosted version started | Creation time of the site directory |
| 22:57:24 | Deployment source committed | Hosting source commit `f737268` |
| 22:58:04 | Private deployment succeeded | Hosting service deployment record |
| 22:58:20 | Phone QR code saved | Creation time of the QR image |

The first two milestones are 17 minutes 19 seconds apart. There was a 1 minute 54 second interval before the hosted project directory was created. Preparing, testing and deploying that version took 4 minutes 26 seconds from that point. The full measured interval through publication was **23 minutes 39 seconds**.

These are wall-clock estimates based on file and deployment timestamps. They include waiting between requests. They exclude the initial idea and discussion before the folder was created, post-deployment checks and later GitHub packaging. Individual working time was not tracked. GitHub commit dates reflect when the repository was packaged.

## What was verified for the first private deployment

- The local app scaled all eight kits from one to eight diners. Browser tests covered search, filters, checkout, history, cancellations and kitchen updates. Layout checks ranged from 320 to 1440 pixels wide.
- The hosted build was exercised locally with a simulated phone and a separate kitchen session. The phone showed the new delivery status and retained it after reload.
- After publication, the hosting service reported success. The live database contained the orders table, and the site displayed the sign-in page. The signed-in flow on a physical phone remains a manual test.
- The demo uses sample pricing and delivery areas. It does not collect money or dispatch a courier. Portions still need kitchen trials before commercial use.

## Public demo update

The [public demo](https://tadka-meal-kits-9d28.sprightlymango64.chatgpt.site/) now supports guest checkout. Visitors can use the sample contact details and manage their own demo orders in the same browser. The original build time above ends at the first private deployment and excludes this later update.
