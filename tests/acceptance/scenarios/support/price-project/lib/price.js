export function addTax(price, tax) {
  return price + tax;
}

export function applyDiscount(price, { amount }) {
  return Math.max(price - amount, 0);
}
