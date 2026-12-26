# Jutest

JavaScript unit testing library without runtime dependencies. Its own tests run on a published version of jutest, installed as `jutest-stable`.

## Structure

| Path | Contents |
|---|---|
| `lib/*.js`, `lib/*.d.ts` | public entry points and their types, listed in `exports` of `package.json` together with `runner` and `mutation-runner` |
| `lib/jutest` | API for defining suites, tests and hooks |
| `lib/assertions` | assertions, matchers and predicates |
| `lib/runtime` | loads and runs tests inside of a worker thread |
| `lib/test-run` | starts the worker and collects the results |
| `lib/runner` | configuration and running tests from the main thread |
| `lib/mutation-runner` | mutation testing |
| `lib/reporters` | output |
| `lib/cli` | command line arguments and usage |
| `tests` | mirrors `lib`, `lib/utils/deep-merge.js` is tested in `tests/utils/deep-merge.test.js` |
| `scripts` | commands for running tests and mutations of this repository, not published |
| `docs` | published with the package, `docs/examples/skill.md` is a template for users |

Import code as `#utils/deep-merge`, without an extension, and test helpers as `#tests/support/output-mock.js`, with it.

## Testing

After changing behavior in `lib/`, have the change tested by a subagent instead of writing tests yourself:

1. Start a general-purpose subagent and tell it to follow the mutation testing part of the `jutest` skill. It doesn't see this conversation, so give it the changed files, the intended behavior and important edge cases.
2. Tell it to only edit tests, and don't edit the same code while it's running.
3. Fix the bugs it reports, then have it check them again.

Skip this for changes that don't affect behavior, such as docs, renaming and formatting. For those, only run the existing tests if code was changed.

### Stable and local versions

- Test files import `jutest` from `"jutest-stable"`, which runs and checks the tests. New features can't be used in them until they are published and `jutest-stable` is updated.
- Fixtures are run by the code in `lib/`, so they import `"jutest"`, which is always the local version. Tests of the public entry points import `"jutest/assertions"` and `"jutest/reporters"` for the same reason.

If a file uses the wrong one, it fails to load with "Top-level specs can only be added while their test file is being loaded".

Tests that start a worker need the `{ startsWorker: true }` tag. They are slow, so test details in the modules below them.

## Public API

When it changes, update in the same change:

- `.d.ts` files of the entry points. `tests/type-declarations.test.js` only checks that exports are declared, not their types.
- `docs/guide.md`, `docs/extending.md` or `docs/mutation-testing.md`. They describe what jutest does, advice on workflow and style belongs in `docs/examples/skill.md`.
- usage texts in `lib/cli`, if command line options change.
