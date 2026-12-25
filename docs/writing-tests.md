# Writing tests

- [Suites and tests](#suites-and-tests)
- [Setups and assigns](#setups-and-assigns)
- [Teardowns and cleanups](#teardowns-and-cleanups)
- [Assertions around every test](#assertions-around-every-test)
- [Skipping tests](#skipping-tests)
- [Tags](#tags)
- [Sharing setups between files](#sharing-setups-between-files)
- [Order of execution](#order-of-execution)
- [TypeScript](#typescript)
- [Common mistakes](#common-mistakes)

## Suites and tests

```js
import { jutest } from "jutest";

jutest("Array", s => {
  s.describe("#push", s => {
    s.test("adds item to the end", t => {
      let array = [1];
      array.push(2);

      t.same(array, [1, 2]);
    });

    s.test("returns new length", t => {
      t.equal([1].push(2), 2);
    });
  });
});
```

`jutest` defines a top-level suite and is the same as `jutest.describe`. Tests don't have to be in a suite:

```js
import { jutest } from "jutest";

jutest.test("adds numbers", t => {
  t.equal(1 + 1, 2);
});
```

Suites and tests take the same arguments: `(name, tags, body)`. [Tags](#tags) are optional.

| Method | Available on | Defines |
|---|---|---|
| `test(name, tags?, body?)` | `jutest`, `s` | a test |
| `describe(name, tags?, body?)` | `jutest`, `s` | a suite |
| `test.skip`, `xtest` | `jutest`, `s` | a skipped test |
| `describe.skip`, `xdescribe` | `jutest`, `s` | a suite where all tests are skipped |

A test's body is called with `(assertions, assigns)`, a suite's body with the suite API. Both can be async, and jutest waits for them to finish.

### Names

A test's full name is made of the names of its suites and its own name, joined with spaces. Names that start with `.`, `#` or `:` are joined without a space, so the first test above is called `Array#push adds item to the end`.

`s.addName(name)` adds to the name of the current suite. It's mostly useful for [shared setups](#sharing-setups-between-files).

## Setups and assigns

Setups run before each test of the suite, including tests in nested suites. The object a setup returns is merged into **assigns**, which are passed to the following setups and to the test:

```js
import { jutest } from "jutest";

jutest("user permissions", s => {
  s.setup(() => {
    return { user: { name: "John", roles: [] } };
  });

  s.describe("admin", s => {
    s.setup(({ user }) => {
      user.roles.push("admin");
    });

    s.test("has admin role", (t, { user }) => {
      t.same(user.roles, ["admin"]);
    });
  });

  s.test("has no roles by default", (t, { user }) => {
    t.same(user.roles, []);
  });
});
```

- A setup is called with `(assigns, { tags, onCleanup })` and can be async.
- Plain objects are merged deeply. Arrays, class instances and other values replace the previous ones.
- Return values that are not plain objects are ignored.
- Setups apply to every test in the suite, even to tests defined above them.

## Teardowns and cleanups

Use `onCleanup` to undo something a setup did. It keeps both parts in one place:

```js
import { mkdtemp, rm, writeFile, readFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { jutest } from "jutest";

jutest("saved file", s => {
  s.setup(async (_assigns, { onCleanup }) => {
    let directory = await mkdtemp(path.join(tmpdir(), "example-"));
    onCleanup(() => rm(directory, { recursive: true }));

    return { file: path.join(directory, "file.txt") };
  });

  s.test("can be read", async (t, { file }) => {
    await writeFile(file, "content");

    t.equal(await readFile(file, "utf8"), "content");
  });
});
```

`s.teardown(fn)` runs after each test and is called with `(assigns, { tags })`:

```js
import { jutest } from "jutest";

let connections = new Set();

jutest("connections", s => {
  s.setup(() => {
    let connection = { id: 1 };
    connections.add(connection);

    return { connection };
  });

  s.teardown(({ connection }) => {
    connections.delete(connection);
  });

  s.test("tracks open connections", (t, { connection }) => {
    t.assert(connections.has(connection));
  });
});
```

Teardowns and cleanups run even if a setup or the test fails. If a setup fails, its result is missing from the assigns that teardowns get, but cleanups it has already registered still run. That makes `onCleanup` the safer choice.

A test also fails if any of its teardowns or cleanups throw. The rest of them still run, and every error is reported.

## Assertions around every test

`s.assertBeforeTest(fn)` and `s.assertAfterTest(fn)` run extra assertions around each test in the suite. They take the same arguments as a test's body:

```js
import { jutest } from "jutest";

jutest("request queue", s => {
  s.setup(() => {
    return { queue: ["first"] };
  });

  s.assertAfterTest((t, { queue }) => {
    t.same(queue, []);
  });

  s.test("takes requests from the queue", (t, { queue }) => {
    t.equal(queue.shift(), "first");
  });
});
```

They are treated as a part of the test: if one fails, so does the test, and everything after it is not run. `assertAfterTest` is not called when the test itself fails.

## Skipping tests

```js
import { jutest } from "jutest";

jutest("orders", s => {
  s.test.skip("can be refunded", t => {
    t.fail();
  });

  s.test("can be cancelled");

  s.describe.skip("shipping", s => {
    s.test("sends an email", t => {
      t.fail();
    });
  });
});
```

All three tests are reported as skipped. A test without a body is a reminder to write it later.

- `s.xtest` and `s.xdescribe` are the same as `s.test.skip` and `s.describe.skip`.
- `{ skip: true }` tag does the same thing.
- A test can't opt out of being skipped with `{ skip: false }` if its suite is skipped.
- Setups, teardowns and extra assertions don't run for skipped tests.

There is no `only`. To run a single test, pass its [line number](running-tests.md#locations): `jutest tests/cart.test.js:33`.

## Tags

Tags are an object with string, number or boolean values. They choose [which tests to run](running-tests.md#tags) and pass data from tests to setups:

```js
import { jutest } from "jutest";

jutest("greeting", { type: "unit" }, s => {
  s.setup((_assigns, { tags }) => {
    return { greeting: tags.formal ? "Good evening" : "Hi" };
  });

  s.test("is casual by default", (t, { greeting }) => {
    t.equal(greeting, "Hi");
  });

  s.test("can be formal", { formal: true }, (t, { greeting }) => {
    t.equal(greeting, "Good evening");
  });
});
```

Tests inherit the tags of their suites, and their own tags take priority. `s.addTags(tags)` adds tags to the current suite.

These tags have a special meaning:

| Tag | Type | Meaning |
|---|---|---|
| `timeout` | number | [test timeout](running-tests.md#timeouts) in milliseconds, `Infinity` turns it off |
| `skip` | boolean | skips the test or the suite |

## Sharing setups between files

`jutest.configureNewInstance(fn)` returns a new `jutest` with its own setups. The original one is not changed.

`tests/support/api-jutest.js`:

```js
import { jutest } from "jutest";

export let apiJutest = jutest.configureNewInstance(s => {
  s.addName("[API]");
  s.addTags({ api: true });

  s.setup(() => {
    return { requests: [] };
  });
});
```

`tests/users-api.test.js`:

```js
import { apiJutest } from "./support/api-jutest.js";

apiJutest("users", s => {
  s.test("starts without requests", (t, { requests }) => {
    t.same(requests, []);
  });
});
```

The full name of this test is `[API] users starts without requests`.

- Inside `configureNewInstance` you can use `addName`, `addTags`, `setup`, `teardown`, `assertBeforeTest` and `assertAfterTest`, but not `test` or `describe`.
- The function can't be async, although the setups inside it can.
- Instances can be extended further: `apiJutest.configureNewInstance(fn)` keeps everything `apiJutest` has.

To share tests instead of setups, use a function:

```js
import { jutest } from "jutest";

function itIsIterable(s, { create }) {
  s.test("is iterable", t => {
    t.equal(typeof create()[Symbol.iterator], "function");
  });
}

jutest("Map", s => {
  itIsIterable(s, { create: () => new Map() });
});

jutest("Set", s => {
  itIsIterable(s, { create: () => new Set() });
});
```

## Order of execution

For every test:

1. setups, from the outermost suite to the innermost
2. `assertBeforeTest` functions, in the same order
3. the test
4. `assertAfterTest` functions, in the same order
5. teardowns, in **reverse** order
6. `onCleanup` functions, in **reverse** order

If something in steps 1–4 throws, the rest of these steps are skipped and jutest moves on to step 5.

Suite bodies only define tests. All of them run before the first test starts, so test data should be created in setups.

## TypeScript

Assigns are `any` by default. Pass their type to a suite or an instance to have them checked in all of its tests and setups:

```ts
import { jutest } from "jutest";

interface CartAssigns {
  prices: number[];
}

jutest<CartAssigns>("prices", s => {
  s.setup(() => {
    return { prices: [1, 2] };
  });

  s.test("has two prices", (t, { prices }) => {
    t.equal(prices.length, 2);
  });
});
```

It works the same way for `jutest.configureNewInstance<CartAssigns>(...)` and `s.describe<CartAssigns>(...)`. The type isn't checked against what setups return.

To run tests written in TypeScript, see [Running tests](running-tests.md#typescript-babel-and-other-compilers).

## Common mistakes

- **Not awaiting async assertions.** Everything in `t.async` returns a promise. Without `await`, the test can pass before the assertion finishes.
- **Using `t.equal` for objects and arrays.** It checks that it's the same object. Use `t.same` to compare contents.
- **Creating data in a suite's body.** It's created once and shared between tests. Create it in a setup.
- **Defining tests later.** Tests and setups can only be added while the body of their suite is running. Await any async work in the body before adding them.
- **Defining things on the outer `s`.** Name the argument `s` in nested suites as well, so the outer one can't be used by accident.
- **Relying on test order.** It's random. Repeat it with `--seed`.
