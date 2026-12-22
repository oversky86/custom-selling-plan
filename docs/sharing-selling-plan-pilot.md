# Artwork sharing: selling-plan pilot

Status: design/prototype, not approved for storefront release. No new plan created yet.

## Scope and environment

User-directed environment: use production store 6hcr01-9t.myshopify.com (viewbrush.com), not the inaccessible development store. Use a dedicated test product/variant at USD 309.99, not the live portrait variant. Keep current full-payment and deposit plans unchanged. No real payment, balance charge or fulfillment in this pilot. A paid order or payment-method test requires a separately agreed test-payment workflow.

## Price contract (integer cents)

For base price P: no-sharing/full = round(P * 95 / 100); sharing/full = max(0, round(P * 95 / 100) - 1000); no-sharing/deposit = P; sharing/deposit = max(0, P - 1000). Deposit due = round(total * 40 / 100), balance = total - due. Prices exclude shipping, taxes and unrelated discounts. Pilot is USD only. Shipping/tax allocation must be observed in checkout separately.

USD 309.99 expectations: full/no 294.49; full/yes 284.49; deposit/no 309.99 = 124.00 + 185.99; deposit/yes 299.99 = 120.00 + 179.99.

## Representation to prove

A test group attached ONLY to one productVariantId contains four PRE_ORDER plans with fixed PRICE policies and 100% or 40% checkout charge. This isolates the four combinations and avoids reliance on Discount Functions. First prove Shopify accepts the policies and returns correct allocations. Names clearly identify TEST and sharing yes/no. This is not yet a commitment to four plans per production variant: production scaling depends on limits, catalog size, and whether deposit-sharing can use a reusable fixed-amount policy.

PRICE is a snapshot. Production must not silently keep old pricing after a variant changes. Store variant association, base price, policy version and plan identifiers in server-controlled metadata. Require dry-run diff and idempotent sync. Do not hardcode one variant's final price into a plan attached to all products. Plan updates must not rewrite existing orders' outstanding balances.

## Consent and price trust

Unchecked/no is default. Record consent, copy version and artwork reference per line and preserve them when editing. A discounted plan ID alone is not legal permission to feature artwork. Browser-supplied properties are not trusted authorization. Native cart/checkout can accept a published plan ID independently of the theme; assess deliberate selection of sharing pricing without consent. Do not claim server-enforced eligibility merely because the theme hides a plan. If strict enforcement cannot be achieved on this store plan, report the limitation before rollout. Never use a discounted price as sufficient permission to publish an image.

## Test gates

1. Local math: integer rounding, sub-$10 clamp, quantities, invalid amounts, non-USD exclusion; expected totals recorded.
2. Isolated production test Admin API: read actual variant price/currency; create isolated plans; verify no product-wide association; re-run does not duplicate; inspect GraphQL userErrors.
3. Shopify allocations: compare each plan's unit price, checkout_charge_amount and remaining_balance_charge_amount to expectations. No frontend subtraction of another $10.
4. Native cart/checkout: four combinations, quantity 2, mixed consent, same variant with separate artwork, switch yes to no, change payment choice, change size/frame, refresh and return from checkout. Verify title, currency, total and amount due; test shipping/taxes separately. No actual payment without agreed test workflow.
5. Consent negative case: use sharing plan without consent property and document actual behavior; fulfillment/marketing must not treat it as consent.
6. Price synchronization: change test price, inspect stale detection, dry-run and update; do not affect other variants or existing orders. Rollback test association and verify ordinary purchase path remains.
7. Theme pilot only after price gates: independent desktop/mobile trees, tablet follows mobile below 1024px; controls and state synchronized; keyboard and touch; 390, 1440, 2560, 3840 widths; translated copy; no hardcoded CDN. Existing screenshot defines payment card content, not the full desktop layout. Read live layout before assuming structure.
8. Balance collection: inspect existing order-outstanding-balance implementation. Static review is not proof of actual payment capture. Validate on a test order under an authorized test-payment setup before claiming end-to-end completion.

## Rollout gate and rollback

Provide a result table with observed values and pass/fail/blocked; do not label mock calculations as checkout verification. Only after feasibility and limitations are accepted, design production plan provisioning and price sync, migrate the preview UI, remove duplicate discount arithmetic, then release. Disable obsolete Function activation controls to prevent misleading admin actions. Keep the current live theme unchanged throughout pilot. Record newly created test IDs for targeted cleanup; do not uninstall the existing payment app or delete existing plans.

## Current access limitation

shopify store execute reported no stored app authentication for the development store. Resolve authorized app/API access before creating test data; no credentials should be printed or committed.

## Isolation requirements for production-store pilot

Create a dedicated test product initially as DRAFT, no collections or navigation links, with a unique TEST handle/tag. Verify API plan allocations before any publication. Native checkout may require a published product: inspect Shopify unlisted-product support and checkout behavior before exposing the test product. Never assume an unpublished theme hides a published product from customers or search. Record publication status and IDs; do not publish to feeds or external channels. Existing live product prices/plans remain unchanged. No real payment, fulfillment or balance collection.
