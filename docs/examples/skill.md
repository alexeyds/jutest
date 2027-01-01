---
name: jutest
description: Write, change, run and verify jutest tests. Use whenever adding or editing tests, adding tests for new or changed code, fixing failing tests, or checking with mutations that tests catch bugs.
---

# Jutest tests

Read the docs before you start. Paths are relative to the project's root:

- `node_modules/jutest/docs/guide.md`: writing and running tests, assertions, hooks and tags. Always read it first.
- `node_modules/jutest/docs/mutation-testing.md`: how to write mutation cases and read their results. Read it before writing mutations.
- `node_modules/jutest/docs/extending.md`: custom assertions and reporters. Only read it if you need to write or change them.
- `node_modules/jutest/docs/configuration.md`: options of the commands that run tests, mutations and scenarios, setup files and preprocessors. Only read it if something needs to be configured. Otherwise use the commands that the project already has.

Jutest is not Jest: there are no globals, no `expect` and no `beforeAll`. Only use methods that are described in the guide, and don't guess the ones that aren't there.

## Which part to follow

- **[Writing tests](#writing-tests)**: when asked to write code or tests. It's done when all tests pass.
- **[Mutation testing](#mutation-testing)**: when asked to verify or mutation test something, or when your other instructions say so. It includes writing the missing tests.

## Writing tests

Tests are a list of the code's use cases. Each one reproduces a situation from the rest of the app and checks what the consumer gets. A consumer is whatever uses the code directly: another module, a component, a user of the public API.

1. Find existing tests for this code, so you extend them instead of duplicating them.
2. Follow the testing style from your instructions, including [Project preferences](#project-preferences) below. If there isn't any, take it from the tests you found, or from one or two similar test files.
3. Find out how the code is used: who calls it, where its arguments come from and which parts of the result are used. If nothing uses it yet, take this from the task.
4. List the use cases. Include edge cases and errors that a consumer can run into. Base expected results on what the code is supposed to do, not only on what it does now.
5. Write a test for each use case, from the most common to special ones. Its name should describe the situation or the result, so that a failure makes sense without reading the test.
6. Run the tests and make them pass. If a test fails because of a bug in the code, don't change the test to accept it. Fix the bug if you're working on that code, otherwise report it.

What to test:

- A use case makes sense without knowing the implementation. "Applies all discounts to the total" is a use case, "keeps discounts that were added before" and "starts with an empty list" are details of how it works.
- Covering every method or branch is not a goal. If no consumer can get to a branch, it doesn't need a test.
- Test each use case once, in the smallest part of the code where it still makes sense. For example, test how discounts are calculated with the cart, not with the whole checkout page. The page only needs one discount to show that it's connected.
- Test each module directly, through the same API that its consumers use. If a use case only makes sense for several modules together, test it through the one that consumers call.
- Split complex behavior into separate use cases, with one example for each. Only check several values in one test if a single value wouldn't prove that it works.
- Code with placeholder values isn't done, even if all tests pass. Finish it if you're working on that code, otherwise report it.

When setting up a test:

- Pass plain arguments directly. If building an object by hand would repeat the logic of other code, get it from that code instead: when `OrderBuilder` calculates the fields of an `Order`, use the builder in tests of `Order` too. The same goes for test helpers: don't return objects that only look like the real ones.
- Use real dependencies. Only replace what's outside of the system, such as network, time and randomness, or what is too slow or can't be brought into the state you need. A replacement should have the same structure as the real thing.
- If something important still can't be tested, make a small change that improves the code anyway, such as passing a dependency as an argument. If that's not enough, export or mock an internal part, and mention it in your report. Only change the code if you're working on it, otherwise suggest the change in your report.
- Tests should be concise and readable on their own, without looking at the code or other tests.

When writing assertions:

- Only check what consumers rely on: returned values, output, errors, requests to other systems. Don't check private state or calls between internal modules. A refactoring that consumers don't notice shouldn't fail any tests.
- Use the most specific assertion: `t.equal(user.isAdmin, true)` instead of `t.assert(user.isAdmin)`, `t.same(items, ["a", "b"])` instead of checking the length.
- Pass the expected error to `t.throws` and `t.async.rejects`. Without it, any error passes, even a typo in the test.
- Write expected values out. Calculating them the same way as the code does repeats its bugs.
- `t.excludes`, `t.notEqual` and `t.notSame` also pass when the value is empty or missing. They're enough if another test checks the value itself, for example that a copy has the same contents. Otherwise check it in the same test: `t.same(names, ["active user"])` instead of `t.excludes(names, "deleted user")`.

### Missing infrastructure

Some code can't be tested well without additional tools, such as request mocking or a renderer for components:

- If the project already has them, use them.
- If something small and local is enough, such as a fake passed as an argument or a temporary directory, write it.
- If it takes a new dependency or a setup shared by other tests, don't add it unless you were asked to. Test what you can without it, and report what's left untested and what it needs.

### Running tests

<!-- Replace this section with your project's commands and rules for running them. -->

This section should have been updated for the project. If it wasn't, use the test command that the project already has, for example in `package.json`, `bin` or its docs. If there isn't one, use `yarn jutest` or `npx jutest`, depending on the package manager. Ask the user if it's still not clear.

Run only the affected files while working, and all tests once at the end.

### Project preferences

<!--
Describe your project here, for example:
- structure, naming and style of tests, such as "don't nest suites more than two levels deep"
- paths of helpers, shared instances and other testing tools, and whether new ones can be added
- what the public API is: exported functions, HTTP endpoints, rendered components
- what isn't worth testing: configs, thin wrappers
- when to use mutations and where their files are, such as "check new tests with mutations after changing code in `lib`, keep the files in `tests/mutations`"
-->

## Mutation testing

A test that has never failed may not check anything. Mutations break the code on purpose, so you can see your tests fail and read what they say.

1. Add missing tests as described in [Writing tests](#writing-tests), and make sure that all of them pass. Mutations don't run if any test in the listed files fails.
2. For each use case, think of a realistic mistake that would break it, and write it as a mutation. One mutation can cover several tests.
3. Run the mutations and read the failures. Use `--verbose` to see full errors, the default output only groups them:
   - **The test failed on its assertion:** check that the message explains what's wrong. If it doesn't, improve the test's name or assertion.
   - **It failed with another error:** that's fine if the mistake would really cause it. If the code just crashed, try a different mutation.
   - **It passed:** either the mutation doesn't affect this use case, or the test misses it. Fix whichever is wrong.
4. Look at the tests under "Never failed". Decide for each one if it's worth a mutation.

You don't need a mutation for every test. Skip the ones you've already seen fail for the right reason, for example before a bug was fixed. Don't add tests or change the code only to get a mutation noticed.

If the code itself has a bug, fix it only if you're working on that code. Otherwise report it and leave its test as `test.skip`, because a failing test blocks all mutations.

### Mutation files

Mutation files describe your current change, they aren't a permanent test suite. Delete the ones left from earlier changes, even if they're for other code. If the search text of an old mutation isn't found anymore, none of them run.

Leave your own files in the project when you're done, so the user can run them and see how the tests were checked:

- Name each case after the mistake it makes: "discount is applied twice", not "mutation 1".
- Remove failed attempts and run all the files one last time.
- If a mutation shows a gap that you couldn't fix, keep it and mention it in the report.

### Report

Keep it short:

- the command that runs the mutations
- bugs you found and tests you improved
- anything important that you haven't seen fail, and why
