# Running tests

- [Command line](#command-line)
- [Custom command](#custom-command)
- [Configuration](#configuration)
- [Setup file](#setup-file)
- [TypeScript, Babel and other compilers](#typescript-babel-and-other-compilers)
- [Timeouts](#timeouts)
- [How tests are run](#how-tests-are-run)
- [Running from code](#running-from-code)

## Command line

```
jutest [options] [locations]
```

| Option | Description |
|---|---|
| `--tags <tag>` | only run tests with this tag |
| `--exclude-tags <tag>` | don't run tests with this tag |
| `--order <order>` | `random` (default) or `defined` |
| `--seed <number>` | repeat the random order of a previous run |
| `-h`, `--help` | show usage |

Exit code is 0 if the run was successful. It's 1 if any test failed or if there were errors outside of tests, such as a file that can't be loaded.

### Locations

| Location | What runs |
|---|---|
| `tests` | all test files in the directory and its subdirectories |
| `tests/user.test.js` | one file |
| `tests/user.test.js:12` | the nearest test or suite at line 12 or above it |
| `tests/user.test.js:12,40` | same for multiple lines |

You can pass multiple locations. Without any locations nothing is run, and the run is considered successful.

In directories, only files like `user.test.js` or `user.spec.ts` are run. Files that are passed directly can have any name.

### Tags

```
jutest tests --tags api
jutest tests --tags type=unit --tags type=api
jutest tests --exclude-tags slow
```

`--tags api` matches `{ api: true }`, and `--tags type=api` matches `{ type: "api" }`. Tests with **any** of the given tags are run. Excluded tags always win.

Tests that don't match are left out of the run and are not reported as skipped. Tags are ignored in files that are given with line numbers.

### Order

Both files and tests inside them are shuffled. The seed is printed after every run, pass it to `--seed` to get the same order again.

## Custom command

There is no config file. To change the defaults, write your own command, such as `bin/test`:

```js
#!/usr/bin/env node

import { runCli } from "jutest/cli";

await runCli({
  locationsToRun: ["tests"],
  runCommand: "yarn test",
});
```

Make it executable with `chmod +x bin/test` and add it to `package.json`:

```json
{
  "type": "module",
  "scripts": {
    "test": "./bin/test"
  }
}
```

It supports all of the command line options, and they take priority over the config. For example, `yarn test tests/user.test.js:12` replaces `locationsToRun` and only runs that test.

`runCli` also accepts `args`, `process.argv.slice(2)` by default. It sets `process.exitCode` and returns nothing.

## Configuration

All options are optional.

| Option | Default | Description |
|---|---|---|
| `locationsToRun` | `[]` | [locations](#locations) of tests |
| `rootDir` | `process.cwd()` | directory that all relative paths are resolved from |
| `includeTestFilePatterns` | `["*.{test,spec}.*"]` | globs for files to run in directories |
| `excludeTestPaths` | `["node_modules"]` | globs for files and directories to ignore |
| `includeTags` | `{}` | only run tests with any of these tags |
| `excludeTags` | `{}` | don't run tests with any of these tags |
| `order` | `"random"` | `"random"` or `"defined"` |
| `seed` | random number | seed for the random order |
| `setupFile` | `null` | [module to load](#setup-file) before test files |
| `testTimeout` | `5000` | [timeout](#timeouts) for a test, in milliseconds |
| `fileLoadTimeout` | `30000` | how long loading a file can block the thread, in milliseconds |
| `reporters` | `reporterPresets.progressReporterPreset` | list of [reporters](reporters.md) |
| `output` | stderr | where reporters write to, see [`output`](reporters.md#context) |
| `runCommand` | detected by `runCli` | command to show in the output for running failed tests again |

**Patterns** without a slash, such as `node_modules`, match names at any depth. Patterns with a slash, such as `tests/fixtures`, match paths from `rootDir`. A trailing slash matches directories only.

**Tags** can have multiple values: `{ type: ["unit", "api"], slow: true }`.

## Setup file

`setupFile` is loaded once, before any test files. Use it to register [compilers](#typescript-babel-and-other-compilers) or to prepare global state:

```js
import { runCli } from "jutest/cli";

await runCli({
  locationsToRun: ["tests"],
  setupFile: "tests/support/setup.js",
});
```

Tests run in a [separate thread](#how-tests-are-run), so globals and module hooks from `bin/test` itself aren't available to them. If the setup file throws, no tests are run and the run fails.

For something that has to run before each test, use a [shared instance](writing-tests.md#sharing-setups-between-files).

## TypeScript, Babel and other compilers

### TypeScript without a compiler

Node.js removes types on its own, so `jutest tests` can run `.ts` files without any configuration. Its [usual limits](https://nodejs.org/api/typescript.html) apply:

- imports need file extensions: `import { User } from "./user.ts"`
- syntax that generates code doesn't work, such as enums and parameter properties
- `.tsx` files aren't supported

### tsx

[tsx](https://tsx.is) has none of these limits and supports JSX. Install it and register it in the setup file, for example `tests/support/setup.js`:

```js
import { register } from "tsx/esm/api";

register();
```

### Babel and others

Use Node's [`registerHooks`](https://nodejs.org/api/module.html#moduleregisterhooksoptions) in the setup file:

```js
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { transformSync } from "@babel/core";

registerHooks({
  load(url, context, nextLoad) {
    if (!/\.(jsx|tsx?)$/.test(url) || url.includes("/node_modules/")) {
      return nextLoad(url, context);
    }

    let { source } = nextLoad(url, { ...context, format: "module" });
    let { code } = transformSync(String(source), { filename: fileURLToPath(url), sourceMaps: "inline" });

    return { format: "module", source: code, shortCircuit: true };
  },
});
```

- Compile the source returned by `nextLoad` instead of reading the file. Otherwise [mutation testing](mutation-testing.md) won't be able to change it.
- Keep source maps inline. Without them, failures point to wrong lines.
- Keep ES modules as they are, for example with `modules: false` in `@babel/preset-env`.
- `@babel/register` only works with `require`, so it doesn't compile ES modules.

## Timeouts

A test fails if it takes longer than `testTimeout`, 5 seconds by default. The `timeout` tag changes it for one test or suite:

```js
import { jutest } from "jutest";

jutest("report", { timeout: 20_000 }, s => {
  s.test("is generated", t => {
    t.assert(true);
  });
});
```

The timeout includes setups, `assertBeforeTest` and `assertAfterTest`, but not teardowns and cleanups. `Infinity` turns it off.

If a test blocks the thread, for example with an endless loop, jutest stops the whole run about a second after the timeout. That test fails and the remaining ones are not run. Timeouts of this kind are not applied while a debugger is attached.

## How tests are run

- All test files run in one worker thread, one test at a time. The command and reporters stay in the main thread.
- Modules are only loaded once per run, so their state is shared between test files.
- Files are loaded before the first test starts. If a file can't be loaded, the run fails but other files still run.
- `process.exit()` in a test stops the run with an error, and `process.chdir()` isn't available in worker threads.
- Timers and connections that tests leave open don't keep the run from finishing.
- Reports are written to stderr, `console.log` in tests writes to stdout.

## Running from code

`Runner` runs tests and returns the result. It doesn't parse arguments or set the exit code:

```js
import { Runner } from "jutest/runner";

let runner = await Runner.init({ locationsToRun: ["tests"], reporters: [] });
let { success, testCounts } = await runner.run();

console.log(success, testCounts.failed);
```

It accepts the same [configuration](#configuration), except that `runCommand` is `"jutest"` by default. See [run result](reporters.md#run-result) for what's returned.
