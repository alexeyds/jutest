import { jutest } from "jutest";
import { Wishlist } from "../../lib/wishlist.js";

jutest("Wishlist", s => {
  s.test("is empty by default", t => {
    t.same(new Wishlist().items, []);
  });
});
