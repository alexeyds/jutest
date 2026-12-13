let globalCollector = null;

export class SpecsCollector {
  static attachGlobally() {
    globalCollector = new SpecsCollector();
  }

  static get global() {
    return globalCollector;
  }

  constructor() {
    this.tests = [];
  }

  addTest(test) {
    this.tests.push(test);
  }
}
