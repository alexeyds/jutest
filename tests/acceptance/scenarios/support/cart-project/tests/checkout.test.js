import { jutest } from "jutest";
import { Cart } from "../lib/cart.js";
import { checkout } from "../lib/checkout.js";

jutest("checkout()", { api: true }, s => {
  s.setup(() => {
    return { cart: new Cart() };
  });

  s.test("returns a paid order", async (t, { cart }) => {
    cart.add({ name: "book", price: 10 });
    let order = await checkout(cart, { payment: { receipt: "#1" } });

    t.same(order, { status: "paid", total: 10, receipt: "#1" });
  });

  s.test("rejects empty carts", async (t, { cart }) => {
    await t.async.rejects(checkout(cart), "Cart is empty");
  });
});
