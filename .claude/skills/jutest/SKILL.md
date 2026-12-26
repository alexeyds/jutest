---
name: jutest
description: Write, change and verify tests in this repository, which are written in jutest itself. Use whenever adding or editing anything in tests/, adding tests for new or changed code in lib/, or checking whether tests catch bugs with mutations.
---

# Tests in this repository

Read these before you start:

1. [docs/agents/writing-tests.md](../../../docs/agents/writing-tests.md): jutest API and how to choose assertions
2. [docs/agents/verifying-tests.md](../../../docs/agents/verifying-tests.md): how to prove that tests catch bugs

Then write the tests, run them and verify each one with a mutation. Running tests and mutations is a part of this skill and doesn't need a separate permission.

## Commands

| Command | Use |
|---|---|
| `yarn test` | run all tests |
| `yarn test tests/utils/deep-merge.test.js` | run one file, add `:12` for a line |
| `bin/check-mutations <<'EOF'` | run mutation cases, use it instead of `yarn jutest-mutations` |
| `yarn eslint tests/utils/deep-merge.test.js` | check code style |

Run only the affected files while working, and all tests once at the end.

## Files

- Tests mirror `lib/`: `lib/utils/deep-merge.js` is tested in `tests/utils/deep-merge.test.js`.
- Every new module in `lib/` gets a test file in the same change.
- Import code as `#utils/deep-merge`, without an extension, and test helpers as `#tests/support/output-mock.js`, with it.
- Files that tests load or run are in `fixtures/` next to the test. Don't name them `*.test.js`, or they will run with other tests.

## Structure

- The top suite is `jutest.describe("ClassName")` or `jutest.describe("functionName")`.
- Nested suites are for methods: `"#method"` for instances, getters included, `"::method"` for static ones, `"constructor"`.
- Don't nest any deeper: `describe` → `describe` → `test` is the limit. There are no suites for conditions, such as `"with tags"`. Put the condition in the test's name.
- Test names start with a verb in the present tense and describe behavior: `"returns …"`, `"throws …"`, `"ignores …"`, `"keeps …"`. No "should".
- One test covers one behavior. Several assertions for different inputs of the same behavior are fine.

## Style

- Use `let`, never `const`.
- No comments. Use names that explain themselves.
- Double quotes for text such as test names and messages, single quotes for identifiers and paths.
- Separate preparing data, calling the code and assertions with empty lines, unless the test is only a few lines long.
- Build test data with small functions at the top of the file that have defaults for everything: `buildFilter({ excludeTestPaths: ['node_modules'] })`. Only pass what matters for the test.
- Use `s.setup` for objects with state that most tests need, and `onCleanup` for anything that has to be undone.

## Behavior

- Test public behavior, not private methods or how the code gets there.
- Use real objects. Plain objects with only the needed properties are fine for data such as nodes and results.
- Use `sinon` for callbacks and fake timers, and restore them in `onCleanup`.
- Use `OutputMock` to read what reporters write. Check the important parts with `t.includes`, `t.excludes` and `t.match`, not the whole text. Colors aren't tested.
- Use `/project` as a root directory when files don't have to exist, and a temporary directory when they do.
- Add `{ startsWorker: true }` to suites that start a worker, such as `Runner`. They are slow, so test details in the modules below them.
- Don't test TypeScript declarations by hand. `tests/type-declarations.test.js` compares their exports with the code. When exports of an entry point change, update its `.d.ts` file and the docs.

## Mutating jutest itself

Tests here run on the code they test, so a mutation can also change how tests are run or checked:

- For `lib/assertions`, check results with an assertion that the mutation doesn't affect. If `equal` is broken, `t.equal` can't be trusted to notice it.
- For `lib/runtime` and `lib/jutest`, a mutation can stop all tests from running. If the result is `Errors:` or everything fails, make the mutation narrower.
- `lib/runner`, `lib/reporters` and `lib/mutation-runner` run in the main thread without mutations. Only the copies that tests import are mutated.
