import { Test } from "test";
import { SpecsCollector } from "specs-collector";

export class Jutest {
  test(...args) {
    let test = new Test(...args);
    SpecsCollector.global?.addTest(test);
    return test;
  }
}

export let jutest = new Jutest();
