export class ComparisonPair {
  constructor(actual, expected) {
    this.actual = actual;
    this.expected = expected;
  }

  compare() {
    return Object.is(this.actual, this.expected);
  }
}
