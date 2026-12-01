export type SupportedCurrency = "ETB";

export function formatPrice(
  amount: number,
  currency: SupportedCurrency = "ETB",
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formattedNumber = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);

  return `${currency} ${formattedNumber}`;
}
