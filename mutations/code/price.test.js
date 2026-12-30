import { jutest } from "jutest-stable";
import { addTax, applyDiscount } from "./price.js";

jutest("addTax()", s => {
  s.test("adds tax to the price", t => {
    t.equal(addTax(100, 20), 120);
  });

  s.test("keeps the price without tax", t => {
    t.equal(addTax(100, 0), 100);
  });
});

jutest("applyDiscount()", s => {
  s.test("subtracts discount from the price", t => {
    t.equal(applyDiscount(100, { amount: 30 }), 70);
  });
});
