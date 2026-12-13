let GLOBAL_REGISTRY_KEY = Symbol.for('jutest.specsRegistry');

export class SpecsRegistry {
  static attachGlobally() {
    globalThis[GLOBAL_REGISTRY_KEY] = new SpecsRegistry();
  }

  static get global() {
    return globalThis[GLOBAL_REGISTRY_KEY];
  }

  constructor() {
    this.tests = [];
  }

  addTest(test) {
    this.tests.push(test);
  }
}
