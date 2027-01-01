# Artwork sharing release

The theme reads Shopify totals. It does not calculate the sharing discount itself. Finish-page and cart alternative prices come from a Storefront `cartCreate` quote.

On the live portrait, a `16×16 in / Rolled Canvas / Subjects: 1` variant currently quotes as $247.00 for full payment without sharing, $237.00 for full payment with sharing, $259.99 total and $104.00 due today for deposit without sharing, and $249.99 total and $104.00 due today for deposit with sharing. The 5% discount applies to full payment only. The $10 sharing discount applies to full payment and deposit.

Sharing checkout uses the variant metafield `viewbrush.sharing_plans` and the matching sharing selling plans. Full payment without sharing is added with no selling plan. Do not attach the leftover `Pay in full (5% off)` selling plan; that stacks a second 5%.

The older Function notes below describe the custom-selling-plan artwork-sharing Function. Confirm the live store discount configuration before treating that Function as the source of the $10.

The sharing offer is a USD 10 discount per eligible portrait unit. It requires `_artwork_sharing=yes`, a nonempty `_painting_url`, USD currency, and product handle `custom-oil-painting` or `custom-oil-portrait`.

## Checks

- `npm ci` and `npm run typecheck`
- `npm run build`
- `node --test tests/*.test.mjs`
- `npm ci --prefix extensions/artwork-sharing`
- `shopify app function build --path extensions/artwork-sharing`
- `shopify app function run --path extensions/artwork-sharing --input "$PWD/tests/fixtures/artwork-sharing.json" --export cart-lines-discounts-generate-run --json`

The schema is for the Function API version declared in its extension TOML. Regenerate with `shopify app function schema` when upgrading that API version. The Polaris types track the existing Polaris 1 runtime.

## Release boundaries

Pushing the connected Git branch deploys the web backend through the existing Vercel integration. It does **not** prove that Shopify Functions have been deployed or that a store discount is active.

Deploy the Shopify app extensions for the correct app configuration separately. Review all existing extensions before releasing an app version. Verify `write_discounts` is granted for the target store, then use Selling Plan Manager > Artwork sharing > Enable $10 sharing discount. The activation button creates an automatic discount; it does not deploy the Function.

Before promoting the theme, verify sharing yes/no with full payment and deposit, quantity two, mixed carts, non-USD, and editing consent back to no. Check the cart and native checkout totals against the displayed price, and the balance-collection flow against the actual outstanding order balance. Do not treat a local Function test as an end-to-end checkout test.

Verify the live Storefront quote and native checkout against the table at the top of this file. Deposit due today stays 40% of the original price after the sharing discount. These amounts exclude tax, shipping, and unrelated discounts.

For rollback, deactivate the sharing automatic discount in Shopify Discounts and remove/hide the frontend offer together. Revert the Git change via a new commit if the backend needs rollback. Do not remove the existing full-payment or deposit plans.
