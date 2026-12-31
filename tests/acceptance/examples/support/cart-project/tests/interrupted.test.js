import { jutest } from "jutest";

jutest("Interrupted run", s => {
  s.test("passes", t => {
    t.equal(1, 1);
  });

  s.test("blocks the thread", { timeout: 100 }, () => {
    while (true) {
      Math.random();
    }
  });

  s.test("is never reached", t => {
    t.equal(1, 1);
  });
});
