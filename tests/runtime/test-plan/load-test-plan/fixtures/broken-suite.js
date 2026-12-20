import { jutest } from "jutest";

jutest.test("test before broken suite", () => {});

jutest.describe("broken suite", () => {
  throw new Error("suite is broken");
});
