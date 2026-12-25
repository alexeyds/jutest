import { jutest } from "jutest";

jutest.describe("api suite", { api: true }, s => {
  s.test("fast test", () => {});
  s.test("slow test", { slow: true }, () => {});
});

jutest.describe("other suite", s => {
  s.test("untagged test", () => {});
});
