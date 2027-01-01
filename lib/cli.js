import { detectRunCommand } from "#cli/detect-run-command";
import { presentScenariosUsage } from "#cli/scenarios-usage";
import { presentMutationsUsage } from "#cli/mutations-usage";
import { parseScenariosArgs } from "#cli/parse-scenarios-args";
import { RunArgsError } from "#cli/parse-options";
import { parseRunArgs } from "#cli/parse-run-args";
import { presentRunUsage } from "#cli/run-usage";
import { ScenarioRunner } from "#scenario-run/index";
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

  await runWithArgs({ args, output, usage, parseArgs: parseRunArgs }, async argsConfig => {
    let runner = await TestRunner.init({ ...config, ...argsConfig, output, runCommand });
    return toExitCode(await runner.run());
  });
}

export async function runMutationsCli({
  args=process.argv.slice(2),
  runCommand=detectRunCommand(),
  testRunnerConfig: { output=Output.stderr(), ...testRunnerConfig }={},
  ...config
}={}) {
  let usage = presentMutationsUsage({ runCommand });

  await runWithArgs({ args, output, usage, parseArgs: parseRunArgs }, async argsConfig => {
    let { locations=config.locations, verbose=config.verbose, ...testRunnerArgs } = argsConfig;
    let runner = await MutationRunner.init({
      ...config,
      locations,
      verbose,
      runCommand,
      testRunnerConfig: { ...testRunnerConfig, ...testRunnerArgs, output },
    });

    return toExitCode(await runner.run());
  });
}

export async function runScenariosCli({
  args=process.argv.slice(2),
  output=Output.stderr(),
  runCommand=detectRunCommand(),
  ...config
}={}) {
  let usage = presentScenariosUsage({ runCommand });

  await runWithArgs({ args, output, usage, parseArgs: parseScenariosArgs }, async argsConfig => {
    let runner = await ScenarioRunner.init({ ...config, ...argsConfig, output });
    let { exitCode } = await runner.run();

    return exitCode;
  });
}

async function runWithArgs({ args, output, usage, parseArgs }, run) {
  let parsedArgs = parseArgsOrReport({ args, output, usage, parseArgs });

  if (parsedArgs === null) {
    setExitCode(1);
  } else if (parsedArgs.isHelpRequested) {
    output.write(usage);
  } else {
    setExitCode(await run(parsedArgs.config));
  }
}

function parseArgsOrReport({ args, output, usage, parseArgs }) {
  try {
    return parseArgs(args);
  } catch(error) {
    if (error instanceof RunArgsError) {
      output.write(`${error.message}\n\n${usage}`);
      return null;
    }

    throw error;
  }
}

function toExitCode({ success }) {
  return success ? 0 : 1;
}

function setExitCode(exitCode) {
  if (exitCode !== 0) {
    process.exitCode = exitCode;
  }
}
