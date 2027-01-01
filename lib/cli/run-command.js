import { runCli, runScenariosCli, runMutationsCli } from "#cli";
import { detectRunCommand } from "./detect-run-command.js";

let COMMANDS = new Map([
  ['run-mutations', runMutationsCli],
  ['run-scenarios', runScenariosCli],
]);

export async function runCommand(args=process.argv.slice(2)) {
  let [name, ...commandArgs] = args;
  let runNamedCommand = COMMANDS.get(name);

  if (runNamedCommand) {
    await runNamedCommand({ args: commandArgs, runCommand: `${detectRunCommand()} ${name}` });
  } else {
    await runCli({ args });
  }
}
