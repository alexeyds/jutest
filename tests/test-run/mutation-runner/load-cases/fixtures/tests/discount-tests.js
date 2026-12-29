import { jutest } from "jutest";
import { discount } from "../discount.js";

jutest.test("discount is applied", t => {
  t.equal(discount, 5);
});
