# Guide

## Writing tests

```js
import { jutest } from "jutest";
import { Cart } from "../lib/cart.js";

jutest("Cart", s => {
  s.setup(() => {
    return { cart: new Cart() };
  });

  s.describe("#add", s => {
    s.test("adds item to the cart", (t, { cart }) => {
      cart.add({ name: "book", price: 10 });
      t.same(cart.items, [{ name: "book", price: 10 }]);
    });

    s.test("rejects negative prices", (t, { cart }) => {
      t.throws(() => cart.add({ name: "book", price: -1 }), "Price can't be negative");
    });
  });

  s.describe("#checkout", s => {
    s.setup(({ cart }) => {
      cart.add({ name: "book", price: 10 });
    });

    s.test("pays for all items", { api: true }, async (t, { cart }) => {
      let order = await cart.checkout();
      t.equal(order.status, "paid");
    });

    s.test.skip("empties the cart", async (t, { cart }) => {
      await cart.checkout();
      t.same(cart.items, []);
    });
  });
});
```

- `jutest` and `s.describe` define suites, `s.test` defines a test. Test files can also have tests without a suite: `jutest.test("name", t => {})`.
- `s` defines tests, nested suites and [hooks](#life-cycle-hooks), `t` has the [assertions](#assertions).
- Everything is async-friendly: suites, tests and hooks can all be async functions.
- Setups are the intended way to share data between tests. The object a setup returns is called **assigns** and is passed to tests as the second argument. Setups run again for each test, so every test gets fresh assigns.
- Setups can be chained: each one receives the assigns returned so far, and the plain object it returns is merged into them.
- Tests and suites can have [tags](#tags), such as `{ api: true }`. Use them to choose which tests to run and to pass options to setups. `skip` and `timeout` are reserved: `{ skip: true }` is the same as `test.skip`, `{ timeout: 1000 }` limits the test's run time in milliseconds.

## Assertions

The actual value always comes first.

| Assertion | Passes when |
|---|---|
| `t.assert(actual)`, `t.refute(actual)` | `actual` is truthy / falsy |
| `t.equal(actual, expected)`, `t.notEqual` | `Object.is(actual, expected)` |
| `t.same(actual, expected)`, `t.notSame` | both have the same type and contents, strict and deep |
| `t.includes(actual, expected)`, `t.excludes` | `actual` [contains](#includes) `expected` |
| `t.match(string, regexp)`, `t.doesNotMatch` | the string matches the regular expression |
| `t.throws(fn, expected?)` | `fn` throws a [matching error](#throws-and-rejects) |
| `t.fail(message?)` | never |
| `await t.async.rejects(promiseOrFn, expected?)` | the promise rejects with a [matching error](#throws-and-rejects) |
| `await t.async.passesEventually(fn, options?)` | `fn` [stops throwing](#passeseventually) before the timeout |

Assertions in `t.async` must always be awaited, otherwise the test can pass before they finish.

To add your own, see [custom assertions](extending.md#custom-assertions).

### includes

Works with strings, arrays, sets, maps and plain objects:

```js
t.includes("foobar", "foo");
t.includes([{ id: 1 }, { id: 2 }], { id: 1 });
t.includes(new Map([["id", 1]]), ["id", 1]);
t.includes({ id: 1, name: "John" }, { name: "John" });
```

Items and property values are compared like in `t.same`, so partial matches don't count: `t.includes([{ id: 1, name: "John" }], { id: 1 })` fails.

### throws and rejects

Both accept the same kinds of expected errors. Without one, any error passes:

```js
t.throws(() => JSON.parse("{"));
t.throws(() => JSON.parse("{"), "JSON");
t.throws(() => JSON.parse("{"), /position \d+/);
t.throws(() => JSON.parse("{"), SyntaxError);
t.throws(() => JSON.parse("{"), error => error.name === "SyntaxError");

await t.async.rejects(fetchUser(-1), "not found");
await t.async.rejects(() => fetchUser(-1), "not found");
```

Strings match any part of the error's message. `t.throws` only works with sync functions, use `t.async.rejects` for async ones.

### passesEventually

Calls the function again and again until it stops throwing. Useful for changes that can't be awaited directly:

```js
await t.async.passesEventually(() => {
  t.equal(status, "ready");
}, { timeout: 1000, interval: 50 });
```

By default, `timeout` is 500 ms and `interval` between calls is 0 ms.

The test's own timeout still applies and is 5 seconds by default. To wait longer than that, raise it with the `timeout` tag as well, or the test will time out before `passesEventually` does:

```js
s.test("generates report", { timeout: 15_000 }, async t => {
  await t.async.passesEventually(() => t.equal(status, "ready"), { timeout: 10_000 });
});
```

## Life cycle hooks

Hooks run for every test in the suite, including tests in nested suites:

```js
jutest("Orders", s => {
  s.setup(async (_assigns, { onCleanup }) => {
    let database = await Database.connect();
    onCleanup(() => database.disconnect());

    return { database };
  });

  s.setup(({ database }) => {
    return { orders: new Orders(database) };
  });

  s.teardown(async ({ database }) => {
    await database.clear();
  });

  s.assertAfterTest((t, { database }) => {
    t.equal(database.openTransactions, 0);
  });

  s.test("saves orders", async (t, { orders }) => {
    await orders.create({ item: "book" });
    t.equal(await orders.count(), 1);
  });
});
```

| Hook | Use |
|---|---|
| `s.setup((assigns, { tags, onCleanup }) => {})` | prepare data and return assigns |
| `s.assertBeforeTest((t, assigns) => {})` | check something before each test |
| `s.assertAfterTest((t, assigns) => {})` | check something after each test that passed |
| `s.teardown((assigns, { tags }) => {})` | clean up after each test |
| `onCleanup(() => {})` | undo what a setup did, right where it's done |

Prefer `onCleanup` to `teardown`. If a setup fails halfway, cleanups it has already registered still run, while teardowns don't get the assigns it was going to return.

There is no `beforeAll` or `afterAll`.

### Order of execution

1. Setups, from the outermost suite to the innermost
2. `assertBeforeTest`, in the same order
3. The test
4. `assertAfterTest`, in the same order
5. Teardowns, in reverse order
6. Cleanups, in reverse order

If any of the steps 1–4 fails, the test fails and the rest of them are skipped. Teardowns and cleanups always run, and the test also fails if they throw.

Tests run one at a time in random order by default. Suite bodies run before all of them, so create test data in setups, not in suite bodies.

### Sharing hooks between files

`jutest.configureNewInstance` returns a new `jutest` with its own hooks and leaves the original one unchanged:

```js
import { jutest } from "jutest";

export let apiJutest = jutest.configureNewInstance(s => {
  s.addName("[API]");
  s.addTags({ api: true });

  s.setup(() => {
    return { client: new ApiClient() };
  });
});
```

Use it in test files instead of `jutest`:

```js
import { apiJutest } from "./support/api-jutest.js";

apiJutest("users", s => {
  s.test("can be found by id", async (t, { client }) => {
    let user = await client.get("/users/1");
    t.equal(user.id, 1);
  });
});
```

`addName` and `addTags` add to the names and [tags](#tags) of all its tests, and also work inside suites. So does `extendAssertions`, which adds [custom assertions](extending.md#matchers) to `t`. The function passed to `configureNewInstance` can't be async, but its hooks can. Instances can be extended further with `apiJutest.configureNewInstance`.

## Tags

Tags are an object with string, number or boolean values. Setups can read them, which lets a test change its own data:

```js
jutest("Cart", { type: "unit" }, s => {
  s.setup((_assigns, { tags }) => {
    return { cart: new Cart({ currency: tags.currency ?? "USD" }) };
  });

  s.test("uses dollars by default", (t, { cart }) => {
    t.equal(cart.currency, "USD");
  });

  s.test("supports other currencies", { currency: "EUR" }, (t, { cart }) => {
    t.equal(cart.currency, "EUR");
  });
});
```

Tests inherit the tags of their suites, and their own tags take priority. `s.addTags` adds tags to the current suite.

Tags also choose which tests to run:

```
jutest tests --tags api
jutest tests --tags type=unit --tags type=api
jutest tests --exclude-tags slow
```

`--tags api` matches `{ api: true }`, `--tags type=api` matches `{ type: "api" }`. Tests with **any** of the given tags are run, except for the excluded ones. The rest are left out of the results and don't count as skipped.

### Reserved tags

| Tag | Meaning |
|---|---|
| `skip: true` | skips the test or the whole suite, same as `s.test.skip` and `s.describe.skip` |
| `timeout: 1000` | time limit for each test in milliseconds, `Infinity` turns it off |

Tests without a body, such as `s.test("applies discounts")`, are skipped as well. Use them as reminders. Hooks don't run for skipped tests, and a test can't opt out with `{ skip: false }` if its suite is skipped.

## Running tests

```
jutest [options] [locations]
```

| Location | What runs |
|---|---|
| `tests` | all files like `cart.test.js` or `cart.spec.ts` in the directory |
| `tests/cart.test.js` | one file |
| `tests/cart.test.js:12` | the nearest test or suite at line 12 or above it |
| `tests/cart.test.js:12,40` | same for multiple lines |

| Option | Description |
|---|---|
| `--tags <tag>` | only run tests with this [tag](#tags) |
| `--exclude-tags <tag>` | don't run tests with this tag |
| `--order <order>` | `random` (default) or `defined` |
| `--seed <number>` | repeat the random order of a previous run, its seed is printed in the summary |
| `--verbose` | ask [custom reporters](extending.md#custom-reporters) for more details, built-in ones ignore it |
| `-h`, `--help` | show usage |

There is no `only`, run a test by its line number instead. Tags are ignored in files that are given with line numbers.

`jutest run-mutations` and `jutest run-examples` are separate commands for [mutation testing](mutation-testing.md) and [running examples](running-examples.md). To run tests from a directory with one of these names, use `./run-mutations`.

Exit code is 1 if any test failed, a file couldn't be loaded or there were no test files to run, and 0 otherwise. It's also 0 if [tags](#tags) filter out all tests.

### Configuration

There is no config file. To change the defaults, write your own command, such as `bin/test`:

```js
#!/usr/bin/env node

import { runCli } from "jutest/cli";

await runCli({
  locations: ["tests"],
  runCommand: "yarn test",
});
```

Make it executable with `chmod +x bin/test` and add it to the scripts in `package.json` as `"test": "./bin/test"`. It accepts the same arguments as `jutest`, and they take priority over the config: `yarn test tests/cart.test.js:12` only runs that test.

| Option | Default | Description |
|---|---|---|
| `locations` | `[]` | locations of tests |
| `rootDir` | `process.cwd()` | directory that relative paths are resolved from |
| `includeFilePatterns` | `["*.{test,spec}.*"]` | globs for files to run in directories |
| `excludePaths` | `["node_modules"]` | globs for files and directories to ignore |
| `includeTags`, `excludeTags` | `{}` | same as `--tags` and `--exclude-tags`: `{ type: ["unit", "api"], slow: true }` |
| `order` | `"random"` | `"random"` or `"defined"` |
| `seed` | random number | seed for the random order |
| `setupFile` | `null` | [module to load](#setup-file) before test files |
| `testTimeout` | `5000` | time limit for a test and its setups, in milliseconds |
| `fileLoadTimeout` | `30000` | how long loading a file can block the thread, in milliseconds |
| `reporters` | `reporterPresets.progressReporterPreset` | list of reporters, see [custom reporters](extending.md#custom-reporters) |
| `output` | stderr | where reporters write to |
| `verbose` | `false` | same as `--verbose` |
| `runCommand` | detected | command to show for running failed tests again |

Globs without a slash match names at any depth, globs with a slash match paths from `rootDir`.

### Setup file

`setupFile` is loaded once, before any test files. Use it to register compilers or to prepare global state:

```js
await runCli({
  locations: ["tests"],
  setupFile: "tests/support/setup.js",
});
```

All test files run in one worker thread, separate from the command. Globals set in `bin/test` aren't available in tests, while globals and modules loaded by tests are shared between files.

### Preprocessors

Node.js removes types on its own, so `.ts` files work without any configuration, within its [usual limits](https://nodejs.org/api/typescript.html): imports need file extensions, and enums and `.tsx` files aren't supported.

For anything else, register a preprocessor in the [setup file](#setup-file). [tsx](https://tsx.is) is the simplest one, it uses esbuild and supports all of TypeScript and JSX:

```js
import { register } from "tsx/esm/api";

register();
```

Other preprocessors can be added with Node's [`registerHooks`](https://nodejs.org/api/module.html#moduleregisterhooksoptions). For example, Babel:

```js
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { transformSync } from "@babel/core";

registerHooks({
  load(url, context, nextLoad) {
    if (!/\.(jsx|tsx?)$/.test(url) || url.includes("/node_modules/")) {
      return nextLoad(url, context);
    }

    let { source } = nextLoad(url, { ...context, format: "module" });
    let { code } = transformSync(String(source), { filename: fileURLToPath(url), sourceMaps: "inline" });

    return { format: "module", source: code, shortCircuit: true };
  },
});
```

Keep source maps inline, or failures will point to wrong lines. Keep ES modules as they are, for example with `modules: false` in `@babel/preset-env`.

`@babel/register`, `esbuild-register` and other `require` hooks don't work, because test files are loaded as ES modules.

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
| config file | your own [command](#configuration) |
