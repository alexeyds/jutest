# Verifying tests with mutations: agent workflow

A passing test proves nothing until you see it fail. Break the code on purpose with `jutest-mutations` and check that the right tests notice it. Files on disk are never changed.

Do this for every test you add or change.

## Workflow

1. Run the tests and make them pass. Mutations are not run if any test in the listed files fails.
2. For every new or changed test, name a realistic bug that it should catch.
3. Write a case for each bug. One case can list several tests if they should all catch it.
4. Run all cases together.
5. Read the result of **every listed test**, not only the totals. See [Reading results](#reading-results).
6. Fix tests or cases, and repeat until you're [done](#when-its-done).

## Writing cases

```
yarn jutest-mutations <<'EOF'
# negative prices are accepted

Mutate: lib/cart.js
<<<<<<< SEARCH
    if (item.price < 0) {
=======
    if (false) {
>>>>>>> REPLACE

Test: tests/cart.test.js
- Cart#add rejects items with negative price

# only the last item is kept

Mutate: lib/cart.js
<<<<<<< SEARCH
    this.items.push(item);
=======
    this.items = [item];
>>>>>>> REPLACE

Test: tests/cart.test.js
- Cart#add adds item to the end of the cart
EOF
```

- `SEARCH` has to match the file exactly, including indentation, and only once. Add surrounding lines to make it unique.
- Leave the replacement empty to delete code.
- Test names are full names, including suites: `Cart` + `#add` + `adds item` is `Cart#add adds item`.
- A case can have several `Mutate:` and `Test:` blocks. All of its mutations are applied together.
- Keep the quotes in `<<'EOF'`, so the shell doesn't change the code.

Projects can have their own command for this, such as `bin/check-mutations`.

## Choosing mutations

A good mutation is a small mistake that someone could really make, in the behavior that the test's name describes.

| Good | Example |
|---|---|
| wrong boundary | `<` → `<=` |
| missing or opposite condition | `if (isEmpty)` → `if (false)` |
| missing step | delete the line that saves, sorts or cleans up |
| wrong value | return the input instead of the result |
| wrong order or priority | `{ ...defaults, ...options }` → `{ ...options, ...defaults }` |
| missing `await` | `await save()` → `save()` |

Avoid mutations that any test would catch. They don't tell you anything about yours:

- throwing an error, or removing a whole function body
- breaking syntax, imports or constructors
- changing code that the test doesn't describe

## Reading results

`verified` only means that every listed test failed. **It doesn't check why.** Read the failure below each test:

```
- Cart#add adds item to the end of the cart: failed as expected

    expected: [
                { name: 'book', price: 10 },
                { name: 'pen', price: 2 }
              ]
         got: [
                { name: 'pen', price: 2 }
              ]
```

This is a proof: the test's own assertion failed, and the difference is exactly the bug. The one below is **not** a proof, although it's reported as verified too. The code crashed before the test could check anything:

```
- Cart#add adds item to the end of the cart: failed as expected

    TypeError: Cannot read properties of undefined (reading 'push')
```

| Result | What to do |
|---|---|
| failed on its own assertion, because of the bug | done with this test |
| failed with another error, such as `TypeError` or a timeout | rewrite the mutation, unless that error is what the bug would cause |
| `still passes` | see [below](#when-a-test-still-passes) |
| `not found or did not run` | copy the exact full name of the test |
| `skipped` | the test isn't running, fix or remove it |
| `never loaded` | the test doesn't use this file, mutate the one it does |
| `Errors:` | the mutated code can't be loaded, fix the replacement |
| `Mutations were not run` | tests fail without mutations, fix them first |
| `Some mutation cases are invalid` | fix the listed cases, nothing was run |

If almost all tests of the file fail in total, the mutation is probably too broad.

### When a test still passes

Find out which of these it is, in this order:

1. **The mutation doesn't change behavior.** For example, `a + b` → `b + a` for numbers. Write another one.
2. **The mutation is about something else** than the test describes. Fix the case.
3. **The test is weak.** Fix the test: use a more specific [assertion](writing-tests.md#choosing-an-assertion), add an input where the bug makes a difference, or check the result instead of the call. Then run the tests **and** the case again.

## Rules

- Never change the code under test to get a case verified.
- Never remove a test from a case, or replace the mutation with a cruder one, only because the test still passes.
- If you find a real bug in the code, don't write a test that accepts it. Report it.
- If a test can't be verified after three attempts, stop and report it as not verified.

## When it's done

Every test you added or changed has failed on its own assertion in at least one verified case, and all tests pass without mutations.

Report it briefly:

- the bug and the tests that caught it, one line for each case
- tests that you fixed because a mutation got past them
- tests that are not verified, and why
- bugs that you found in the code

## More

[Mutation testing](../mutation-testing.md) has the full format, configuration and an API for running cases from code.
