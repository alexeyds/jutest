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

  await runWithArgs({ args, output, usage }, async argsConfig => {
    let runner = await TestRunner.init({ ...config, ...argsConfig, output, runCommand });
    return await runner.run();
  });
}

export async function runMutationsCli({
  args=process.argv.slice(2),
  runCommand=detectRunCommand(),
  testRunnerConfig: { output=Output.stderr(), ...testRunnerConfig }={},
  ...config
}={}) {
  let usage = presentMutationsUsage({ runCommand });

  await runWithArgs({ args, output, usage }, async ({ locations=config.locations, ...argsConfig }) => {
    let runner = await MutationRunner.init({
      ...config,
      locations,
      testRunnerConfig: { ...testRunnerConfig, ...argsConfig, output },
    });

    return await runner.run();
  });
}

async function runWithArgs({ args, output, usage }, run) {
  let parsedArgs = parseArgsOrReport({ args, output, usage });

  if (parsedArgs === null) {
    setExitCode({ success: false });
  } else if (parsedArgs.isHelpRequested) {
    output.write(usage);
  } else {
    setExitCode(await run(parsedArgs.config));
  }
}

function parseArgsOrReport({ args, output, usage }) {
  try {
    return parseRunArgs(args);
  } catch(error) {
    if (error instanceof RunArgsError) {
      output.write(`${error.message}\n\n${usage}`);
      return null;
    }

    throw error;
  }
}

function setExitCode({ success }) {
  if (!success) {
    process.exitCode = 1;
  }
}
