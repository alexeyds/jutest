import { jutest } from "jutest";
import { addTax } from "./price.js";

jutest.test("adds tax", t => {
  t.equal(addTax(100), 110);
});
