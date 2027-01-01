import { jutest } from "jutest";

jutest("Failed hooks", s => {
  s.describe("setup", s => {
    s.setup(() => {
      throw new Error("can't connect to the database");
    });

    s.test("doesn't run", t => {
      t.equal(1, 1);
    });
  });

  s.describe("teardown", s => {
    s.teardown(() => {
      throw new Error("can't clear the database");
    });

    s.test("fails after passing", t => {
      t.equal(1, 1);
    });

    s.test("has both errors after failing", t => {
      t.equal(1, 2);
    });
  });

  s.test("times out", { timeout: 50 }, async () => {
    await new Promise(() => {});
  });
});
