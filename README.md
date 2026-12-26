# Jutest

Jutest is a JavaScript unit testing library inspired by ExUnit and RSpec. It's:

- **Focused**: it defines and runs unit tests. Everything else is up to you.
- **Simple**: no magic, no globals, no convoluted BDD syntax. Just plain JavaScript that's easy to compose and reuse.
- **Test-first**: tests are first-class citizens of the codebase, not standalone scripts.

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

  s.test("adds items", (t, { cart }) => {
    cart.add({ name: "book", price: 10 });

    t.same(cart.items, [{ name: "book", price: 10 }]);
  });

  s.test("sums prices of all items", (t, { cart }) => {
    cart.add({ name: "book", price: 10 });
    cart.add({ name: "pen", price: 2 });

    t.equal(cart.total, 12);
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

If the last assertion expected 13 instead of 12, the output would be:

```
.F

Failures:

  1) Cart sums prices of all items

     expected: 13
          got: 12

     (operator: equal)

     t.equal(cart.total, 13);
       at ./tests/cart.test.js:30:7

Run time: 0.04s, files took 0.00s to load
--seed 71024
Total: 2, Failed: 1

Failed tests:

yarn jutest ./tests/cart.test.js:26 # 1 failed
```

## Documentation

- [Guide](docs/guide.md): writing and running tests, assertions, hooks, tags and configuration
- [Coming from Jest or Vitest](docs/guide.md#coming-from-jest-or-vitest)
- [Extending jutest](docs/extending.md): custom assertions and reporters, running tests from code
- [Mutation testing](docs/mutation-testing.md): checking that tests fail when the code is broken

For coding agents:

- [Writing jutest tests](docs/agents/writing-tests.md): concise API reference
- [Verifying tests with mutations](docs/agents/verifying-tests.md): workflow for proving that tests catch bugs

The docs are included in the npm package, so you can link to them from your project's agent instructions as `node_modules/jutest/docs/agents/writing-tests.md`.

## License

MIT
