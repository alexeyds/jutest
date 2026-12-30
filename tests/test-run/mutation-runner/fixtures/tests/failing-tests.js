import { jutest } from "jutest";
import { price } from "../price.js";

jutest("price", s => {
  s.test("is outdated", t => {
    t.equal(price, 200);
  });
});
