interface InvoiceLineItemContent {
  product_id?: string | null;
  description?: string | null;
}

export function filterEmptyInvoiceItems<T extends InvoiceLineItemContent>(
  items: readonly T[],
): T[] {
  return items.filter((item) => Boolean(item.product_id?.trim() || item.description?.trim()));
}
