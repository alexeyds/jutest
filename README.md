# Jutest

Jutest is a JavaScript unit testing library inspired by ExUnit and RSpec. It's:

- **Focused**: it defines and runs unit tests. Everything else is up to you.
- **Simple**: no magic, no globals, no convoluted BDD syntax. Just plain JavaScript that's easy to compose and reuse.
- **Test-first**: tests are first-class citizens of the codebase, not standalone scripts.

It has no dependencies, includes TypeScript types and needs Node.js 24 or newer.

## Installation

```
yarn add jutest --dev
```

or

```
npm install jutest --save-dev
```

## Quick start

Create `tests/cart.test.js`:

```js
import { jutest } from "jutest";

class Cart {
  items = [];

  add(item) {
    this.items.push(item);
  }

  get total() {
    return this.items.reduce((total, { price }) => total + price, 0);
  }
}

jutest("Cart", s => {
  s.setup(() => {
    return { cart: new Cart() };
  });

  s.describe("#add", s => {
    s.test("adds item to the cart", (t, { cart }) => {
      cart.add({ name: "book", price: 10 });

      t.same(cart.items, [{ name: "book", price: 10 }]);
    });
  });

  s.describe("#total", s => {
    s.test("is zero for an empty cart", (t, { cart }) => {
      t.equal(cart.total, 0);
    });

    s.test("sums prices of all items", (t, { cart }) => {
      cart.add({ name: "book", price: 10 });
      cart.add({ name: "pen", price: 2 });

      t.equal(cart.total, 12);
    });
  });
});
```

Run all tests in the directory:

```
yarn jutest tests
```

or

```
npx jutest tests
```

When a test fails, jutest shows what was expected, the line that failed and a command to run the failed tests again:

```
.F.

Failures:

  1) Cart#total sums prices of all items

     expected: 13
          got: 12

     (operator: equal)

     t.equal(cart.total, 13);
       at ./tests/cart.test.js:37:9

Run time: 0.04s, files took 0.00s to load
Randomized with seed 71024
Total: 3, Failed: 1

Failed tests:

yarn jutest ./tests/cart.test.js:33 # 1 failed
```

## The basics

- `s` (suite) defines tests, nested suites and setups. `t` (test) has the assertions.
- Whatever a setup returns is passed to tests as the second argument, called **assigns**.
- Setups run before **each** test, so tests never share assigns.
- Suites, tests, setups and teardowns can all be async.
- Tests run in random order, one at a time.

## Coming from Jest or Vitest

| Jest | Jutest |
|---|---|
| global `describe`, `test`, `expect` | `import { jutest } from "jutest"`, there are no globals |
| `describe("name", () => {})` | `jutest("name", s => {})`, nested: `s.describe("name", s => {})` |
| `it`, `test` | `s.test("name", t => {})` |
| `beforeEach` with outer `let` variables | `s.setup(() => ({ user }))`, then `s.test("name", (t, { user }) => {})` |
| `afterEach` | `s.teardown()`, or `onCleanup` inside a setup |
| `beforeAll`, `afterAll` | not available |
| `expect(a).toBe(b)` | `t.equal(a, b)` |
| `expect(a).toEqual(b)` | `t.same(a, b)`, always strict |
| `expect(a).toContain(b)`, `toMatchObject` | `t.includes(a, b)` |
| `expect(a).toMatch(/b/)` | `t.match(a, /b/)`, regular expressions only |
| `expect(fn).toThrow("message")` | `t.throws(fn, "message")` |
| `await expect(promise).rejects.toThrow()` | `await t.async.rejects(promise)` |
| `test.skip`, `describe.skip` | `s.test.skip`, `s.describe.skip` |
| `test.only` | `jutest tests/cart.test.js:33` |
| `jest.fn()`, `jest.mock()` | not included, use a library such as [Sinon](https://sinonjs.org) |
| config file | your own [command](docs/running-tests.md#custom-command) |

## Documentation

- [Writing tests](docs/writing-tests.md): suites, tests, setups, tags, shared setups, TypeScript
- [Assertions](docs/assertions.md): every assertion, how values are compared, custom assertions
- [Running tests](docs/running-tests.md): CLI, configuration, timeouts, TypeScript and Babel
- [Reporters](docs/reporters.md): built-in and custom reporters
- [Mutation testing](docs/mutation-testing.md): checking that tests fail when the code is broken
- [Migrating from 1.x](docs/migrating.md)

For coding agents:

- [Writing jutest tests](docs/agents/writing-tests.md): concise API reference
- [Verifying tests with mutations](docs/agents/verifying-tests.md): workflow for proving that tests catch bugs

Link to them from your project's instructions or skills as `node_modules/jutest/docs/agents/writing-tests.md` and `node_modules/jutest/docs/agents/verifying-tests.md`, and add your own commands and test style there.

The docs are included in the npm package, so `node_modules/jutest/docs` always matches the installed version.

## Package exports

| Import | Contents |
|---|---|
| `jutest` | `jutest` |
| `jutest/assertions` | `ComparisonMatcher`, `ErrorMatcher`, `AssertionFailure`, `AssertionFailedError`, `AssertionArgumentError`, `predicates` |
| `jutest/cli` | `runCli`, `runMutationsCli` |
| `jutest/reporters` | built-in reporters, `reporterPresets` |
| `jutest/runner` | `Runner` |
| `jutest/mutation-runner` | `MutationRunner` |

Every export has TypeScript types, including types for configs, results and reporters.

## License

MIT
