# Reporters

Reporters print the progress and the results of a run.

- [Built-in reporters](#built-in-reporters)
- [Choosing reporters](#choosing-reporters)
- [Custom reporters](#custom-reporters)
- [Data](#data)

## Built-in reporters

All of them are exported from `jutest/reporters` and used by default, in this order:

| Reporter | Prints |
|---|---|
| `ProgressReporter` | a symbol for every finished test: `.` passed, `F` failed, `*` skipped |
| `SkippedTestsReporter` | names and locations of skipped tests |
| `FailedTestsReporter` | errors of failed tests |
| `RunErrorsReporter` | errors outside of tests, such as files that can't be loaded |
| `SummaryReporter` | run time, tags, seed and test counts |
| `RerunnableLocationsReporter` | commands to run failed tests again |

`reporterPresets.progressReporterPreset` is an array with all of them.

## Choosing reporters

Pass `reporters` to your [command](running-tests.md#custom-command). An item is either a class or an array of a class and its options:

```js
import { runCli } from "jutest/cli";
import { reporterPresets } from "jutest/reporters";
import { SlowTestsReporter } from "./slow-tests-reporter.js";

await runCli({
  locationsToRun: ["tests"],
  reporters: [
    ...reporterPresets.progressReporterPreset,
    [SlowTestsReporter, { threshold: 100 }],
  ],
});
```

## Custom reporters

A reporter is a class. Jutest creates it with `new Reporter(context, options)` and calls the hooks that it has:

```js
export class SlowTestsReporter {
  #output;
  #threshold;

  constructor({ output }, { threshold=500 }) {
    this.#output = output;
    this.#threshold = threshold;
  }

  onRunEnd({ testResults }) {
    let slowTests = Object.values(testResults).filter(({ duration }) => duration > this.#threshold);

    for (let { node, duration } of slowTests) {
      this.#output.write(`${this.#output.style("yellow", `${Math.round(duration)}ms`)} ${node.fullName}\n`);
    }
  }
}
```

### Hooks

All hooks are optional.

| Hook | Called |
|---|---|
| `onRunStart(runManifest)` | once, before test files are loaded |
| `onTestPlanUpdate(testTree)` | when all files are loaded |
| `onTestNodeStart(node, testTree)` | before a file, suite or test runs |
| `onTestNodeEnd(nodeResult, testTree)` | after a file, suite or test runs |
| `onError(runtimeError)` | on an error outside of tests |
| `onRunEnd(runResult)` | once, at the end |

- `onTestNodeStart` and `onTestNodeEnd` are also called for files and suites. Check `node.type` if you only need tests.
- Hooks can be async. They are always called in order, one reporter at a time, and the run doesn't end until they finish.
- If a hook throws, the error is printed and the reporter is turned off for the rest of the run. Test results are not affected.
- If the setup file fails to load, `onTestPlanUpdate` is not called.

### Context

| Property | Description |
|---|---|
| `output.write(text)` | prints text as is, add newlines yourself |
| `output.style(format, text)` | returns text with a [style](https://nodejs.org/api/util.html#utilstyletextformat-text-options) such as `"red"`, or unchanged if colors aren't supported |
| `rootDir` | absolute path of the root directory |
| `runCommand` | command that runs the tests |

You can replace `output` in the [configuration](running-tests.md#configuration) with any object that has these two methods, for example to write to a file.

## Data

Everything is plain data. All paths are absolute and all durations are in milliseconds. TypeScript types for it are exported from `jutest/reporters`.

### Run result

`RunResult` is passed to `onRunEnd` and returned from [`Runner`](running-tests.md#running-from-code).

| Property | Description |
|---|---|
| `success` | `false` if there are failed tests or errors |
| `duration` | duration of the whole run |
| `testCounts` | `{ total, passed, failed, skipped, notRun }` |
| `testResults` | results of tests by node id |
| `nodeResults` | results of files, suites and tests by node id |
| `errors` | errors outside of tests |
| `testTree` | all files, suites and tests |
| `fileLoadDurations` | how long each file took to load, by path |
| `loadedSourceOverrides` | files changed by [mutation testing](mutation-testing.md) |

`notRun` is only above zero when the run was stopped early.

### Test node

`TestNode` is a file, a suite or a test.

| Property | Description |
|---|---|
| `type` | `"file"`, `"suite"` or `"test"` |
| `id` | unique id |
| `parentId` | id of the parent node, `null` for files |
| `name` | own name, path for files |
| `fullName` | name with the names of all parent suites, path for files |
| `tags` | tags, including inherited ones |
| `location` | `{ file, line, column }` or `null` |

### Test node result

| Property | Description |
|---|---|
| `node` | the node |
| `status` | `"passed"`, `"failed"` or `"skipped"` |
| `errors` | [errors](#errors) of the test, always empty for files and suites unless the run was stopped early |
| `duration` | how long it took |

### Test tree

| Property | Description |
|---|---|
| `rootIds` | ids of files |
| `childIds` | ids of children by the id of their parent |
| `nodes` | nodes by id |

`location.file` can be a shared helper instead of the test file. To find the file a test belongs to, go up the tree:

```js
function findTestFile(testTree, node) {
  return node.parentId === null ? node.name : findTestFile(testTree, testTree.nodes[node.parentId]);
}
```

### Run manifest

| Property | Description |
|---|---|
| `testFiles` | files to run, in order |
| `testLines` | requested line numbers by file |
| `includeTags`, `excludeTags` | requested tags |
| `seed` | seed, `null` if the order is not random |

### Errors

Errors outside of tests are `{ title, error }`, where `error` can be `null`. Tests and `title` use the same kind of error:

| Property | Description |
|---|---|
| `message` | error message |
| `header` | text before the stack trace, usually the name and the message |
| `stack` | stack trace without the header, or `null` |
| `assertionFailure` | details of a failed assertion, or `null` for other errors |

`assertionFailure` has `operator`, the name of the assertion, and other properties that depend on its `kind`. Values are already formatted as text:

| `kind` | Properties |
|---|---|
| `"comparison"` | `negated`, `actual`, `expected` |
| `"error-mismatch"` | `wasErrorThrown`, `actual` (an error or `null`), `expected` |
| `"timeout"` | `timeout`, `lastError` (an error or `null`) |
| `"message"` | `message` |
