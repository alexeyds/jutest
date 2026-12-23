import { jutest } from "jutest";

jutest.test("exiting test", () => {
  process.exit(0);
});

jutest.test("test after exit", () => {});
