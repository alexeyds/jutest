# Configuration

There is no config file. Each command of jutest has a function in `jutest/cli` that takes options, so you can write your own command with different defaults:

- [Running tests](#running-tests): `runCli`
- [Mutation testing](#mutation-testing): `runMutationsCli`
- [Running scenarios](#running-scenarios): `runScenariosCli`

All of them can load a [setup file](#setup-file), for example to register a [preprocessor](#preprocessors) for JSX.

## Running tests

To change the defaults, write your own command, such as `bin/test`:

```js
#!/usr/bin/env node

import { runCli } from "jutest/cli";

await runCli({
  locations: ["tests"],
  runCommand: "yarn test",
});
```

Make it executable with `chmod +x bin/test` and add it to the scripts in `package.json` as `"test": "./bin/test"`. It accepts the same arguments as `jutest`, and they take priority over the config: `yarn test tests/cart.test.js:12` only runs that test.

| Option | Default | Description |
|---|---|---|
| `locations` | `[]` | locations of tests |
| `rootDir` | `process.cwd()` | directory that relative paths are resolved from |
| `includeFilePatterns` | `["*.{test,spec}.*"]` | globs for files to run in directories |
| `excludePaths` | `["node_modules"]` | globs for files and directories to ignore |
| `includeTags`, `excludeTags` | `{}` | same as `--tags` and `--exclude-tags`: `{ type: ["unit", "api"], slow: true }` |
| `order` | `"random"` | `"random"` or `"defined"` |
| `seed` | random number | seed for the random order |
| `setupFile` | `null` | [module to load](#setup-file) before test files |
| `testTimeout` | `5000` | time limit for a test and its setups, in milliseconds |
| `fileLoadTimeout` | `30000` | how long loading a file can block the thread, in milliseconds |
| `reporters` | `reporterPresets.progressReporterPreset` | list of reporters, see [custom reporters](extending.md#custom-reporters) |
| `output` | stderr | where reporters write to |
| `verbose` | `false` | same as `--verbose` |
| `runCommand` | detected | command to show for running failed tests again |

Globs without a slash match names at any depth, globs with a slash match paths from `rootDir`.

## Mutation testing

To change the defaults, write your own command, such as `bin/check-mutations`:

```js
#!/usr/bin/env node

import { runMutationsCli } from "jutest/cli";

await runMutationsCli({
  locations: ["mutations"],
  runCommand: "yarn check-mutations",
  testRunnerConfig: {
    setupFile: "tests/support/setup.js",
    runCommand: "yarn test",
  },
});
```

It accepts the same arguments as `jutest run-mutations`, and they take priority over the config.

| Option | Default | Description |
|---|---|---|
| `locations` | `[]` | locations of mutations |
| `includeFilePatterns` | `["*.txt"]` | globs for files with mutations in directories |
| `excludePaths` | `["node_modules"]` | globs for files and directories to ignore |
| `verbose` | `false` | same as `--verbose` |
| `runCommand` | detected | command to show in usage and for running cases again |
| `testRunnerConfig` | `{}` | options of [`runCli`](#running-tests), except for `locations` and `verbose` |

`rootDir` and `output` in `testRunnerConfig` are used for mutations as well. Its `reporters` only print the failures of tests that fail without mutations, and only their `onRunEnd` is called. They get the same `verbose` as mutations. Its `runCommand` is the command for running these tests again, `jutest` by default.

[Preprocessors](#preprocessors) have to compile the source they get from `nextLoad`. If they read files on their own, mutations won't have any effect.

## Running scenarios

To change the defaults, write your own command, such as `bin/scenarios`:

```js
#!/usr/bin/env node

import { runScenariosCli } from "jutest/cli";

await runScenariosCli({
  locations: ["scenarios"],
  setupFile: "tests/support/preprocessor.js",
});
```

It accepts the same arguments as `jutest run-scenarios`. Locations given there replace the configured ones.

| Option | Default | Description |
|---|---|---|
| `locations` | `["."]` | files and directories with scenarios. If there's only one, names in the list are relative to it |
| `rootDir` | `process.cwd()` | directory that relative paths are resolved from, and that scenarios run in |
| `includeFilePatterns` | `["*.scenario.*"]` | globs for scenarios in directories |
| `excludePaths` | `["node_modules"]` | globs for files and directories to ignore |
| `setupFile` | `null` | module to load before every scenario |
| `output` | stderr | where the list and other text of the command are written to |
| `runCommand` | detected | command to show in usage |

`setupFile` is passed to `node` with `--import`, so it's loaded again for every scenario. Use it to register a [preprocessor](#preprocessors), such as the one for JSX. If tests need the same one, keep it in a separate file and import it in their setup file.

## Setup file

`setupFile` is loaded once, before any test files. Use it to register compilers or to prepare global state:

```js
await runCli({
  locations: ["tests"],
  setupFile: "tests/support/setup.js",
});
```

All test files run in one worker thread, separate from the command. Globals set in `bin/test` aren't available in tests, while globals and modules loaded by tests are shared between files.

## Preprocessors

Node.js removes types on its own, so `.ts` files work without any configuration, within its [usual limits](https://nodejs.org/api/typescript.html): imports need file extensions, and enums and `.tsx` files aren't supported.

For anything else, register a preprocessor in the [setup file](#setup-file). [tsx](https://tsx.is) is the simplest one, it uses esbuild and supports all of TypeScript and JSX:

```js
import { register } from "tsx/esm/api";

register();
```

Other preprocessors can be added with Node's [`registerHooks`](https://nodejs.org/api/module.html#moduleregisterhooksoptions). For example, Babel:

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

Keep source maps inline, or failures will point to wrong lines. Keep ES modules as they are, for example with `modules: false` in `@babel/preset-env`.

`@babel/register`, `esbuild-register` and other `require` hooks don't work, because test files are loaded as ES modules.
