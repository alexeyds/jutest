# Running examples

`jutest run-examples` runs scripts that show how your code is used. Unlike tests, examples don't check anything: their output is there for you to read.

## Example

An example is a regular script named `*.example.js`. It doesn't need to import anything from jutest:

`examples/cart/discount.example.js`:

```js
import { Cart } from "../../lib/cart.js";

let cart = new Cart({ discount: 10 });
cart.add({ name: "book", price: 100 });

console.log(cart.presentReceipt());
```

```
yarn jutest run-examples
```

If there are several examples, you can pick which ones to run:

```
Examples: cart█

  > examples/cart/discount
    examples/cart/empty

↑↓ select, Enter run, type to filter, Esc quit
```

The list is shown again after each run, with the same example selected. Press Enter to run it again, for example after changing the code. Ctrl+C stops a running example and closes the list.

## Choosing examples

```
jutest run-examples [options] [locations]
```

| Arguments | What is listed |
|---|---|
| none | all examples of the project |
| `examples/cart` | all examples in the directory |
| `examples/cart/discount.example.js` | one file |
| `--filter cart` | examples with "cart" in their path |
| `--filter "cart discount"` | examples with both words in their path, in any order |
| `examples/cart --filter discount` | examples in the directory with "discount" in their path |

Filters ignore case and only look at the part of the path inside of the location, without the extension: `examples/cart --filter cart` doesn't match `examples/cart/discount.example.js`. Typing in the interactive list works the same way. If `--filter` is used multiple times, all of the filters have to match.

If only one example is found, it's run right away, and the exit code is the same as the example's. It's 1 if there are no examples, and 0 otherwise.

Without a terminal, such as in CI or when run by a coding agent, names of the examples are printed instead of the interactive list.

## How examples are run

Every example runs in its own `node` process from the root directory. It has full access to the terminal, so colors and questions to the user work as usual. The command is printed above its output:

```
> node examples/cart/discount.example.js
```

`jutest run-examples` prints its own text to stderr, so stdout only has the output of the example.

## Configuration

To change the defaults, write your own command, such as `bin/examples`:

```js
#!/usr/bin/env node

import { runExamplesCli } from "jutest/cli";

await runExamplesCli({
  locations: ["examples"],
  setupFile: "tests/support/preprocessor.js",
});
```

It accepts the same arguments as `jutest run-examples`. Locations given there replace the configured ones.

| Option | Default | Description |
|---|---|---|
| `locations` | `["."]` | files and directories with examples. If there's only one, names in the list are relative to it |
| `rootDir` | `process.cwd()` | directory that relative paths are resolved from, and that examples run in |
| `includeFilePatterns` | `["*.example.*"]` | globs for examples in directories |
| `excludePaths` | `["node_modules"]` | globs for files and directories to ignore |
| `setupFile` | `null` | module to load before every example |
| `output` | stderr | where the list and other text of the command are written to |
| `runCommand` | detected | command to show in usage |

`setupFile` is passed to `node` with `--import`, so it's loaded again for every example. Use it to register a [preprocessor](guide.md#preprocessors), such as the one for JSX. If tests need the same one, keep it in a separate file and import it in their setup file.
