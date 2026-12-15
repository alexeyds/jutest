import { AssertionFailure } from "#assertions/failures/index";

export class ComparisonMatcher {
  #compare;
  #describe;
  #negated;

  constructor(name, { compare, describe=describeActualAndExpected, negated=false }) {
    this.name = name;
    this.isAsync = false;
    this.#compare = compare;
    this.#describe = describe;
    this.#negated = negated;
  }

  run(...args) {
    let comparisonPassed = !!this.#compare(...args);
    let passed = comparisonPassed !== this.#negated;

    return {
      passed,
      failure: passed ? null : this.#buildFailure(args),
    };
  }

  negate(name) {
    return new ComparisonMatcher(name, {
      compare: this.#compare,
      describe: this.#describe,
      negated: !this.#negated,
    });
  }

  #buildFailure(args) {
    let { actual, expected } = this.#describe(...args);

    return AssertionFailure.comparison({
      operator: this.name,
      negated: this.#negated,
      actual,
      expected,
    });
  }
}

function describeActualAndExpected(actual, expected) {
  return { actual, expected };
}
