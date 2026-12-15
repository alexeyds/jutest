import { PairsInProgress } from "./pairs-in-progress.js";
import { TYPE_COMPARATORS } from "./type-comparators.js";

export class ComparisonPair {
  constructor(actual, expected, pairsInProgress=new PairsInProgress()) {
    this.actual = actual;
    this.expected = expected;
    this.pairsInProgress = pairsInProgress;
  }

  compare() {
    let { actual, expected } = this;

    if (Object.is(actual, expected)) {
      return true;
    }

    if (!isObject(actual) || !isObject(expected)) {
      return false;
    }

    if (Object.getPrototypeOf(actual) !== Object.getPrototypeOf(expected)) {
      return false;
    }

    if (this.pairsInProgress.has(actual, expected)) {
      return true;
    }

    this.pairsInProgress.add(actual, expected);
    let result = this.#compareByType();
    this.pairsInProgress.delete(actual, expected);

    return result;
  }

  compareProperties() {
    let { actual, expected } = this;
    let actualKeys = ownEnumerableKeys(actual);
    let expectedKeys = ownEnumerableKeys(expected);

    return actualKeys.length === expectedKeys.length
      && actualKeys.every(key => isOwnEnumerable(expected, key))
      && actualKeys.every(key => this.childPair(actual[key], expected[key]).compare());
  }

  childPair(actual, expected) {
    return new ComparisonPair(actual, expected, this.pairsInProgress);
  }

  #compareByType() {
    return TYPE_COMPARATORS.find(comparator => comparator.appliesTo(this)).compare(this);
  }
}

function ownEnumerableKeys(object) {
  return Reflect.ownKeys(object).filter(key => isOwnEnumerable(object, key));
}

function isOwnEnumerable(object, key) {
  return Object.prototype.propertyIsEnumerable.call(object, key);
}

function isObject(value) {
  return value !== null && typeof value === 'object';
}
