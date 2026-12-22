# Selling-plan pilot results — 2026-12-22

Environment: production ViewBrush store, isolated test product 16531544866954, variant 72934611320970. Group 1924235402 belongs to Shopify CLI Connector App (not the production payment app); production provisioning must use the actual payment app and must not depend on the CLI installation.

No real order/payment/fulfillment or balance capture performed. No existing product/plan edited. Product was published only to Online Store with UNLISTED status for the test and returned to DRAFT afterwards. Test plans remain attached only to its variant.

## Observed native checkout price summaries

| Choice | Total USD | Due today | Remaining |
|---|---:|---:|---:|
| Full, no sharing (3351019658) |294.49|294.49|0|
| Full, sharing (3351052426)|284.49|284.49|0|
| Deposit, no sharing (3351085194)|309.99|124.00|185.99|
| Deposit, sharing (3351117962)|299.99|120.00|179.99|

All four totals observed in real Shopify Checkout with no address/contact/payment details supplied. Tax and shipping not calculated. Deposit amounts explicitly shown in cost summary; no claim about successful later collection.

Live Ajax cart assertions: two sharing/full units plus one nonsharing/full unit = USD 863.47; changing the sharing line to nonsharing plan and property = USD 883.47. Both passed. Tests use independent HTTP cookie jars, not the user's existing browser cart.

## Issues and production gates

- Shopify requires NO_REMAINING_BALANCE for 100% checkout charge; prototype corrected after validation response, then group created successfully.
- Sharing plan works even without consent property. Thus theme UI is not a backend eligibility guard. Plan selection alone must never authorize artwork publishing. Consent must be recorded separately, reconciled, and visible in downstream workflows.
- Deposit Checkout cost summary was correct, but observed Pay now accessible label showed the full amount and generic copy said card charged upon fulfillment. This native-checkout presentation needs rechecking after address/payment readiness; do not claim a fully polished checkout or completed charge flow.
- Current pilot PRICE policies are snapshots. Full production rollout requires automated provisioning, stale-price detection and price-change synchronization. Not yet implemented or tested.
- Existing order balances must be collected from Shopify's actual outstanding amount, not newly recalculated catalog prices. Payment capture has not been tested.
- Production storefront picker/cart still needs adaptation to map two UI choices to correct per-variant plan. Remove old frontend extra $10 subtraction to prevent double reduction. Keep live theme unchanged until this work passes.
- Need full regression for edits/refresh/size-frame changes/currency/tax/shipping and responsive visual checks before publication.

Conclusion: native selling-plan combined prices with 40% deposit are feasible on this current store; this is a completed single-variant pricing proof, not a production-ready rollout.
