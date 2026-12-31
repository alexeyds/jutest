export async function checkout(cart, { payment }={}) {
  if (cart.items.length === 0) {
    throw new Error("Cart is empty");
  }

  return { status: "paid", total: cart.total, receipt: payment.receipt };
}
