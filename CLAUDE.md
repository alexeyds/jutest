# Jutest

JavaScript unit testing library without runtime dependencies. Its own tests run on an earlier version of jutest, installed as `jutest-stable`.

## Structure

| Path | Contents |
|---|---|
| `lib/*.js`, `lib/*.d.ts` | public entry points and their types, listed in `exports` of `package.json` |
| `lib/jutest` | API for defining suites, tests and hooks |
| `lib/assertions` | assertions, matchers and predicates |
| `lib/test-run/data` | plain data describing a run: test tree, results and events |
| `lib/test-run/runtime` | `runTests`, runs a manifest inside of a worker thread and collects the results |
| `lib/test-run/test-runner` | configuration, including the run manifest, and running tests from the main thread |
| `lib/test-run/mutation-runner` | mutation testing |
| `lib/scenario-run` | picking scenarios and running them as separate processes |
| `lib/file-discovery` | `FileDiscovery`, finds files by locations, such as test files, mutations or scenarios |
| `lib/reporters` | output |
| `lib/cli` | command line arguments and usage |
| `tests/unit/specs` | mirrors `lib`, `lib/utils/deep-merge.js` is tested in `tests/unit/specs/utils/deep-merge.test.js` |
| `tests/unit/mutations` | temporary mutations that check tests of the latest change, run with `yarn check-mutations` |
| `tests/acceptance/scenarios` | scripts that show how jutest is used, run with `yarn run-scenarios` |
| `tests/support` | helpers for tests |
| `scripts` | commands for running tests, mutations and scenarios of this repository, not published |
| `docs` | published with the package, `docs/examples/skill.md` is a template for users |

Inside `lib/test-run`, `mutation-runner` is built on top of `test-runner`. Both use `runtime` and `lib/file-discovery`, which don't depend on the runners or on each other. `lib/reporters` can only import `data` from it.

Import code as `#utils/deep-merge`, without an extension, and test helpers as `#tests/support/output-mock.js`, with it.

## Testing

After changing behavior in `lib/`, add tests following the testing part of the `jutest` skill, then check them with mutations as described in its mutation testing part. Keep the mutations in `tests/unit/mutations` and replace the ones that are already there.

### Stable and local versions

- Test files import `jutest` from `"jutest-stable"`, which runs and checks the tests. New features can't be used in them until they are pushed to master and `jutest-stable` is updated with `yarn update-stable`.
- Fixtures are run by the code in `lib/`, so they import `"jutest"`, which is always the local version. Tests of the public entry points import `"jutest/assertions"` and `"jutest/reporters"` for the same reason.

If a file uses the wrong one, it fails to load with "Top-level specs can only be added while their test file is being loaded".

Tests that start a worker need the `{ startsWorker: true }` tag. They are slow, so test details in the modules below them.

### Acceptance tests

`tests/acceptance` uses jutest the way its users do: only through the public API and `bin`. It defines what the correct behavior is, so don't change it unless you were asked to. If a change in `lib/` affects it, report that instead.

Scenarios don't have assertions, their output is there to be read:

- `yarn run-scenarios` lists all scenarios, `yarn run-scenarios --filter "mutations invalid"` only the ones with both words in their path. It also accepts files and directories. If there's only one match, it's run right away.
- Scenarios are named `*.scenario.js`, the code they use is in `support/`. They import `"jutest"`, the local version, while `yarn run-scenarios` itself is a part of `jutest-stable`. Use `node bin/jutest.js run-scenarios` to try changes in `lib/scenario-run`.

## Public API

When it changes, update in the same change:

- `.d.ts` files of the entry points. `tests/unit/specs/type-declarations.test.js` only checks that exports are declared, not their types.
- `docs/guide.md`, `docs/extending.md`, `docs/mutation-testing.md` or `docs/running-scenarios.md`. Options of `jutest/cli` are only described in `docs/configuration.md`. The docs describe what jutest does, advice on workflow and style belongs in `docs/examples/skill.md`.
- usage texts in `lib/cli`, if command line options change.
