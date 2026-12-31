import { jutest } from "jutest";
import { findZone } from "../../lib/shipping.js";

jutest("Shipping zone africa", s => {
  let { countries } = findZone("africa");

  s.test("includes Egypt", t => {
    t.includes(countries, "Egypt");
  });
});
