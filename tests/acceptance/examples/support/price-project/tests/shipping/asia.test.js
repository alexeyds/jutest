import { jutest } from "jutest";
import { findZone } from "../../lib/shipping.js";

jutest("Shipping zone asia", s => {
  let { countries } = findZone("asia");

  s.test("includes Japan", t => {
    t.includes(countries, "Japan");
  });
});
