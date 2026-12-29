import { jutest } from "jutest";

jutest.test("always fails", t => {
  t.equal(1, 2);
});
