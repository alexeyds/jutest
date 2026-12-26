---
name: jutest
description: Write, change, run and verify jutest tests. Use whenever adding or editing tests, adding tests for new or changed code, fixing failing tests, or checking with mutations that tests catch bugs.
---

# Jutest tests

Read the docs before you start. Paths are relative to the project's root:

- `docs/guide.md`: writing and running tests, assertions, hooks and tags. Always read it first.
- `docs/mutation-testing.md`: how to write mutation cases and read their results. Read it before verifying tests.
- `docs/extending.md`: custom assertions and reporters. Only read it if you need to write or change them.

Jutest is not Jest: there are no globals, no `expect` and no `beforeAll`. Only use methods that are described in the guide, and don't guess the ones that aren't there.

## Which part to follow

- **[Writing tests](#writing-tests)**: when asked to write code or tests. It's done when all tests pass.
- **[Mutation testing](#mutation-testing)**: when asked to verify or mutation test something, or when your other instructions say so. It includes writing the missing tests.

If you only wrote tests, say in your report that they weren't verified with mutations.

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
| `yarn test` | all tests, except for the ones that start a worker |
| `yarn test tests/utils/deep-merge.test.js` | one file, add `:12` for a line |
| `node bin/jutest.js tests` | all tests, including the ones that start a worker |
| `bin/check-mutations <<'EOF'` | mutation cases, use it instead of `yarn jutest-mutations` |
| `yarn eslint tests/utils/deep-merge.test.js` | code style |

Running these commands is a part of this skill and doesn't need a separate permission.

Tests with the `startsWorker` tag are slow, so `yarn test` leaves them out, even if you pass their file. Use `node bin/jutest.js` with the same arguments to run them. `Total: 0` in the output means that nothing was run.

Run only the affected files while working, and all tests once at the end, including the ones that start a worker.

### Project preferences

- Don't nest suites more than two levels deep: `describe` → `describe` → `test` is the limit. Put conditions in the test's name instead of adding a suite for them: `s.test("returns null for an empty cart")`, not `s.describe("when cart is empty")`.
- Build test data with small functions at the top of the file that have defaults for everything, and only pass what matters for the test: `buildCase({ replace: "price" })`.
- Check the important parts of reporter output with `t.includes`, not the whole text. Don't test colors.
- Put files that tests load or run in `fixtures/` next to the test. Don't name them `*.test.js`, or they will run along with other tests.

## Mutation testing

Mutations prove that tests fail without the behavior they describe.

1. Find out what to test: the code you were given, or your own changes. Take its intended behavior from the task, or from existing tests, names and docs if there is no task.
2. Add missing tests as described in [Writing tests](#writing-tests), and make all of them pass. Mutations don't run if any test in the listed files fails.
3. Write a mutation for each test that you added, changed or were asked to verify. Run them together.
4. Read the failure of every listed test. It's only a proof if the test's own assertion failed because of the missing behavior. If the code crashed before that, rewrite the mutation.
5. Improve the tests or mutations and repeat. If a test can't be verified after three attempts, stop and report it.

### Choosing mutations

- A mutation should be the code one step earlier: before the discount was applied, before the early return was added. For the most basic test, that's code that does nothing yet. Never return made-up values, such as `return 42`.
- One mutation for each behavior is usually enough.
- Don't mutate code only to break it: syntax errors, exceptions and removed imports would fail any test.
- If one mutation fails many tests, they may be repeating each other. Check if all of them are needed.

### When a test still passes

1. If the mutation doesn't change behavior, or changes something the test doesn't describe, write another one.
2. If the test should have noticed it, improve the test. Don't replace the mutation with a cruder one.
3. If the behavior isn't worth testing, drop the mutation. Never add a test only to catch a mutation.

### Bugs in the code

If the code doesn't do what it's supposed to, fix it only if you wrote it or were asked to. Otherwise report the bug and leave its test as `test.skip`, because a failing test would block all mutations.

Never change the code to get a mutation caught.

### Report

Keep it short:

- bugs and placeholders found in the code
- each verified test with the mutation it caught, one line for each
- what isn't verified or tested, and why
