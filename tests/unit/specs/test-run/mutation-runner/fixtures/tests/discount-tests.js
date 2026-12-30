import { jutest } from "jutest";
import { discount } from "../discount.js";

jutest("discount", s => {
  s.test("has a value", t => {
    t.equal(discount, 5);
  });
});
