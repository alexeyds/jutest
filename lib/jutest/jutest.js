import { Test } from "#test";
import { SpecsRegistry } from "#specs-registry";

export class Jutest {
  test(...args) {
    let test = new Test(...args);
    SpecsRegistry.global?.addTest(test);
    return test;
  }
}

export let jutest = new Jutest();
