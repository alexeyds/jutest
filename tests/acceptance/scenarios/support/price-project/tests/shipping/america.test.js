import { jutest } from "jutest";
import { findZone } from "../../lib/shipping.js";

jutest("Shipping zone america", s => {
  let { countries } = findZone("america");

  s.test("includes Canada", t => {
    t.includes(countries, "Canada");
  });
});
