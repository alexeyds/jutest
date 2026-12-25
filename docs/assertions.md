# Assertions

Assertions are passed to every test as the first argument, usually called `t`.

- [Values](#values)
- [Errors](#errors)
- [Async assertions](#async-assertions)
- [How values are compared](#how-values-are-compared)
- [Custom assertions](#custom-assertions)

The actual value always comes first: `t.equal(actual, expected)`. Assertions don't take a custom failure message.

## Values

| Assertion | Passes when |
|---|---|
| `t.assert(actual)` | `actual` is truthy |
| `t.refute(actual)` | `actual` is falsy |
| `t.equal(actual, expected)` | `Object.is(actual, expected)` |
| `t.notEqual(actual, expected)` | opposite of `equal` |
| `t.same(actual, expected)` | both have [the same type and contents](#same) |
| `t.notSame(actual, expected)` | opposite of `same` |
| `t.includes(actual, expected)` | `actual` [contains](#includes) `expected` |
| `t.excludes(actual, expected)` | opposite of `includes` |
| `t.match(actual, pattern)` | string `actual` matches a regular expression |
| `t.doesNotMatch(actual, pattern)` | opposite of `match` |
| `t.throws(fn, expected?)` | `fn` throws a [matching error](#errors) |
| `t.fail(message?)` | never |

```js
import { jutest } from "jutest";

jutest("value assertions", s => {
  s.test("compare values", t => {
    t.equal(1 + 1, 2);
    t.notEqual([], []);
    t.same({ tags: ["a", "b"] }, { tags: ["a", "b"] });
  });

  s.test("search in values", t => {
    t.includes("foobar", "foo");
    t.includes([{ id: 1 }, { id: 2 }], { id: 1 });
    t.includes({ id: 1, name: "John" }, { name: "John" });
    t.match("foobar", /^foo/);
  });
});
```

## Errors

`t.throws(fn, expected?)` calls `fn` and checks what it throws. It returns nothing and only works with sync functions, see [`rejects`](#async-assertions) for async ones.

| `expected` | Matches |
|---|---|
| nothing | any error |
| string | error with a message that includes the string |
| regular expression | error with a matching message |
| error class | instance of the class or of its subclasses |
| any other function | error for which the function returns a truthy value |
| anything else | the exact same value |

Strings and regular expressions also match thrown strings, but never the error's name.

```js
import { jutest } from "jutest";

jutest.test("invalid JSON", t => {
  let parse = () => JSON.parse("{");

  t.throws(parse);
  t.throws(parse, "JSON");
  t.throws(parse, /JSON at position \d+/);
  t.throws(parse, SyntaxError);
  t.throws(parse, error => error.name === "SyntaxError");
});
```

To check that a function doesn't throw, just call it: a test fails if anything in it throws.

## Async assertions

These are in `t.async` and must always be awaited.

| Assertion | Passes when |
|---|---|
| `t.async.rejects(promiseOrFn, expected?)` | the promise rejects with a matching error, uses [the same rules](#errors) as `throws` |
| `t.async.passesEventually(fn, options?)` | `fn` stops throwing or rejecting before the timeout |

`passesEventually` calls `fn` again and again until it succeeds. Options are `timeout` (500 ms by default) and `interval` between calls (0 ms by default).

```js
import { jutest } from "jutest";

jutest("async assertions", s => {
  s.test("check rejected promises", async t => {
    await t.async.rejects(Promise.reject(new Error("not found")), "not found");
    await t.async.rejects(async () => { throw new TypeError(); }, TypeError);
  });

  s.test("wait for changes", async t => {
    let status = "loading";
    setTimeout(() => { status = "ready"; }, 10);

    await t.async.passesEventually(() => {
      t.equal(status, "ready");
    });
  });
});
```

## How values are compared

### same

`t.same` compares contents and is always strict:

- Primitives are compared with `Object.is`: `NaN` is the same as `NaN`, `0` is not the same as `-0`, `1` is not the same as `"1"`.
- Objects must have the same prototype, so an instance of a class is never the same as a plain object.
- `{ a: undefined }` is not the same as `{}`.
- Order matters in arrays, but not in object properties, maps and sets.
- Errors are compared by name, message, cause and their own properties. Stacks are ignored.
- Dates, regular expressions, typed arrays, buffers and circular references are supported.
- Functions, promises, weak maps, weak sets and weak refs are only the same as themselves.
- Private fields can't be seen, so instances that only differ in them are considered the same.

### includes

What `t.includes(actual, expected)` does depends on the type of `actual`:

| `actual` | Passes when | `expected` |
|---|---|---|
| string | it includes the substring | string |
| array, set or another iterable | one of the items is the same as `expected` | anything |
| map | it has the same entry | `[key, value]` |
| plain object | it has all of the given properties with the same values | plain object |

Items and properties are compared like in `t.same`, so `t.includes([{ id: 1, name: "John" }], { id: 1 })` fails.

### Wrong arguments

Some mistakes throw `AssertionArgumentError` instead of a usual failure, for example `t.match("foo", "fo")` with a string instead of a regular expression, or `t.includes(undefined, "foo")`. The opposite assertions, such as `t.excludes`, throw it as well instead of passing.

## Custom assertions

Any function that throws is an assertion, so a helper that uses `t` is often enough:

```js
import { jutest } from "jutest";

function assertValidUser(t, user) {
  t.match(user.email, /@/);
  t.assert(user.name);
}

jutest.test("creates user", t => {
  assertValidUser(t, { name: "John", email: "john@example.com" });
});
```

### Matchers

Matchers are used for all built-in assertions. Compared to a helper, they show expected and actual values, point the failure to the line in the test and can be negated.

`t.extend(matchers)` returns new assertions which have both the built-in ones and yours:

```js
import { jutest } from "jutest";
import { ComparisonMatcher } from "jutest/assertions";

let approxEqual = new ComparisonMatcher("approxEqual", {
  compare: (actual, expected) => Math.abs(actual - expected) < 0.00001,
});

let notApproxEqual = approxEqual.negate("notApproxEqual");

jutest.test("adds fractions", t => {
  let assertions = t.extend([approxEqual, notApproxEqual]);

  assertions.approxEqual(0.1 + 0.2, 0.3);
  assertions.notApproxEqual(0.1, 0.2);
});
```

`t` itself doesn't change. To have a new assertion in every test, add it to `t` in a [shared instance](writing-tests.md#sharing-setups-between-files):

```js
import { jutest as baseJutest } from "jutest";
import { ComparisonMatcher } from "jutest/assertions";

let approxEqual = new ComparisonMatcher("approxEqual", {
  compare: (actual, expected) => Math.abs(actual - expected) < 0.00001,
});

export let jutest = baseJutest.configureNewInstance(s => {
  s.assertBeforeTest(t => {
    t.approxEqual = t.extend([approxEqual]).approxEqual;
  });
});

jutest.test("adds fractions", t => {
  t.approxEqual(0.1 + 0.2, 0.3);
});
```

In TypeScript, assertions returned by `t.extend` already have types. Ones that are added to `t` have to be declared:

```ts
declare module "jutest" {
  interface Assertions {
    approxEqual: (actual: number, expected: number) => void;
  }
}
```

### ComparisonMatcher

`new ComparisonMatcher(name, options)` checks one or more values.

| Option | Default | Description |
|---|---|---|
| `compare(...args)` | required | returns a truthy value if the assertion passes |
| `describe(...args)` | first two arguments | returns `{ actual, expected }` to show in the failure |
| `negated` | `false` | passes when `compare` returns a falsy value |

`matcher.negate(name)` returns the opposite matcher with a new name.

### ErrorMatcher

`new ErrorMatcher(name, { match })` calls the given function and passes the error to `match(error, expected)`. `ErrorMatcher.async(name, { match })` does the same for promises and async functions, and its assertion is added to `t.async`:

```js
import { jutest } from "jutest";
import { ErrorMatcher } from "jutest/assertions";

let hasCode = (error, code) => error.code === code;
let throwsCode = new ErrorMatcher("throwsCode", { match: hasCode });
let rejectsWithCode = ErrorMatcher.async("rejectsWithCode", { match: hasCode });

jutest.test("error codes", async t => {
  let assertions = t.extend([throwsCode, rejectsWithCode]);
  let error = Object.assign(new Error("not found"), { code: 404 });

  assertions.throwsCode(() => { throw error; }, 404);
  await assertions.async.rejectsWithCode(Promise.reject(error), 404);
});
```

### Other matchers

A matcher is any object with `name`, `isAsync` and `run(...args)`. `run` returns `{ passed, failure }`, or a promise of it if `isAsync` is `true`. `failure` is `null` when the assertion passes:

```js
import { jutest } from "jutest";
import { AssertionFailure } from "jutest/assertions";

let isEven = {
  name: "isEven",
  isAsync: false,
  run: number => {
    let passed = number % 2 === 0;
    let message = `expected ${number} to be even`;

    return { passed, failure: passed ? null : AssertionFailure.message({ operator: "isEven", message }) };
  },
};

jutest.test("even numbers", t => {
  t.extend([isEven]).isEven(2);
});
```

| Failure | Attributes |
|---|---|
| `AssertionFailure.message` | `operator`, `message` |
| `AssertionFailure.comparison` | `operator`, `actual`, `expected`, `negated` |
| `AssertionFailure.errorMismatch` | `operator`, `wasErrorThrown`, `actual`, `expected` |
| `AssertionFailure.timeout` | `operator`, `timeout`, `lastError` |

To fail without a matcher, throw `new AssertionFailedError({ failure })`. The failure will then point to the line that throws it.

### Predicates

`predicates` from `jutest/assertions` has the functions that built-in assertions use to compare values. They return a boolean: `isSame(actual, expected)`, `doesInclude(actual, expected)`, `doesMatch(actual, pattern)` and `doesErrorMatch(error, expected)`.
