import { jutest } from "jutest";
import { findZone } from "../../lib/shipping.js";

jutest("Shipping zone europe", s => {
  let { countries } = findZone("europe");

  s.test("includes Germany", t => {
    t.includes(countries, "Germany");
  });
});
