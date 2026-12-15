import { SuiteBuilder } from "#jutest/suite-builder/index";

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
    await this.body(new SuiteBuilder({ onSpec: spec => specs.push(spec) }));
    return TestSuite.composeSpecs(specs);
  }
}
