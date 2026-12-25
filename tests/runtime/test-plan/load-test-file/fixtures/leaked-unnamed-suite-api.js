import { fixtureJutest } from "./fixture-jutest.js";

export let leakedApi;

fixtureJutest.describe(s => {
  leakedApi = s;
});
