# Migrating from 1.x

Version 2 is a rewrite. Tests need few changes, but configuration and reporters are different.

- [Requirements](#requirements)
- [Tests](#tests)
- [Assertions](#assertions)
- [Command line](#command-line)
- [Configuration](#configuration)
- [Reporters](#reporters)

## Requirements

- Node.js 24 or newer.
- Jutest is now an ES module. `require("jutest")` still works.
- `jutest/runtime` and `jutest/types` are gone. Types are exported next to the code they describe, for example from `jutest/reporters`.

## Tests

| 1.x | 2.x |
|---|---|
| `s.setup((assigns, tags) => {})` | `s.setup((assigns, { tags }) => {})` |
| `s.teardown((assigns, tags) => {})` | `s.teardown((assigns, { tags }) => {})` |
| `tags.name` with the name of the test | removed |
| any tag values | only strings, numbers and booleans |
| teardowns run in the order they are defined | teardowns run in reverse order |

New: [`onCleanup`](writing-tests.md#teardowns-and-cleanups) in setups, [`test.skip` and `describe.skip`](writing-tests.md#skipping-tests).

Tests now run in a [worker thread](running-tests.md#how-tests-are-run), so globals set in `bin/test` aren't available to them. Move that code to a [setup file](running-tests.md#setup-file).

## Assertions

| 1.x | 2.x |
|---|---|
| `t.approxEqual`, `t.notApproxEqual` | removed, see the [matcher example](assertions.md#matchers) |
| `t.approxSame`, `t.notApproxSame` | removed |
| `t.doesNotInclude`, only in the 1.x docs | `t.excludes` |
| `t.match("foobar", "foo")` | `t.includes("foobar", "foo")`, `match` only takes regular expressions |
| `t.throws(fn, "TypeError")` matching the error's name | `t.throws(fn, TypeError)` |
| `t.throws(fn, /^TypeError: message/)` | `t.throws(fn, /^message/)`, only the message is matched |
| `import { AssertionFailedError } from "jutest"` | `import { AssertionFailedError } from "jutest/assertions"` |
| `new AssertionFailedError("message")` | `new AssertionFailedError({ failure: AssertionFailure.message({ operator, message }) })` |

`t.includes` now compares items by their contents and also works with sets, maps and [plain objects](assertions.md#includes). `t.throws` and `t.async.rejects` also accept a function that checks the error.

## Command line

| 1.x | 2.x |
|---|---|
| `--onlyIncludeTags` | `--tags` |
| `--excludeTags` | `--exclude-tags` |
| `--tags api slow` | `--tags api --tags slow` |
| `tests/user.test.js:4:10` for two lines | `tests/user.test.js:4,10` |
| `--version`, `-v` | removed |

- A line number now runs the nearest test at the line or above it. It used to require the exact line.
- `--tags` and `--exclude-tags` now work together. `--tags` used to turn the other one off.

## Configuration

`initRuntime` and `initCLI` are replaced with `runCli`, which parses the arguments on its own.

Before:

```js
const { initRuntime, initCLI } = require("jutest/runtime");

initRuntime({
  locationsToRun: ["tests"],
  jutestRunCommand: "bin/test",
  onlyIncludeTags: { type: "unit" },
  ...initCLI().runtimeConfig,
});
```

After:

```js
import { runCli } from "jutest/cli";

await runCli({
  locationsToRun: ["tests"],
  runCommand: "bin/test",
  includeTags: { type: "unit" },
});
```

| 1.x | 2.x |
|---|---|
| `jutestRunCommand` | `runCommand`, detected by default |
| `onlyIncludeTags` | `includeTags` |
| `excludeTestFilePatterns`, `excludeTestDirectoryPaths` | `excludeTestPaths` |
| `includeTestFilePatterns: ["*.(test\|spec).*"]` | `includeTestFilePatterns: ["*.{test,spec}.*"]` |
| `stdout` function | `output` object with `write` and `style` |
| `trackedSourcePaths`, `ignoredSourcePaths` | removed |
| `require("@babel/register")` in `bin/test` | [module hooks](running-tests.md#babel-and-others) in `setupFile` |
| `esbuild-register`, `ts-node` | [tsx](running-tests.md#tsx) or Node's own TypeScript support |
| `reporterPresets` from `jutest/runtime` | `reporterPresets` from `jutest/reporters` |

## Reporters

| 1.x | 2.x |
|---|---|
| `static initializeReporter(config, eventEmitter)` | `constructor(context, options)` |
| `eventEmitter.on("test-start", fn)` | `onTestNodeStart(node)` |
| `eventEmitter.on("test-end", fn)`, `"test-skip"` | `onTestNodeEnd({ node, status })` |
| `"file-start"`, `"suite-start"` and `-end` events | same hooks, check `node.type` |
| `finishReporting(runSummary)` | `onRunEnd(runResult)` |

The data has changed as well, see [Reporters](reporters.md#data).
