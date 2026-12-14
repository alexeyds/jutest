import path from "path";
import { pathToFileURL } from "url";
import { jutest } from "jutest";
import { TestSuite } from "#jutest/test-suite";

export class Runtime {
  static async init(config) {
    return new Runtime(config);
  }

  constructor({ files }) {
    this.files = files;
  }

  async run() {
    let tests = [];

    for (let file of this.files) {
      await import(pathToFileURL(path.resolve(file)));
      tests.push(...await TestSuite.composeSpecs(jutest.specsRegistry.drain()));
    }

    for (let test of tests) {
      let result = await test.run();
      console.log(`${test.name}: ${result.status}`);

      if (result.error) {
        console.log(result.error);
      }
    }
  }
}
