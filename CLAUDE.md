# Jutest

JavaScript unit testing library without runtime dependencies. Its own tests run on an earlier version of jutest, installed as `jutest-stable`.

## Structure

| Path | Contents |
|---|---|
| `lib/*.js`, `lib/*.d.ts` | public entry points and their types, listed in `exports` of `package.json` |
| `lib/jutest` | API for defining suites, tests and hooks |
| `lib/assertions` | assertions, matchers and predicates |
| `lib/test-run/data` | plain data describing a run: test tree, results and events |
| `lib/test-run/file-discovery` | `FileDiscovery`, finds files by locations, such as test files or mutations |
| `lib/test-run/runtime` | `runTests`, runs a manifest inside of a worker thread and collects the results |
| `lib/test-run/test-runner` | configuration, including the run manifest, and running tests from the main thread |
| `lib/test-run/mutation-runner` | mutation testing |
| `lib/reporters` | output |
| `lib/cli` | command line arguments and usage |
| `tests/unit/specs` | mirrors `lib`, `lib/utils/deep-merge.js` is tested in `tests/unit/specs/utils/deep-merge.test.js` |
| `tests/unit/mutations` | mutations of `lib`, run with `yarn check-mutations` |
| `tests/support` | helpers for tests |
| `scripts` | commands for running tests and mutations of this repository, not published |
| `docs` | published with the package, `docs/examples/skill.md` is a template for users |

Inside `lib/test-run`, `mutation-runner` is built on top of `test-runner`. Both use `runtime` and `file-discovery`, which don't depend on the runners or on each other. `lib/reporters` can only import `data` from it.

Import code as `#utils/deep-merge`, without an extension, and test helpers as `#tests/support/output-mock.js`, with it.

## Testing

After changing behavior in `lib/`, add tests following the testing part of the `jutest` skill

### Stable and local versions

- Test files import `jutest` from `"jutest-stable"`, which runs and checks the tests. New features can't be used in them until they are pushed to master and `jutest-stable` is updated with `yarn update-stable`.
- Fixtures are run by the code in `lib/`, so they import `"jutest"`, which is always the local version. Tests of the public entry points import `"jutest/assertions"` and `"jutest/reporters"` for the same reason.

If a file uses the wrong one, it fails to load with "Top-level specs can only be added while their test file is being loaded".

Tests that start a worker need the `{ startsWorker: true }` tag. They are slow, so test details in the modules below them.

## Public API

When it changes, update in the same change:

- `.d.ts` files of the entry points. `tests/unit/specs/type-declarations.test.js` only checks that exports are declared, not their types.
- `docs/guide.md`, `docs/extending.md` or `docs/mutation-testing.md`. They describe what jutest does, advice on workflow and style belongs in `docs/examples/skill.md`.
- usage texts in `lib/cli`, if command line options change.
