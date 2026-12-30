import { jutest } from "jutest";

jutest.describe("suite", s => {
  s.test("exiting test", () => {
    process.exit(0);
  });

  s.test("test after exit", () => {});
});
