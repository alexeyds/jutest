import { Test } from "#jutest/test/index";
import { TestSuite } from "#jutest/test-suite/index";

export function specDeclarationApi({ onDeclaration }) {
  function declareSpec(spec) {
    onDeclaration(spec);
    return spec;
  }

  function test(...args) {
    return declareSpec(new Test(...args));
  }

  function describe(...args) {
    return declareSpec(new TestSuite(...args));
  }

  return { test, describe };
}
