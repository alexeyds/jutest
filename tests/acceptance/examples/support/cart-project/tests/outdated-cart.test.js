import { jutest } from "jutest";
import { Cart } from "../lib/cart.js";
import { checkout } from "../lib/checkout.js";

jutest("Outdated cart", s => {
  s.setup(() => {
    let cart = new Cart();
    cart.add({ name: "book", price: 10, quantity: 2 });

    return { cart };
  });

  s.test("ignores quantity in the total", (t, { cart }) => {
    t.equal(cart.total, 10);
  });

  s.test("has items without quantity", (t, { cart }) => {
    t.same(cart.items, [{ name: "book", price: 10 }]);
  });

  s.test("can be paid for without a payment", async (t, { cart }) => {
    let order = await checkout(cart);
    t.equal(order.status, "paid");
  });
});
