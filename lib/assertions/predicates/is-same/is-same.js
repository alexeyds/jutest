import { ComparisonPair } from "./comparison-pair.js";

export function isSame(actual, expected) {
  return new ComparisonPair(actual, expected).compare();
}
