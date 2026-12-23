import { jutest } from "jutest";

jutest.test("failing test", t => {
  t.equal(1, 2);
});
