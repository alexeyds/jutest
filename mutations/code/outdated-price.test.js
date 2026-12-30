import { jutest } from "jutest-stable";
import { addTax } from "./price.js";

jutest("addTax()", s => {
  s.test("expects an outdated result", t => {
    t.equal(addTax(100, 20), 125);
  });
});
