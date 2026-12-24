import { runTests } from "#test-run/index";
import { MutationCase } from "./mutation-case/index.js";
import { MutationRunResultBuilder } from "./mutation-run-result-builder.js";
import { MutationRunnerConfig } from "./mutation-runner-config.js";

export class MutationRunner {
  #config;

  static async init(config) {
    return new MutationRunner(config);
  }

  constructor(config) {
    this.#config = new MutationRunnerConfig(config);
  }

  async run() {
    let { casesText, rootDir } = this.#config;
    let cases = await MutationCase.init(casesText, { rootDir });
    let baselineRunResult = await this.#runBaseline(cases);
    let resultBuilder = new MutationRunResultBuilder(baselineRunResult);

    if (baselineRunResult.success) {
      for (let mutationCase of cases) {
        resultBuilder.addCaseResult(mutationCase, await this.#runCase(mutationCase));
      }
    }

    return resultBuilder.build();
  }

  #runBaseline(cases) {
    let testFiles = [...new Set(cases.flatMap(MutationCase.listTestFiles))];
    return this.#runTests({ testFiles });
  }

  #runCase(mutationCase) {
    let testFiles = MutationCase.listTestFiles(mutationCase);
    let { sourceOverrides } = mutationCase;

    return this.#runTests({ testFiles, sourceOverrides });
  }

  #runTests(runManifest) {
    let { runtimeConfig } = this.#config;
    return runTests(runManifest, { runtimeConfig });
  }
}
