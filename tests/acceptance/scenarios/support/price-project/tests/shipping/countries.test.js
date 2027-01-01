import { jutest } from "jutest";
import { canShipTo, deliveryDays, shippingPrice } from "../../lib/shipping.js";

let countries = [
  { country: "Australia", price: 30, days: 16 },
  { country: "Brazil", price: 20, days: 10 },
  { country: "Canada", price: 20, days: 10 },
  { country: "Egypt", price: 25, days: 14 },
  { country: "Fiji", price: 30, days: 16 },
  { country: "France", price: 5, days: 3 },
  { country: "Germany", price: 5, days: 3 },
  { country: "India", price: 15, days: 9 },
  { country: "Japan", price: 15, days: 9 },
  { country: "Kenya", price: 25, days: 14 },
  { country: "Mexico", price: 20, days: 10 },
  { country: "Spain", price: 5, days: 3 },
];

for (let { country, price, days } of countries) {
  jutest(`Shipping to ${country}`, s => {
    s.test("is available", t => {
      t.equal(canShipTo(country), true);
    });

    s.test("has a price", t => {
      t.equal(shippingPrice(country), price);
    });

    s.test("has delivery time", t => {
      t.equal(deliveryDays(country), days);
    });
  });
}
