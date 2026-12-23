import { jutest } from "jutest";

jutest.test("passing test", () => {});

jutest.test("failing test", () => {
  throw new Error("test failed");
});
