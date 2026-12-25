import path from "path";
import { Readable } from "stream";
import { jutest } from "jutest";
import { runCli, runMutationsCli } from "#cli";
import { detectRunCommand } from "#cli/detect-run-command";
import { OutputMock } from "#tests/support/output-mock.js";

let fixturesDir = path.join(import.meta.dirname, 'runner', 'fixtures');
let mutationFixturesDir = path.join(import.meta.dirname, 'mutation-runner', 'fixtures');

let detectedMutation = buildMutationCase({ replace: "price" });
let undetectedMutation = buildMutationCase({ replace: "10 + price" });

function buildMutationCase({ replace }) {
  return `
# changed tax

Mutate: price.js
<<<<<<< SEARCH
  return price + 10;
=======
  return ${replace};
>>>>>>> REPLACE

Test: price-tests.js
- adds tax
`;
}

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
  return captureExitCode(() => runCli({ rootDir: fixturesDir, reporters: [], ...config }));
}

async function runMutations({ inputText='', ...config }={}) {
  let output = new OutputMock();
  let input = Readable.from([inputText]);
  let exitCode = await captureExitCode(() => {
    return runMutationsCli({ rootDir: mutationFixturesDir, args: [], input, output, ...config });
  });

  return { exitCode, text: output.text };
}

async function captureRunCommand(config) {
  let runCommand;

  class ContextReporter {
    constructor(context) {
      runCommand = context.runCommand;
    }
  }

  await runCli({ rootDir: fixturesDir, locationsToRun: [], reporters: [ContextReporter], ...config });
  return runCommand;
}

jutest.describe("runCli", { startsWorker: true }, s => {
  s.test("sets failure exit code if run was not successful", async t => {
    t.equal(await captureRunExitCode({ locationsToRun: ['broken.js'] }), 1);
  });

  s.test("keeps exit code if run was successful", async t => {
    t.equal(await captureRunExitCode({ locationsToRun: [] }), undefined);
  });

  s.test("detects run command unless it is configured", async t => {
    t.equal(await captureRunCommand(), detectRunCommand());
    t.equal(await captureRunCommand({ runCommand: 'custom' }), 'custom');
  });
});

jutest.describe("runMutationsCli", { startsWorker: true }, s => {
  s.test("runs mutations from the input", async t => {
    let { exitCode, text } = await runMutations({ inputText: detectedMutation });

    t.equal(exitCode, undefined);
    t.includes(text, "changed tax: verified");
  });

  s.test("sets failure exit code if tests did not detect mutations", async t => {
    let { exitCode, text } = await runMutations({ inputText: undetectedMutation });

    t.equal(exitCode, 1);
    t.includes(text, "changed tax: not verified");
  });

  s.test("prefers configured cases over the input", async t => {
    let { exitCode } = await runMutations({ casesText: detectedMutation, inputText: undetectedMutation });
    t.equal(exitCode, undefined);
  });

  s.test("shows usage when asked for help", async t => {
    let { exitCode, text } = await runMutations({ args: ['--help'] });

    t.equal(exitCode, undefined);
    t.includes(text, "Usage:");
  });

  s.test("fails and shows usage when there are no cases", async t => {
    let { exitCode, text } = await runMutations({ inputText: "\n" });

    t.equal(exitCode, 1);
    t.includes(text, "Usage:");
  });

  s.test("doesn't wait for input from the terminal", async t => {
    let input = new Readable({ read() {} });
    input.isTTY = true;
    let { exitCode, text } = await runMutations({ input });

    t.equal(exitCode, 1);
    t.includes(text, "Usage:");
  });

  s.test("fails and shows usage when there are unexpected arguments", async t => {
    let { exitCode, text } = await runMutations({ args: ['cases.txt'], inputText: detectedMutation });

    t.equal(exitCode, 1);
    t.includes(text, "Unexpected arguments: cases.txt");
    t.includes(text, "Usage:");
  });
});
