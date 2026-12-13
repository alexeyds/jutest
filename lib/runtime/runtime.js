import path from "path";
import { SpecsCollector } from "specs-collector";

export class Runtime {
  static async init(config) {
    SpecsCollector.attachGlobally();
    return new Runtime(config);
  }

  constructor({ files }) {
    this.files = files;
  }

  async run() {
    this.files.forEach(file => require(path.resolve(file)));

    for (let test of SpecsCollector.global.tests) {
      let result = await test.run();
      console.log(`${test.name}: ${result.status}`);

      if (result.error) {
        console.log(result.error);
      }
    }
  }
}
