# Running scenarios

`jutest run-scenarios` runs scripts that show how your code is used. Unlike tests, scenarios don't check anything: their output is there for you to read.

## Example

A scenario is a regular script named `*.scenario.js`. It doesn't need to import anything from jutest:

`scenarios/cart/discount.scenario.js`:

```js
import { Cart } from "../../lib/cart.js";

let cart = new Cart({ discount: 10 });
cart.add({ name: "book", price: 100 });

console.log(cart.presentReceipt());
```

```
yarn jutest run-scenarios
```

If there are several scenarios, you can pick which ones to run:

```
Scenarios: cart█

  > scenarios/cart/discount
    scenarios/cart/empty

↑↓ select, Enter run, type to filter, Esc quit
```

The list is shown again after each run, with the same scenario selected. Press Enter to run it again, for example after changing the code. Ctrl+C stops a running scenario and closes the list.

## Choosing scenarios

```
jutest run-scenarios [options] [locations]
```

| Arguments | What is listed |
|---|---|
| none | all scenarios of the project |
| `scenarios/cart` | all scenarios in the directory |
| `scenarios/cart/discount.scenario.js` | one file |
| `--filter cart` | scenarios with "cart" in their path |
| `--filter "cart discount"` | scenarios with both words in their path, in any order |
| `scenarios/cart --filter discount` | scenarios in the directory with "discount" in their path |

Filters ignore case and only look at the part of the path inside of the location, without the extension: `scenarios/cart --filter cart` doesn't match `scenarios/cart/discount.scenario.js`. Typing in the interactive list works the same way. If `--filter` is used multiple times, all of the filters have to match.

If only one scenario is found, it's run right away, and the exit code is the same as the scenario's. It's 1 if there are no scenarios, and 0 otherwise.

Without a terminal, such as in CI or when run by a coding agent, names of the scenarios are printed instead of the interactive list.

## How scenarios are run

Every scenario runs in its own `node` process from the root directory. It has full access to the terminal, so colors and questions to the user work as usual. The command is printed above its output:

```
> node scenarios/cart/discount.scenario.js
```

`jutest run-scenarios` prints its own text to stderr, so stdout only has the output of the scenario.

## Configuration

To change the defaults or to load a preprocessor before each scenario, write your own command with `runScenariosCli`. See [configuration](configuration.md#running-scenarios).
