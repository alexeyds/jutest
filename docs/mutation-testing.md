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

The number before each title is its line. The command at the end runs only the cases without failed tests, for example after you add the missing assertions. Output:

```
./mutations/price.txt

  :4 tax is not added
    Noticed: 1/4 tests failed

    AssertionFailedError
      - addTax() adds tax to the price

  :12 discount is ignored
    NOT NOTICED: 0/4 tests failed

  Never failed:
    - addTax() returns the price when tax is zero
    - applyDiscount() returns the price without a discount
    - applyDiscount() accepts a zero discount

Total: 2, Not noticed: 1

yarn jutest run-mutations ./mutations/price.txt:12 # 1 not noticed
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

A line above the first case selects the whole file.

`--verbose` shows the full errors of all failed tests instead of grouping them, and doesn't shorten any lists. Use it to check that tests fail for the right reason, usually for a few cases selected by line:

```
./mutations/price.txt

  :4 tax is not added
    Noticed: 1/4 tests failed

    - addTax() adds tax to the price
      expected: 120
           got: 100

      (operator: equal)

      t.equal(addTax(100, 20), 120);
        at ./tests/price.test.js:6:7
```

Other options are the same as for [`jutest`](guide.md#running-tests), and apply to the tests.

1. All files and the selected cases are checked. The syntax of the whole file has to be valid, even if only one of its cases is selected. If any of them is invalid, its errors are printed and nothing is run.
2. Tests of all files are run without mutations. If anything fails, the failures are printed and mutations are not run.
3. Tests of each file are run with the mutations of each of its cases, separately from other cases.

## Results

Failed tests are grouped by error. All failed assertions are in the `AssertionFailedError` group. Other errors, such as a `TypeError` or a timeout, can mean that the mutation broke the code before the test could check its behavior. Long lists of tests are shortened.

| Output | Meaning |
|---|---|
| `Noticed: 1/4 tests failed` | at least one test failed with this mutation. The total is the number of tests that pass without it, skipped tests aren't counted |
| `NOT NOTICED: 0/4 tests failed` | tests don't check the behavior that was mutated, or the mutation doesn't change it |
| `1 couldn't run` | added to the status if some tests have no result, for example because their file failed to load. The mutation has probably broken the code before the tests could check it |
| `Errors outside of tests` | for example, a test file that couldn't be loaded because mutated code has a syntax error. Locations marked with `(mutated)` are in the mutated code, so their line numbers can differ from the file on disk |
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
| `testRunnerConfig` | `{}` | options for running tests, the same as in the [configuration](guide.md#configuration) of `jutest` except for `locations` and `verbose` |

`rootDir` and `output` in `testRunnerConfig` are used for mutations as well. Its `reporters` only print the failures of tests that fail without mutations, and only their `onRunEnd` is called. They get the same `verbose` as mutations. Its `runCommand` is the command for running these tests again, `jutest` by default.

[Preprocessors](guide.md#preprocessors) have to compile the source they get from `nextLoad`. If they read files on their own, mutations won't have any effect.
