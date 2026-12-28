# Extending jutest

## Custom assertions

Any function that throws is an assertion, so a helper that uses `t` is often enough:

```js
function assertValidUser(t, user) {
  t.match(user.email, /@/);
  t.assert(user.name);
}
```

### Matchers

All built-in assertions are made with matchers. Unlike helpers, they show their own expected and actual values, point the failure to the line in the test and can be negated:

```js
import { ComparisonMatcher } from "jutest/assertions";

export let approxEqual = new ComparisonMatcher("approxEqual", {
  compare: (actual, expected) => Math.abs(actual - expected) < 0.00001,
});

export let notApproxEqual = approxEqual.negate("notApproxEqual");
```

`t.extend` returns new assertions with both the built-in ones and yours. `t` itself doesn't change:

```js
jutest.test("adds fractions", t => {
  let assertions = t.extend([approxEqual, notApproxEqual]);

  assertions.approxEqual(0.1 + 0.2, 0.3);
  assertions.notApproxEqual(0.1, 0.2);
});
```

To add assertions to `t` itself, use `s.extendAssertions` in a suite or a [shared instance](guide.md#sharing-hooks-between-files):

```js
import { jutest as baseJutest } from "jutest";
import { approxEqual } from "./matchers.js";

export let jutest = baseJutest.configureNewInstance(s => {
  s.extendAssertions([approxEqual]);
});
```

They are available in all tests of the suite or the instance, including nested suites, `assertBeforeTest` and `assertAfterTest`. If several matchers have the same name, the one from the innermost suite is used, which also lets you replace built-in assertions. Only async matchers, which are added to `t.async`, can be named `extend` or `async`.

In TypeScript, assertions added this way have to be declared:

```ts
declare module "jutest" {
  interface Assertions {
    approxEqual: (actual: number, expected: number) => void;
  }
}
```

### Matcher types

**`new ComparisonMatcher(name, { compare, describe })`** passes when `compare(...args)` returns a truthy value. The failure shows the first two arguments as actual and expected. To show something else, return `{ actual, expected }` from `describe(...args)`.

**`new ErrorMatcher(name, { match })`** calls the function it's given and passes when `match(error, expected)` returns a truthy value. `ErrorMatcher.async` does the same for promises and async functions, its assertions are added to `t.async`:

```js
import { ErrorMatcher } from "jutest/assertions";

let hasCode = (error, code) => error.code === code;

let throwsCode = new ErrorMatcher("throwsCode", { match: hasCode });
let rejectsWithCode = ErrorMatcher.async("rejectsWithCode", { match: hasCode });

jutest.test("missing user", async t => {
  let assertions = t.extend([throwsCode, rejectsWithCode]);

  assertions.throwsCode(() => findUser(-1), 404);
  await assertions.async.rejectsWithCode(fetchUser(-1), 404);
});
```

**Any object** with `name`, `isAsync` and `run(...args)` is a matcher too. Use it for custom messages:

```js
import { AssertionFailure } from "jutest/assertions";

let isEven = {
  name: "isEven",
  isAsync: false,
  run: number => {
    let passed = number % 2 === 0;
    let message = `expected ${number} to be even`;

    return { passed, failure: passed ? null : AssertionFailure.message({ operator: "isEven", message }) };
  },
};
```

`run` has to return a promise if `isAsync` is `true`.

To compare values the way built-in assertions do, use `predicates` from `jutest/assertions`: `isSame`, `doesInclude`, `doesMatch` and `doesErrorMatch`. They take the same arguments and return a boolean.

## Custom reporters

A reporter is a class with any of the [hooks](#reporter-hooks) below:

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

Add it to `reporters` in your [command](guide.md#configuration), with or without options:

```js
import { runCli } from "jutest/cli";
import { reporterPresets } from "jutest/reporters";
import { SlowTestsReporter } from "./slow-tests-reporter.js";

await runCli({
  locations: ["tests"],
  reporters: [
    ...reporterPresets.progressReporterPreset,
    [SlowTestsReporter, { threshold: 100 }],
  ],
});
```

`progressReporterPreset` is an array of all built-in reporters: `ProgressReporter`, `SkippedTestsReporter`, `FailedTestsReporter`, `RunErrorsReporter`, `SummaryReporter` and `RerunnableLocationsReporter`. To only use some of them, import them from `jutest/reporters`.

The first argument of the constructor has:

| Property | Description |
|---|---|
| `output.write(text)` | prints text as is, without adding a newline |
| `output.style(format, text)` | adds a [style](https://nodejs.org/api/util.html#utilstyletextformat-text-options) such as `"red"`, if colors are supported |
| `rootDir` | absolute path of the root directory |
| `runCommand` | command that runs the tests |

### Reporter hooks

| Hook | Called |
|---|---|
| `onRunStart(runManifest)` | once, before test files are loaded |
| `onTestPlanUpdate(testTree)` | when all files are loaded |
| `onTestNodeStart(node, testTree)` | before each file, suite and test |
| `onTestNodeEnd(nodeResult, testTree)` | after each file, suite and test |
| `onError({ title, error })` | on an error outside of tests, `error` can be `null` |
| `onRunEnd(runResult)` | once, at the end |

Hooks can be async and are called one at a time. If a hook throws, the error is printed and the reporter is turned off, but test results aren't affected.

### Reporter data

These are the most useful properties. Everything is plain data, paths are absolute and durations are in milliseconds. The full list is in the TypeScript types exported from `jutest/reporters`.

| Object | Properties |
|---|---|
| `runResult` | `success`, `duration`, `testCounts`, `testResults` (results of tests by id), `errors` (errors outside of tests), `testTree` |
| `runResult.testCounts` | `total`, `passed`, `failed`, `skipped`, `notRun` |
| `nodeResult` | `node`, `status` (`"passed"`, `"failed"` or `"skipped"`), `errors`, `duration` |
| `node` | `type` (`"file"`, `"suite"` or `"test"`), `id`, `parentId`, `name`, `fullName`, `names` (parts of the full name), `tags`, `location` (`{ file, line, column }` or `null`) |
| `testTree` | `rootIds` (ids of files), `childIds` (by parent id), `nodes` (by id) |
| `runManifest` | `testFiles`, `testLines`, `includeTags`, `excludeTags`, `seed` |
| `error` | `message`, `header` (name and message), `stack`, `assertionFailure` (`null` for other errors) |

## Runner

`Runner` runs tests from code and returns the `runResult` described [above](#reporter-data). Unlike `runCli`, it doesn't read command line arguments or set the exit code:

```js
import { Runner } from "jutest/runner";

let runner = await Runner.init({ locations: ["tests"], reporters: [] });
let { success, testCounts } = await runner.run();

console.log(success, testCounts.failed);
```

It accepts the same [configuration](guide.md#configuration).

If any of the locations is invalid, such as a missing file, or there are no test files in them, no tests are run. The result then has `success: false` and the reasons in `errors`, and reporters get an empty `runManifest`.

## MutationRunner

`MutationRunner` runs [mutation cases](mutation-testing.md#case-format) from code:

```js
import { MutationRunner } from "jutest/mutation-runner";

let runner = await MutationRunner.init({ casesText });
let { success, baselineRunResult, mutationCaseResults } = await runner.run();
```

`baselineRunResult` is the `runResult` of tests without mutations. If it's not successful, `mutationCaseResults` is empty. If any of the cases are invalid, only `{ success: false }` is returned.
