# Artwork sharing release

The sharing offer is a USD 10 product discount per eligible portrait unit, separate from the existing full-payment selling-plan price adjustment. It requires `_artwork_sharing=yes`, a nonempty `_painting_url`, USD currency, and product handle `custom-oil-painting` or `custom-oil-portrait`.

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

For a USD 309.99 portrait, the current intended prices before tax, shipping, and other discounts are: full/no sharing 294.49; full/sharing 284.49; deposit/no sharing total 309.99 (124.00 now, 185.99 later); deposit/sharing total 299.99 (120.00 now, 179.99 later). These require store-level verification.

For rollback, deactivate the sharing automatic discount in Shopify Discounts and remove/hide the frontend offer together. Revert the Git change via a new commit if the backend needs rollback. Do not remove the existing full-payment or deposit plans.
