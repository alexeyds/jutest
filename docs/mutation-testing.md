# Mutation testing

`jutest-mutations` applies the mutations you write to the code and checks that the tests you list fail with them. Files on disk are never changed. It doesn't generate mutations or calculate a score.

## Example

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

Output:

```
Mutations:

  1) tax is not added: verified

     Mutate: ./lib/price.js (applied)

     Test: ./tests/price.test.js (1 of 1 listed tests failed, 1 of 4 in total)
     - addTax() adds tax to the price: failed as expected

         expected: 120
              got: 100

         (operator: equal)

         t.equal(addTax(100, 20), 120);
           at ./tests/price.test.js:6:7

Total: 1, Not verified: 0
```

## Case format

Input can have any number of cases. Each one is a `# title` followed by at least one `Mutate:` and one `Test:` block, in any order. Paths are relative to the root directory, which is the current one by default. Quote `'EOF'`, or the shell will change `$` and backticks in the code.

**`Mutate: <file>`** is followed by one or more search blocks:

- The search text has to match the file exactly, including indentation, and be found in it only once. Add surrounding lines to make it unique.
- An empty replacement deletes the code.
- Blocks for the same file are applied in order, each one to the result of the previous one.

**`Test: <file>`** is followed by one or more full test names, each on its own line starting with `- `.

A full name is made of the names of all parent suites and the test, joined with spaces. Names that start with `.`, `#` or `:` are joined without a space:

```js
jutest("Cart", s => {
  s.describe("#total", s => {
    s.test("includes discount", t => {});
  });
});
```

This test is `Cart#total includes discount`. `s.addName` and [shared instances](guide.md#sharing-hooks-between-files) can add to the name as well. Failed tests are always printed with their full names.

A case can mutate multiple files and list tests from multiple files. All of its mutations are applied together:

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

## Results

1. All cases are validated. If any of them is invalid, nothing is run.
2. All listed test files are run without mutations. If anything fails, mutations are not run.
3. The test files of each case are run with its mutations, separately from other cases.

Test files are always run as a whole, and tests that aren't listed can either pass or fail. A case is **verified** if every listed test failed, every mutated file was loaded and there were no errors outside of tests.

| Output | Meaning |
|---|---|
| `failed as expected` | the test failed, its error is printed below |
| `still passes` | the test doesn't notice the mutation, or the mutation doesn't change behavior |
| `not found or did not run` | no test in this file has exactly this full name, or the run stopped before it |
| `skipped` | the test is skipped |
| `never loaded` | none of the case's test files import the mutated file |
| `Errors:` | an error outside of tests, for example mutated code with a syntax error |
| `Some mutation cases are invalid` | cases with a wrong format, file path or search text are listed with the reason |
| `Mutations were not run` | tests fail without mutations, their failures are printed above |

`failed as expected` doesn't mean that the test failed for the right reason. Any error counts, including a timeout or a `TypeError` from code that the mutation broke. The printed error shows whether it was the test's own assertion.

Exit code is 0 if all cases are verified, and 1 otherwise.

## Custom command

`jutest-mutations` doesn't use the [configuration](guide.md#configuration) from your test command. If tests need a [setup file](guide.md#setup-file) or other options, create a separate command, such as `bin/check-mutations`:

```js
#!/usr/bin/env node

import { runMutationsCli } from "jutest/cli";

await runMutationsCli({
  setupFile: "tests/support/setup.js",
});
```

It accepts `rootDir`, `setupFile`, `testTimeout`, `fileLoadTimeout`, `output` and `runCommand`.

[Preprocessors](guide.md#preprocessors) have to compile the source they get from `nextLoad`. If they read files on their own, mutations won't have any effect.

To run cases from code, see [MutationRunner](extending.md#mutationrunner).
