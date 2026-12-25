# Mutation testing

`jutest-mutations` checks that your tests fail when you deliberately break the code. A test that still passes isn't testing what you think it is.

Unlike other mutation testing tools, it doesn't generate mutations or calculate a score. You write the mutations and list the tests that should catch them. It's quick enough to use right after writing a test, both for people and for coding agents.

- [Example](#example)
- [Case format](#case-format)
- [Results](#results)
- [Custom command](#custom-command)
- [Running from code](#running-from-code)

## Example

`lib/price.js`:

```js
export function addTax(price, tax) {
  return price + tax;
}
```

`tests/price.test.js`:

```js
import { jutest } from "jutest";
import { addTax } from "../lib/price.js";

jutest("addTax()", s => {
  s.test("adds tax to the price", t => {
    t.equal(addTax(100, 20), 120);
  });
});
```

Cases are read from stdin:

```
yarn jutest-mutations <<'EOF'
# tax is not added

Mutate: lib/price.js
<<<<<<< SEARCH
  return price + tax;
=======
  return price;
>>>>>>> REPLACE

Test: tests/price.test.js
- addTax() adds tax to the price
EOF
```

The test fails with this mutation, so the case is verified:

```
Mutations:

  1) tax is not added: verified

     Mutate: ./lib/price.js (applied)

     Test: ./tests/price.test.js (1 of 1 listed tests failed, 1 of 1 in total)
     - addTax() adds tax to the price: failed as expected

         expected: 120
              got: 100

         (operator: equal)

         t.equal(addTax(100, 20), 120);
           at ./tests/price.test.js:6:7

Total: 1, Not verified: 0
```

Files on disk are never changed.

## Case format

You can pass any number of cases. Each one starts with a `# title` and needs at least one `Mutate:` and one `Test:` block, in any order. All paths are relative to the root directory.

**`Mutate:`** is followed by a file and one or more search blocks.

- The search text must match the file exactly, including indentation, and be found in it exactly once. Add surrounding lines to make it unique.
- Multiple blocks for the same file are applied one after another.
- Leave the replacement empty to delete code.

**`Test:`** is followed by a file and one or more test names, each starting with `- `.

- Use [full names](writing-tests.md#names), including names of suites. Failed tests are printed with their full names.

One case can break multiple files and list tests from multiple files:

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

Test: tests/price.test.js
- withDiscount() subtracts discount

Test: tests/cart.test.js
- Cart#total includes discount
```

All mutations of a case are applied together. To check them separately, write a case for each.

## Results

First, all listed test files are run without mutations. If anything in them fails, mutations are not run. Then the files of each case are run with its mutations.

A case is **verified** when:

- every listed test failed
- every mutated file was loaded
- there were no errors outside of tests

Other tests in the same files can either pass or fail.

| Result | What it means |
|---|---|
| `still passes` | the test doesn't notice the mutation: improve the test, or check that the mutation really changes behavior |
| `not found or did not run` | the name is wrong or not full |
| `skipped` | the test is skipped |
| `never loaded` | tests don't import the mutated file |
| `Errors:` | the mutated code can't be loaded, usually because of a syntax error |

Exit code is 0 if all cases are verified, and 1 otherwise. Invalid cases are listed with the reason, and nothing is run until all of them are fixed.

## Custom command

`jutest-mutations` doesn't know about the config in your `bin/test`. If your tests need a [setup file](running-tests.md#setup-file), create a separate command, such as `bin/check-mutations`:

```js
#!/usr/bin/env node

import { runMutationsCli } from "jutest/cli";

await runMutationsCli({
  setupFile: "tests/support/setup.js",
});
```

| Option | Default | Description |
|---|---|---|
| `casesText` | read from `input` | text with the cases |
| `input` | `process.stdin` | stream to read the cases from |
| `args` | `process.argv.slice(2)` | arguments, only `--help` is supported |
| `runCommand` | detected | command to show in usage |

`rootDir`, `setupFile`, `testTimeout`, `fileLoadTimeout` and `output` work the same way as in the [main configuration](running-tests.md#configuration).

Compilers have to use the source they get from Node.js and not read files on their own, see [Babel and others](running-tests.md#babel-and-others).

## Running from code

```js
import { MutationRunner } from "jutest/mutation-runner";

let casesText = `
# tax is not added

Mutate: lib/price.js
<<<<<<< SEARCH
  return price + tax;
=======
  return price;
>>>>>>> REPLACE

Test: tests/price.test.js
- addTax() adds tax to the price
`;

let runner = await MutationRunner.init({ casesText });
let { success, mutationCaseResults } = await runner.run();

console.log(success, mutationCaseResults?.map(result => result.success));
```

`run()` returns `{ success, baselineRunResult, mutationCaseResults }`, or only `{ success: false }` if the cases are invalid. `baselineRunResult` is a [run result](reporters.md#run-result) without mutations. If it's not successful, `mutationCaseResults` is empty.
