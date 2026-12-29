import { describe, expect, test } from "bun:test";
import { filterEmptyInvoiceItems } from "../lib/invoice-line-items";

describe("filterEmptyInvoiceItems", () => {
  test("removes rows without a product or description and preserves entered items", () => {
    const productItem = { product_id: "product-1", description: "Consulting" };
    const customItem = { product_id: "", description: "Custom work" };

    expect(
      filterEmptyInvoiceItems([
        { product_id: "", description: "   " },
        productItem,
        { product_id: null, description: "" },
        customItem,
      ]),
    ).toEqual([productItem, customItem]);
  });
});
