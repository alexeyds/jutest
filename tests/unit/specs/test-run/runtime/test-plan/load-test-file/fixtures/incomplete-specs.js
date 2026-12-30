import { fixtureJutest } from "./fixture-jutest.js";

fixtureJutest.describe("suite without a body");

fixtureJutest.describe("User", s => {
  s.describe(s => {
    s.test("is valid", () => {});
    s.test("without a body");
    s.test(() => {});
  });
});
