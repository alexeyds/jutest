import { text as readText } from "stream/consumers";
import { detectRunCommand } from "#cli/detect-run-command";
import { presentMutationsUsage } from "#cli/mutations-usage";
import { RunArgsError, parseRunArgs } from "#cli/parse-run-args";
import { presentRunUsage } from "#cli/run-usage";
import { Output } from "#reporters/output";
import { MutationRunner } from "#test-run/mutation-runner/index";
import { TestRunner } from "#test-run/test-runner/index";

export async function runCli({
  args=process.argv.slice(2),
  output=Output.stderr(),
  runCommand=detectRunCommand(),
  ...config
}={}) {
  let usage = presentRunUsage({ runCommand });

  try {
    let { config: argsConfig, isHelpRequested } = parseRunArgs(args);

    if (isHelpRequested) {
      output.write(usage);
      return;
    }

    config = { ...config, ...argsConfig };
  } catch(error) {
    if (error instanceof RunArgsError) {
      output.write(`${error.message}\n\n${usage}`);
      setExitCode({ success: false });
      return;
    }

    throw error;
  }

  let runner = await TestRunner.init({ ...config, output, runCommand });
  let { success } = await runner.run();

  setExitCode({ success });
}

export async function runMutationsCli({
  args=process.argv.slice(2),
  input=process.stdin,
  output=Output.stderr(),
  runCommand=detectRunCommand(),
  casesText,
  ...config
}={}) {
  let usage = presentMutationsUsage({ runCommand });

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
