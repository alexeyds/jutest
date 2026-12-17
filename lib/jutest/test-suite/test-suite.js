import { Test } from "#jutest/test/index";

export class TestSuite {
  static async composeSpecs(specs) {
    let tests = [];

    for (let spec of specs) {
      if (spec instanceof TestSuite) {
        tests.push(...await spec.compose());
      } else {
        tests.push(spec);
      }
    }

    return tests;
  }

  constructor(name, body) {
    this.name = name;
    this.body = body;
  }

  async compose() {
    let specs = [];

    await this.body({
      test(...args) {
        let test = new Test(...args);
        specs.push(test);
        return test;
      },

      describe(...args) {
        let suite = new TestSuite(...args);
        specs.push(suite);
        return suite;
      },
    });

    return TestSuite.composeSpecs(specs);
  }
}
