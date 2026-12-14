export class SpecsRegistry {
  constructor() {
    this._specs = [];
  }

  addSpec(spec) {
    this._specs.push(spec);
  }

  drain() {
    let specs = this._specs;
    this._specs = [];
    return specs;
  }
}
