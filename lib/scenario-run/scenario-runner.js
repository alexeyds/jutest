import path from "path";
import { shortenPaths } from "#reporters/presenters/shorten-paths";
import { ScenarioPicker } from "./scenario-picker.js";
import { ScenarioRunnerConfig } from "./scenario-runner-config.js";
import { findScenarios } from "./find-scenarios.js";
import { pickInTerminal } from "./pick-in-terminal.js";
import { runInProcess } from "./run-in-process.js";

export class ScenarioRunner {
  #config;
  #isInteractive;
  #pick;
  #runNode;

  static async init(config, options) {
    return new ScenarioRunner(config, options);
  }

  constructor(config, {
    isInteractive=Boolean(process.stdin.isTTY && process.stderr.isTTY),
    pick=pickInTerminal,
    runNode=runInProcess,
  }={}) {
    this.#config = new ScenarioRunnerConfig(config);
    this.#isInteractive = isInteractive;
    this.#pick = pick;
    this.#runNode = runNode;
  }

  async run() {
    let { success, errors, value: scenarios } = await findScenarios(this.#config);

    if (!success) {
      this.#writeLines(errors.map(error => shortenPaths(error, this.#config)));
      return { exitCode: 1 };
    }

    if (scenarios.length === 1) {
      let { exitCode } = await this.#runScenario(scenarios[0]);
      return { exitCode };
    }

    if (this.#isInteractive) {
      await this.#runPickedScenarios(scenarios);
    } else {
      this.#writeLines(scenarios.map(({ name }) => name));
    }

    return { exitCode: 0 };
  }

  async #runPickedScenarios(scenarios) {
    let { output } = this.#config;
    let picker = new ScenarioPicker(scenarios);
    let scenario = await this.#pick(picker, { output });

    while (scenario) {
      let { exitCode, isInterrupted } = await this.#runScenario(scenario);
      output.write(`Exit code: ${exitCode}\n\n`);

      if (isInterrupted) {
        return;
      }

      scenario = await this.#pick(picker, { output });
    }
  }

  async #runScenario(scenario) {
    let { rootDir, setupFile, output } = this.#config;
    let setupArgs = setupFile ? ['--import', `./${path.relative(rootDir, setupFile)}`] : [];
    let args = [...setupArgs, scenario.path];

    output.write(`\n> node ${args.join(' ')}\n\n`);
    return await this.#runNode(args, { rootDir });
  }

  #writeLines(lines) {
    this.#config.output.write(`${lines.join('\n')}\n`);
  }
}
