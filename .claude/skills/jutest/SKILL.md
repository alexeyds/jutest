---
name: jutest
description: Write, change, run and verify jutest tests. Use whenever adding or editing tests, adding tests for new or changed code, fixing failing tests.
---

# Jutest tests

Read the docs before you start. Paths are relative to the project's root. Tests run on the published version of jutest, so use its docs instead of the ones in `docs`, which describe the code being developed:

- `node_modules/jutest-stable/docs/guide.md`: writing and running tests, assertions, hooks and tags. Always read it first.
- `node_modules/jutest-stable/docs/extending.md`: custom assertions and reporters. Only read it if you need to write or change them.

Jutest is not Jest: there are no globals, no `expect` and no `beforeAll`. Only use methods that are described in the guide, and don't guess the ones that aren't there.

## Which part to follow

- **[Writing tests](#writing-tests)**: when asked to write code or tests. It's done when all tests pass.

## Writing tests

1. Find existing tests for this code, so you extend them instead of duplicating them.
2. Follow the testing style from your instructions, including [Project preferences](#project-preferences) below. If they don't cover something, take it from the tests you found, or from one or two similar test files.
3. List the core behaviors to test. Base them on what the code is supposed to do, not only on what it does now.
4. Write a test for each behavior. Its name should describe the behavior, so that a failure makes sense without reading the test.
5. Run the tests and make them pass. If a test fails because of a bug in the code, don't change the test to accept it. Fix the bug if you're working on that code, otherwise report it.

What to test:

- Tests demonstrate and verify core behavior. Covering every branch is not a goal.
- Use the code the same way other components do. An internal module with a clear job of its own, such as a parser, can be tested directly.
- If that's not enough to test something important, try these in order and stop at the first one that works:
  1. Replace what's outside of the system: network, time, randomness.
  2. Make a small change that improves the code anyway, such as passing a dependency as an argument.
  3. Export or mock an internal part, and mention it in your report.

  Only change the code if you're working on it, otherwise suggest the change in your report.
- Test each behavior once, where it's implemented. Code that calls `calculator.run(command)` only needs one command to show that it's connected, the commands themselves belong in the calculator's tests.
- Split behavior into small steps, from the most basic result to special cases, with a test for each step. One example per step is usually enough. Only check several values in one test if the logic can't be split and a single value wouldn't prove that it works.
- Tests should be concise and readable on their own, without looking at the code or other tests.
- Code with placeholder values isn't done, even if all tests pass. Finish it if you're working on that code, otherwise report it.

When writing assertions:

- Use the most specific one: `t.equal(user.isAdmin, true)` instead of `t.assert(user.isAdmin)`, `t.same(items, ["a", "b"])` instead of checking the length.
- Pass the expected error to `t.throws` and `t.async.rejects`. Without it, any error passes, even a typo in the test.
- Write expected values out. Calculating them the same way as the code does repeats its bugs.
- `t.excludes`, `t.notEqual` and `t.notSame` also pass when the value is completely wrong. Check what the value is as well.

### Missing infrastructure

Some code can't be tested well without additional tools, such as request mocking or a renderer for components:

- If the project already has them, use them.
- If something small and local is enough, such as a fake passed as an argument or a temporary directory, write it.
- If it takes a new dependency or a setup shared by other tests, don't add it unless you were asked to. Test what you can without it, and report what's left untested and what it needs.

### Running tests

| Command | Use |
|---|---|
| `yarn test` | all tests |
| `yarn test tests/unit/specs/utils/deep-merge.test.js` | one file, add `:12` for a line |
| `yarn test --exclude-tags startsWorker` | all tests, except for the slow ones that start a worker |
| `yarn eslint tests/unit/specs/utils/deep-merge.test.js` | code style |

Running these commands is a part of this skill and doesn't need a separate permission.

Run only the affected files while working, and all tests once at the end.

### Project preferences

- Don't nest suites more than two levels deep: `describe` → `describe` → `test` is the limit. Put conditions in the test's name instead of adding a suite for them: `s.test("returns null for an empty cart")`, not `s.describe("when cart is empty")`.
- Build test data with small functions at the top of the file that have defaults for everything, and only pass what matters for the test: `buildCase({ replace: "price" })`.
- Check the important parts of reporter output with `t.includes`, not the whole text. Don't test colors.
- Put files that tests load or run in `fixtures/` next to the test. Don't name them `*.test.js`, or they will run along with other tests.
