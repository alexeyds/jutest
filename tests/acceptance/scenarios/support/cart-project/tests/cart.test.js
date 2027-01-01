import { jutest } from "jutest";
import { Cart } from "../lib/cart.js";

jutest("Cart", s => {
  s.setup(() => {
    return { cart: new Cart() };
  });

  s.test("is empty by default", (t, { cart }) => {
    t.same(cart.items, []);
  });

  s.describe("#add", s => {
    s.test("adds one item by default", (t, { cart }) => {
      cart.add({ name: "book", price: 10 });
      t.same(cart.items, [{ name: "book", price: 10, quantity: 1 }]);
    });

    s.test("rejects negative prices", (t, { cart }) => {
      t.throws(() => cart.add({ name: "book", price: -1 }), "Price can't be negative");
    });
  });
});
