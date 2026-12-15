import { Test } from "#jutest/test/index";
import { TestSuite } from "#jutest/test-suite/index";

export class SuiteBuilder {
  constructor({ onSpec }) {
    this._onSpec = onSpec;
  }

  test(...args) {
    let test = new Test(...args);
    this._onSpec(test);
    return test;
  }

  describe(...args) {
    let suite = new TestSuite(...args);
    this._onSpec(suite);
    return suite;
  }
}
