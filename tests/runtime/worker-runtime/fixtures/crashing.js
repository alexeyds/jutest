import { jutest } from "jutest";

jutest.test("test before crash", () => {});

jutest.test("crashing test", () => new Promise(() => {
  setTimeout(() => { throw new Error("uncaught error"); });
}));
