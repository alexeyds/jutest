# Writing jutest tests: agent reference

Everything needed to write correct jutest tests. Jutest is not Jest: there are no globals, no `expect` and no matcher chains. Only use the methods listed here.

After writing tests, [verify them with mutations](verifying-tests.md).

## Example

```js
import { jutest } from "jutest";

class Cart {
  items = [];

  add(item) {
    if (item.price < 0) {
      throw new Error("Price can't be negative");
    }

    this.items.push(item);
  }

  async checkout() {
    if (this.items.length === 0) {
      throw new Error("Cart is empty");
    }

    return { status: "paid", itemCount: this.items.length };
  }
}

jutest("Cart", s => {
  s.setup(() => {
    return { cart: new Cart() };
  });

  s.describe("#add", s => {
    s.test("adds item to the end of the cart", (t, { cart }) => {
      cart.add({ name: "book", price: 10 });
      cart.add({ name: "pen", price: 2 });

      t.same(cart.items, [{ name: "book", price: 10 }, { name: "pen", price: 2 }]);
    });

    s.test("rejects items with negative price", (t, { cart }) => {
      t.throws(() => cart.add({ name: "book", price: -1 }), "Price can't be negative");
      t.same(cart.items, []);
    });
  });

  s.describe("#checkout", s => {
    s.test("pays for all items", async (t, { cart }) => {
      cart.add({ name: "book", price: 10 });

      t.same(await cart.checkout(), { status: "paid", itemCount: 1 });
    });

    s.test("fails for an empty cart", async (t, { cart }) => {
      await t.async.rejects(cart.checkout(), "Cart is empty");
    });
  });
});
```

The full name of the first test is `Cart#add adds item to the end of the cart`. Names are joined with spaces, except before `.`, `#` and `:`.

## Suite API

| Method | Notes |
|---|---|
| `s.test(name, tags?, (t, assigns) => {})` | can be async |
| `s.describe(name, tags?, s => {})` | nested suite |
| `s.setup((assigns, { tags, onCleanup }) => {})` | runs before **each** test, the returned object is merged into assigns |
| `s.teardown((assigns, { tags }) => {})` | runs after each test |
| `s.test.skip`, `s.describe.skip` | skip a test or a suite |

- Undo side effects with `onCleanup(() => {})` right where they are made in a setup.
- There is no `beforeAll`, `afterAll` or `only`.
- `jutest(...)` defines a top-level suite, `jutest.test(...)` a test without a suite.

## Assertions

This is the full list. The actual value comes first. There is no argument for a custom message, except in `t.fail`.

| Assertion | Passes when |
|---|---|
| `t.equal(actual, expected)` / `t.notEqual` | `Object.is(actual, expected)` |
| `t.same(actual, expected)` / `t.notSame` | same type and contents, strict and deep |
| `t.includes(actual, expected)` / `t.excludes` | see below |
| `t.match(string, regexp)` / `t.doesNotMatch` | the string matches, `regexp` can't be a string |
| `t.assert(actual)` / `t.refute` | truthy / falsy |
| `t.throws(fn, expected?)` | sync `fn` throws a matching error |
| `t.fail(message?)` | never |
| `await t.async.rejects(promiseOrFn, expected?)` | rejects with a matching error |
| `await t.async.passesEventually(fn, { timeout=500, interval=0 }?)` | `fn` stops throwing before the timeout |

**`includes`** finds a substring in a string, an item in an array or a set, `[key, value]` in a map, or a subset of properties in a plain object. Items and property values have to match completely: `t.includes([{ id: 1, name: "John" }], { id: 1 })` fails.

**Expected errors** can be a part of the message, a regular expression for the message, an error class or a function that returns `true` for the right error.

## Choosing an assertion

Use the most specific assertion. A vague one still passes when the code is broken.

| To check | Use | Instead of |
|---|---|---|
| string, number, boolean, `null`, `undefined` | `t.equal(user.isAdmin, true)` | `t.assert(user.isAdmin)` |
| object or array | `t.same(items, ["a", "b"])` | `t.equal(items.length, 2)` |
| a few properties of a large object | `t.includes(user, { name: "John" })` | an assertion for each property |
| part of a text | `t.includes(text, "2 failed")` | `t.assert(text.includes("2 failed"))` |
| the same object | `t.equal(actual, expected)` | `t.same` |
| an error | `t.throws(fn, "Cart is empty")` | `t.throws(fn)` |
| no error | call the function | `try` / `catch` |

## Mistakes to avoid

- `t.equal` with objects or arrays always fails for copies. Use `t.same`.
- `t.async.*` without `await` can pass before it finishes.
- `t.throws` with an async function fails. Use `t.async.rejects`.
- `t.throws(fn())` calls the function too early. Pass `() => fn()`.
- Data created in a suite's body is shared between tests. Create it in a setup or in the test.
- `t.excludes` and `t.notEqual` also pass when the result is empty or completely wrong. Check what the value **is** as well.
- Expected values calculated the same way as in the code repeat its bugs. Write them out.
- Tests run in random order and can't depend on each other.

## Running

```
yarn jutest tests                     all tests in the directory
yarn jutest tests/cart.test.js        one file
yarn jutest tests/cart.test.js:33     nearest test or suite at or above the line
```

Projects can have their own command with the same options, such as `yarn test`. Exit code is 0 on success, but also if no locations were given and nothing was run. Check that `Total:` in the output isn't 0.

## More

- [Writing tests](../writing-tests.md): tags, shared setups, order of execution, TypeScript
- [Assertions](../assertions.md): comparison rules, custom assertions
- [Running tests](../running-tests.md): options, configuration, timeouts
