import { jutest } from "jutest";
import { value } from "./precompiled.js";

let { isSetupFinished } = globalThis;

jutest.test("setup is finished", t => {
  t.equal(isSetupFinished, true);
});

jutest.test("precompiled value", t => {
  t.equal(value, "compiled value");
});
