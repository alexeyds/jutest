export class ComparisonPair {
  constructor(actual, expected) {
    this.actual = actual;
    this.expected = expected;
  }

  compare() {
    let { actual, expected } = this;

    if (Object.is(actual, expected)) {
      return true;
    }

    return false;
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
    return new ComparisonPair(actual, expected);
  }
}

function ownEnumerableKeys(object) {
  return Reflect.ownKeys(object).filter(key => isOwnEnumerable(object, key));
}

function isOwnEnumerable(object, key) {
  return Object.prototype.propertyIsEnumerable.call(object, key);
}
