import { SuiteBuilder } from "#jutest/suite-builder";
import { SpecsRegistry } from "#jutest/specs-registry";

export class Jutest {
  constructor() {
    this.specsRegistry = new SpecsRegistry();
    this._suiteBuilder = new SuiteBuilder({
      onSpec: spec => this.specsRegistry.addSpec(spec),
    });
  }

  test(...args) {
    return this._suiteBuilder.test(...args);
  }

  describe(...args) {
    return this._suiteBuilder.describe(...args);
  }
}
