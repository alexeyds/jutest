import { fixtureJutest } from "./fixture-jutest.js";

fixtureJutest.test("top-level test", () => {});

fixtureJutest.describe("User", async s => {
  s.test("is valid", () => {});

  await Promise.resolve();

  s.addTags({ speed: "slow" });
  s.setup(() => {});

  s.describe("#save", s => {
    s.teardown(() => {});
    s.test("saves user", () => {});
  });
});
