import { jutest } from "jutest";

jutest.test("fast test", () => {});

jutest.test("slow test", { slow: true }, t => {
  t.assert(true);
});
