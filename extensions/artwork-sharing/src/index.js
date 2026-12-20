// Keep these handles aligned with vb-flow-product-path in the storefront.
const portraitHandles = ["custom-oil-painting", "custom-oil-portrait"];

export function cartLinesDiscountsGenerateRun({ cart }) {
  if (cart.cost.subtotalAmount.currencyCode !== "USD") return { operations: [] };

  const targets = cart.lines
    .filter(line =>
      line.sharing?.value === "yes" &&
      line.artwork?.value &&
      portraitHandles.includes(line.merchandise.product?.handle)
    )
    .map(line => ({ cartLine: { id: line.id } }));

  if (!targets.length) return { operations: [] };
  return {
    operations: [{
      productDiscountsAdd: {
        selectionStrategy: "ALL",
        candidates: [{
          message: "Artwork sharing",
          targets,
          value: { fixedAmount: { amount: "10.00", appliesToEachItem: true } },
        }],
      },
    }],
  };
}
