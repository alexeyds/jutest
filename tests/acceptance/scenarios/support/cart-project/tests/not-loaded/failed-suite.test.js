import { jutest } from "jutest";
import { Cart } from "../../lib/cart.js";

jutest("Cart", s => {
  let cart = new Cart();
  cart.add({ name: "book", price: -1 });

  s.test("has a total", t => {
    t.equal(cart.total, 1);
  });
});
