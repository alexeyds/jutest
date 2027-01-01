import { jutest } from "jutest";
import { findZone } from "../../lib/shipping.js";

jutest("Shipping zone oceania", s => {
  let { countries } = findZone("oceania");

  s.test("includes Fiji", t => {
    t.includes(countries, "Fiji");
  });
});
