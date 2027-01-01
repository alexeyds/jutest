import path from "path";
import { jutest } from "jutest-stable";
import { runCli, runScenariosCli, runMutationsCli } from "#cli";
import { detectRunCommand } from "#cli/detect-run-command";
import { OutputMock } from "#tests/support/output-mock.js";

let fixturesDir = path.join(import.meta.dirname, 'test-run', 'test-runner', 'fixtures');
let scenarioFixturesDir = path.join(import.meta.dirname, 'scenario-run', 'fixtures');
let mutationFixturesDir = path.join(import.meta.dirname, 'test-run', 'mutation-runner', 'fixtures');

async function captureExitCode(callback) {
  let originalExitCode = process.exitCode;
  process.exitCode = undefined;

  try {
    await callback();
    return process.exitCode;
  } finally {
    process.exitCode = originalExitCode;
  }
}

function captureRunExitCode(config) {
  return captureExitCode(() => runCli({ rootDir: fixturesDir, args: [], reporters: [], ...config }));
}

async function captureRunOutput(args) {
  let output = new OutputMock();
  let exitCode = await captureRunExitCode({ args, output });

  return { exitCode, text: output.text };
}

async function captureRunManifest(config) {
  let runManifest;

  class ManifestReporter {
    onRunStart(manifest) {
      runManifest = manifest;
    }
  }

  await captureRunExitCode({ reporters: [ManifestReporter], ...config });
  return runManifest;
}

async function runMutations({ testRunnerConfig={}, ...config }={}) {
  let output = new OutputMock();
  let exitCode = await captureExitCode(() => runMutationsCli({
    args: [],
    testRunnerConfig: { rootDir: mutationFixturesDir, output, ...testRunnerConfig },
    ...config,
  }));

  return { exitCode, text: output.text };
}

async function runScenarios(config) {
  let output = new OutputMock();
  let exitCode = await captureExitCode(() => runScenariosCli({ args: [], rootDir: scenarioFixturesDir, output, ...config }));

  return { exitCode, text: output.text };
}

async function captureRunCommand(config) {
  let runCommand;

  class ContextReporter {
    constructor(context) {
      runCommand = context.runCommand;
    }
  }

  await captureRunExitCode({ locations: ['passing.js'], reporters: [ContextReporter], ...config });
  return runCommand;
}

jutest.describe("runCli", { startsWorker: true }, s => {
  s.test("sets failure exit code if run was not successful", async t => {
    t.equal(await captureRunExitCode({ locations: ['broken.js'] }), 1);
  });

  s.test("keeps exit code if run was successful", async t => {
    t.equal(await captureRunExitCode({ locations: ['passing.js'] }), undefined);
  });

  s.test("detects run command unless it is configured", async t => {
    t.equal(await captureRunCommand(), detectRunCommand());
    t.equal(await captureRunCommand({ runCommand: 'custom' }), 'custom');
  });
});

jutest.describe("runCli arguments", { startsWorker: true }, s => {
  s.test("override configured params", async t => {
    let runManifest = await captureRunManifest({
      args: ['tagged.js', '--tags', 'api', '--seed', '5'],
      locations: ['passing.js'],
      excludeTags: { slow: true },
      seed: 1,
    });

    t.same(runManifest.testFiles, [{ file: path.join(fixturesDir, 'tagged.js'), lines: [] }]);
    t.same(runManifest.includeTags, { api: true });
    t.same(runManifest.excludeTags, { slow: true });
    t.equal(runManifest.seed, 5);
  });

  s.test("show usage when asked for help", async t => {
    let { exitCode, text } = await captureRunOutput(['--help']);

    t.equal(exitCode, undefined);
    t.includes(text, "Usage:");
  });

  s.test("fail and show usage when they are invalid", async t => {
    let { exitCode, text } = await captureRunOutput(['--missing']);

    t.equal(exitCode, 1);
    t.includes(text, "Unknown option '--missing'");
    t.includes(text, "Usage:");
  });
});

jutest.describe("runMutationsCli", { startsWorker: true }, s => {
  s.test("keeps exit code if tests fail with every mutation", async t => {
    let { exitCode, text } = await runMutations({ locations: ['mutations'] });

    t.equal(exitCode, undefined);
    t.includes(text, "Total: 3, Not noticed: 0");
  });

  s.test("sets failure exit code if mutations are invalid", async t => {
    let { exitCode, text } = await runMutations({ locations: ['invalid-syntax.txt'] });

    t.equal(exitCode, 1);
    t.includes(text, "Invalid syntax");
  });

  s.test("runs locations from arguments instead of configured ones", async t => {
    let { text } = await runMutations({ args: ['mutations/discount.txt'], locations: ['invalid-syntax.txt'] });

    t.includes(text, ":4 no discount\n    Noticed: 1/1 tests failed");
    t.includes(text, "Total: 1, Not noticed: 0");
  });

  s.test("uses other arguments for running tests", async t => {
    let { exitCode, text } = await runMutations({
      args: ['mutations/discount.txt', '--tags', 'missing'],
      runCommand: 'custom-mutations',
      testRunnerConfig: { includeTags: {} },
    });

    t.equal(exitCode, 1);
    t.includes(text, "NOT NOTICED: 0/0 tests failed");
    t.includes(text, "custom-mutations ./mutations/discount.txt:4");
  });

  s.test("shows full errors with a verbose flag", async t => {
    let { text } = await runMutations({ args: ['mutations/discount.txt', '--verbose'] });

    t.includes(text, "expected:");
    t.excludes(text, "AssertionFailedError");
  });

  s.test("shows usage with configured run command when asked for help", async t => {
    let { exitCode, text } = await runMutations({ args: ['--help'], runCommand: 'custom-mutations' });

    t.equal(exitCode, undefined);
    t.includes(text, "custom-mutations [options] [locations]");
  });

  s.test("fails and shows usage when arguments are invalid", async t => {
    let { exitCode, text } = await runMutations({ args: ['--missing'] });

    t.equal(exitCode, 1);
    t.includes(text, "Unknown option '--missing'");
    t.includes(text, "Usage:");
  });
});

jutest.describe("runScenariosCli", s => {
  s.test("overrides configured locations with arguments", async t => {
    let { exitCode, text } = await runScenarios({ args: ['scenarios/cart'], locations: ['scenarios'] });

    t.equal(exitCode, undefined);
    t.equal(text, "checkout\nempty\n");
  });

  s.test("filters scenarios in configured locations", async t => {
    let { text } = await runScenarios({ args: ['--filter', 'cart'], locations: ['scenarios'] });
    t.equal(text, "cart/checkout\ncart/empty\n");
  });

  s.test("sets failure exit code if nothing matches", async t => {
    let { exitCode, text } = await runScenarios({ args: ['--filter', 'missing'] });

    t.equal(exitCode, 1);
    t.includes(text, 'No scenarios match "missing"');
  });

  s.test("shows usage with configured run command when asked for help", async t => {
    let { exitCode, text } = await runScenarios({ args: ['--help'], runCommand: 'custom-scenarios' });

    t.equal(exitCode, undefined);
    t.includes(text, "custom-scenarios [options] [locations]");
  });
});
