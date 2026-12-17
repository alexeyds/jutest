import { Test } from "#jutest/test/index";
import { TestSuite } from "#jutest/test-suite/index";
import { SpecsRegistry } from "#jutest/specs-registry/index";

export class Jutest {
  constructor() {
    this.specsRegistry = new SpecsRegistry();
  }

  test(...args) {
    let test = new Test(...args);
    this.specsRegistry.addSpec(test);
    return test;
  }

  describe(...args) {
    let suite = new TestSuite(...args);
    this.specsRegistry.addSpec(suite);
    return suite;
  }
}
