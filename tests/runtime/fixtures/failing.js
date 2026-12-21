import { jutest } from "jutest";

jutest.test("failing test", () => {
  throw new Error("test failed");
});
