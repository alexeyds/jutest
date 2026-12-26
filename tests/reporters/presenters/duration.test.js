import { jutest } from "jutest-stable";
import { presentDuration } from "#reporters/presenters/duration";

jutest.describe("presentDuration", s => {
  s.test("presents milliseconds as seconds", t => {
    t.equal(presentDuration(0), "0.00s");
    t.equal(presentDuration(1234), "1.23s");
    t.equal(presentDuration(61000), "61.00s");
  });
});
