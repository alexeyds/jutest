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
- adds tax to the price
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

**`Test: <file>`** is followed by one or more test names, each on its own line starting with `- `.

Use the test's own name. If several tests in the file have it, add the name of its suite:

```js
jutest("Cart", s => {
  s.describe("#total", s => {
    s.test("includes discount", t => {});
  });
});
```

| Name | Matches |
|---|---|
| `includes discount` | yes, unless another test in the file has the same name |
| `#total includes discount` | yes |
| `Cart#total includes discount` | yes, this is the full name that is printed in results |
| `includes` or `Cart includes discount` | no, names can't be shortened or left out in the middle |

Names are joined with spaces, except before `.`, `#` and `:`. If tests have the same full name, all of them have to fail.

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
- subtracts discount

Test: tests/cart.test.js
- #total includes discount
```

## Results

1. The format and mutations of all cases are checked. If any case is invalid, nothing is run.
2. All listed test files are run without mutations. If anything fails, mutations are not run.
3. Test names are checked. If any of them isn't found or matches several tests, mutations are not run.
4. The test files of each case are run with its mutations, separately from other cases.

Test files are always run as a whole, and tests that aren't listed can either pass or fail. A case is **verified** if every listed test failed, every mutated file was loaded and there were no errors outside of tests.

| Output | Meaning |
|---|---|
| `failed as expected` | the test failed, its error is printed below |
| `still passes` | the test doesn't notice the mutation, or the mutation doesn't change behavior |
| `did not run` | the test was missing from the run with mutations, usually because the run stopped early or the file couldn't be loaded |
| `skipped` | the test is skipped |
| `never loaded` | none of the case's test files import the mutated file |
| `Errors:` | an error outside of tests, for example mutated code with a syntax error |
| `Some mutation cases are invalid` | cases with a wrong format, file path, search text or test name are listed with the reason. Wrong test names are listed with similar or matching full names |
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
