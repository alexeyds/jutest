import { jutest } from "jutest";
import { price, tax } from "../price.js";

jutest("price", s => {
  s.test("includes tax", t => {
    t.equal(price + tax, 110);
  });
});
