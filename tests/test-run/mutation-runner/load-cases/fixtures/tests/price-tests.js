import { jutest } from "jutest";
import { price, tax } from "../price.js";

jutest.test("price includes tax", t => {
  t.equal(price + tax, 110);
});
