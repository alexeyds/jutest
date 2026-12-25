import { fixtureJutest } from "./fixture-jutest.js";

export let leakedApi;

fixtureJutest.describe("suite without a body");

fixtureJutest.describe("User", s => {
  s.describe(s => {
    leakedApi = s;

    s.test("is valid", () => {});
    s.test("without a body");
    s.test(() => {});
  });
});
