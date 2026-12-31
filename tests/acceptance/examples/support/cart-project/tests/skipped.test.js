import { jutest } from "jutest";
import { Cart } from "../lib/cart.js";

jutest("Cart", s => {
  s.test("has no total when it's empty", t => {
    t.equal(new Cart().total, 0);
  });

  s.test.skip("merges the same items", t => {
    t.fail("not implemented");
  });

  s.test("applies discounts");

  s.describe.skip("#remove", s => {
    s.test("removes the item", t => {
      t.fail("not implemented");
    });
  });
});
