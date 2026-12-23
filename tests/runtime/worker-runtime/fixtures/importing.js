import { jutest } from "jutest";
import { double } from "./double.js";
import { triple } from "./triple.cjs";

jutest.test("double", t => {
  t.equal(double(2), 4);
});

jutest.test("triple", t => {
  t.equal(triple(2), 6);
});
