import { jutest } from "jutest";

jutest.test("leaking test", () => {
  setInterval(() => {}, 1000);
});
