import { text as readText } from "stream/consumers";
import { detectRunCommand } from "#cli/detect-run-command";
import { presentMutationsUsage } from "#cli/mutations-usage";
import { MutationRunner } from "#mutation-runner/index";
import { Output } from "#reporters/output";
import { Runner } from "#runner/index";

export async function runCli(config) {
  let runner = await Runner.init({ runCommand: detectRunCommand(), ...config });
  let { success } = await runner.run();

  setExitCode({ success });
}

export async function runMutationsCli({
  args=process.argv.slice(2),
  input=process.stdin,
  output=Output.stderr(),
  casesText,
  ...config
}={}) {
  let usage = presentMutationsUsage({ runCommand: detectRunCommand() });

  if (args.includes('--help')) {
    output.write(usage);
    return;
  }

  if (args.length > 0) {
    output.write(`Unexpected arguments: ${args.join(' ')}\n\n${usage}`);
    setExitCode({ success: false });
    return;
  }

  casesText ??= await readInput(input);

  if (casesText.trim() === '') {
    output.write(usage);
    setExitCode({ success: false });
    return;
  }

  let runner = await MutationRunner.init({ ...config, casesText, output });
  let { success } = await runner.run();

  setExitCode({ success });
}

async function readInput(input) {
  return input.isTTY ? '' : await readText(input);
}

function setExitCode({ success }) {
  if (!success) {
    process.exitCode = 1;
  }
}
