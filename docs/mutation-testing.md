# Mutation testing

`jutest run-mutations` applies the mutations you write to the code and shows which tests fail with them. Files on disk are never changed. It doesn't generate mutations or calculate a score.

## Example

`mutations/price.txt`:

```
Tests:
- tests/price.test.js

# tax is not added
Mutate: lib/price.js
<<<<<<< SEARCH
  return price + tax;
=======
  return price;
>>>>>>> REPLACE

# discount is ignored
Mutate: lib/price.js
<<<<<<< SEARCH
  return price - discount;
=======
  return price;
>>>>>>> REPLACE
```

```
yarn jutest run-mutations mutations/price.txt
```

The number before each title is its line. Output:

```
./mutations/price.txt

  :4 tax is not added: 1/4 tests failed
    AssertionFailedError
      - addTax() adds tax to the price

  :12 discount is ignored: NO TESTS FAILED, 4/4 passed

  Never failed:
    - addTax() returns the price when tax is zero
    - applyDiscount() returns the price without a discount
    - applyDiscount() accepts a zero discount

Total: 2, No tests failed: 1
  - ./mutations/price.txt: discount is ignored
```

## File format

A file has a list of tests, followed by any number of cases. Paths are relative to the root directory, which is the current one by default.

**`Tests:`** is a list of test files and directories, each on its own line starting with `- `. They are the same [locations](guide.md#running-tests) that `jutest` accepts, so `tests/price.test.js:12` works too. The list is required, goes above the first case and applies to all cases in the file. Each location should have at least one test file.

**`# title`** starts a case. Titles can't be repeated in the same file. Each case needs at least one `Mutate:` block.

**`Mutate: <file>`** is followed by one or more search blocks:

- The search text has to match the file exactly, including indentation, and be found in it only once. Add surrounding lines to make it unique.
- An empty replacement deletes the code.
- Blocks for the same file are applied in order, each one to the result of the previous one.

A case can mutate multiple files. All of its mutations are applied together:

```
# discount is ignored
Mutate: lib/price.js
<<<<<<< SEARCH
  return price - discount;
=======
  return price;
>>>>>>> REPLACE

Mutate: lib/cart.js
<<<<<<< SEARCH
  applyDiscount(cart);
=======
>>>>>>> REPLACE
```

## Running mutations

```
jutest run-mutations [options] [locations]
```

| Location | What runs |
|---|---|
| `mutations` | all `.txt` files in the directory |
| `mutations/price.txt` | one file |
| `mutations/price.txt:12` | the nearest case with its title at line 12 or above it |
| `mutations/price.txt:12,40` | same for multiple lines |

A line above the first case selects the whole file. Options are the same as for [`jutest`](guide.md#running-tests), and apply to the tests.

1. All files and the selected cases are checked. The syntax of the whole file has to be valid, even if only one of its cases is selected. If any of them is invalid, its errors are printed and nothing is run.
2. Tests of all files are run without mutations. If anything fails, the failures are printed and mutations are not run.
3. Tests of each file are run with the mutations of each of its cases, separately from other cases.

## Results

Failed tests are grouped by error. All failed assertions are in the `AssertionFailedError` group. Other errors, such as a `TypeError` or a timeout, can mean that the mutation broke the code before the test could check its behavior. Long lists of tests are shortened.

| Output | Meaning |
|---|---|
| `1/4 tests failed` | how many tests failed with this mutation, out of the ones that pass without it. Skipped tests aren't counted |
| `NO TESTS FAILED, 3/4 passed` | tests don't notice the mutation, the mutation doesn't change behavior, or tests couldn't run. If not all of them passed, the rest couldn't run |
| `Errors outside of tests` | for example, a test file that couldn't be loaded because mutated code has a syntax error. The source line under an error is read from the original file, so it can be wrong for mutated files |
| `Never loaded` | none of the tests import these mutated files |
| `Never failed` | tests that passed with every mutation in the file. It's not an error, and is only shown if all cases of the file were run |
| `Invalid mutations` | mutations that couldn't be read or applied, with the file and line to fix |
| `Mutations were not run` | mutations are invalid, or tests fail without them. The reason is printed above |

Exit code is 0 if at least one test failed with every mutation, and 1 otherwise.

## Configuration

To change the defaults, write your own command, such as `bin/check-mutations`:

```js
#!/usr/bin/env node

import { runMutationsCli } from "jutest/cli";

await runMutationsCli({
  locations: ["mutations"],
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
| `runCommand` | detected | command to show in usage |
| `testRunnerConfig` | `{}` | options for running tests, the same as in the [configuration](guide.md#configuration) of `jutest` except for `locations` |

`rootDir` and `output` in `testRunnerConfig` are used for mutations as well. Its `reporters` only print the failures of tests that fail without mutations, and only their `onRunEnd` is called. Its `runCommand` is the command for running these tests again, `jutest` by default.

[Preprocessors](guide.md#preprocessors) have to compile the source they get from `nextLoad`. If they read files on their own, mutations won't have any effect.
