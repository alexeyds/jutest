import { Test } from "#jutest/test/index";
import { TestSuite } from "#jutest/test-suite/index";

export class SuiteBuilder {
  #specs = [];
  #isBuilt = false;

  static build(builder) {
    return builder.#build();
  }

  test(...args) {
    return this.#addSpec(new Test(...args));
  }

  describe(...args) {
    return this.#addSpec(new TestSuite(...args));
  }

  #addSpec(spec) {
    if (this.#isBuilt) {
      throw new Error("Cannot add specs to a suite that has already been built");
    }

    this.#specs.push(spec);
    return spec;
  }

  #build() {
    this.#isBuilt = true;
    return { specs: [...this.#specs] };
  }
}
