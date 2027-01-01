import { jutest } from "jutest";
import { addTax } from "../lib/price.js";

jutest("addTax()", s => {
  s.test("expects an outdated result", t => {
    t.equal(addTax(100, 20), 125);
  });
});
