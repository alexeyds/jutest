import { fixtureJutest } from "./fixture-jutest.js";

export let leakedApi;

fixtureJutest.describe("leaky suite", s => {
  leakedApi = s;
});
