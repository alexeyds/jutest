import path from "path";
import { shortenPaths } from "#reporters/presenters/shorten-paths";
import { ExamplePicker } from "./example-picker.js";
import { ExampleRunnerConfig } from "./example-runner-config.js";
import { findExamples } from "./find-examples.js";
import { pickInTerminal } from "./pick-in-terminal.js";
import { runInProcess } from "./run-in-process.js";

export class ExampleRunner {
  #config;
  #isInteractive;
  #pick;
  #runNode;

  static async init(config, options) {
    return new ExampleRunner(config, options);
  }

  constructor(config, {
    isInteractive=Boolean(process.stdin.isTTY && process.stderr.isTTY),
    pick=pickInTerminal,
    runNode=runInProcess,
  }={}) {
    this.#config = new ExampleRunnerConfig(config);
    this.#isInteractive = isInteractive;
    this.#pick = pick;
    this.#runNode = runNode;
  }

  async run() {
    let { success, errors, value: examples } = await findExamples(this.#config);

    if (!success) {
      this.#writeLines(errors.map(error => shortenPaths(error, this.#config)));
      return { exitCode: 1 };
    }

    if (examples.length === 1) {
      let { exitCode } = await this.#runExample(examples[0]);
      return { exitCode };
    }

    if (this.#isInteractive) {
      await this.#runPickedExamples(examples);
    } else {
      this.#writeLines(examples.map(({ name }) => name));
    }

    return { exitCode: 0 };
  }

  async #runPickedExamples(examples) {
    let { output } = this.#config;
    let picker = new ExamplePicker(examples);
    let example = await this.#pick(picker, { output });

    while (example) {
      let { exitCode, isInterrupted } = await this.#runExample(example);
      output.write(`Exit code: ${exitCode}\n\n`);

      if (isInterrupted) {
        return;
      }

      example = await this.#pick(picker, { output });
    }
  }

  async #runExample(example) {
    let { rootDir, setupFile, output } = this.#config;
    let setupArgs = setupFile ? ['--import', `./${path.relative(rootDir, setupFile)}`] : [];
    let args = [...setupArgs, example.path];

    output.write(`\n> node ${args.join(' ')}\n\n`);
    return await this.#runNode(args, { rootDir });
  }

  #writeLines(lines) {
    this.#config.output.write(`${lines.join('\n')}\n`);
  }
}
