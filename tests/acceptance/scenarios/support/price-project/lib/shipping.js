let ZONES = {
  africa: { price: 25, days: 14, countries: ["Egypt", "Kenya"] },
  america: { price: 20, days: 10, countries: ["Brazil", "Canada", "Mexico"] },
  asia: { price: 15, days: 9, countries: ["India", "Japan"] },
  europe: { price: 5, days: 3, countries: ["France", "Germany", "Spain"] },
  oceania: { price: 30, days: 16, countries: ["Australia", "Fiji"] },
};

export function findZone(name) {
  return ZONES[name];
}

export function shippingPrice(country) {
  return findZoneByCountry(country).price;
}

export function deliveryDays(country) {
  return findZoneByCountry(country).days;
}

export function canShipTo(country) {
  return findZoneByCountry(country) !== undefined;
}

function findZoneByCountry(country) {
  return Object.values(ZONES).find(({ countries }) => countries.includes(country));
}
