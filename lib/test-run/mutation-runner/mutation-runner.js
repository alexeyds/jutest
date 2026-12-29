import { runTests } from "#test-run/runtime/index";
import { CaseValidationError, MutationCase } from "./mutation-case/index.js";
import { MutationReporter } from "./mutation-reporter.js";
import { MutationRunResult } from "./mutation-run-result/index.js";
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
    let { casesText, rootDir, reporterContext } = this.#config;
    let reporter = new MutationReporter(reporterContext);

    try {
      let cases = await MutationCase.init(casesText, { rootDir });
      let mutationRunResult = await this.#runCases(cases);
      await reporter.onRunEnd(mutationRunResult);

      return mutationRunResult;
    } catch(error) {
      if (error instanceof CaseValidationError) {
        reporter.onValidationError(error);
        return { success: false };
      }

      throw error;
    }
  }

  async #runCases(cases) {
    let baselineRunResult = await this.#runBaseline(cases);
    let mutationRunResult = new MutationRunResult(baselineRunResult);

    if (baselineRunResult.success) {
      let resolvedCases = MutationCase.resolveTestNames(cases, { testTree: baselineRunResult.testTree });

      for (let mutationCase of resolvedCases) {
        mutationRunResult.addCaseResult(mutationCase, await this.#runCase(mutationCase));
      }
    }

    return mutationRunResult;
  }

  #runBaseline(cases) {
    let testFiles = [...new Set(cases.flatMap(MutationCase.listTestFiles))];
    return this.#runTests({ testFiles });
  }

  #runCase(mutationCase) {
    let testFiles = MutationCase.listTestFiles(mutationCase);
    let { sourceOverrides } = mutationCase;

    return this.#runTests({ testFiles }, { sourceOverrides });
  }

  #runTests(runManifest, { sourceOverrides }={}) {
    let { runtimeConfig } = this.#config;
    return runTests(runManifest, { runtimeConfig, sourceOverrides });
  }
}
