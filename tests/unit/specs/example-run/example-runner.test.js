import path from "path";
import { spawnSync } from "child_process";
import { jutest } from "jutest-stable";
import { ExampleRunner } from "#example-run/index";
import { OutputMock } from "#tests/support/output-mock.js";

let rootDir = path.join(import.meta.dirname, "fixtures");

async function run({ picks=[], isInteractive=false, isInterrupted=false, ...config }={}) {
  let output = new OutputMock();
  let nodeArgs = [];
  let remainingPicks = [...picks];

  let runner = await ExampleRunner.init({ rootDir, locations: ["examples"], output, ...config }, {
    isInteractive,
    pick: async picker => {
      let selectExample = remainingPicks.shift();
      selectExample?.(picker);
      return selectExample ? picker.selectedExample : null;
    },
    runNode: async args => {
      nodeArgs.push(args);
      return { exitCode: 3, isInterrupted };
    },
  });

  let { exitCode } = await runner.run();
  return { exitCode, nodeArgs, text: output.text };
}

jutest("ExampleRunner", s => {
  s.describe("finding examples", s => {
    s.test("lists names of all examples when there is no terminal", async t => {
      let { text, nodeArgs, exitCode } = await run();

      t.equal(text, "cart/checkout\ncart/empty\nprice\n");
      t.same(nodeArgs, []);
      t.equal(exitCode, 0);
    });

    s.test("shows paths from the root directory for several locations", async t => {
      let { text } = await run({ locations: ["examples/cart", "examples/price.example.js"] });
      t.equal(text, "examples/cart/checkout\nexamples/cart/empty\nexamples/price\n");
    });

    s.test("runs a file given as a location", async t => {
      let { nodeArgs } = await run({ locations: ["./examples/price.example.js"] });
      t.same(nodeArgs, [["examples/price.example.js"]]);
    });

    s.test("uses configured patterns", async t => {
      let { text } = await run({ includeFilePatterns: ["price.example.js", "currency.js"] });
      t.equal(text, "price\nsupport/currency\n");
    });

    s.test("fails when a location can't be read", async t => {
      let { text, exitCode } = await run({ locations: ["missing"] });

      t.equal(text, "Can't read ./missing (ENOENT)\n");
      t.equal(exitCode, 1);
    });
  });

  s.describe("filters", s => {
    s.test("match any part of the path in any case", async t => {
      let { text } = await run({ filters: ["CART"] });
      t.equal(text, "cart/checkout\ncart/empty\n");
    });

    s.test("run the example when it's the only one that matches all of them", async t => {
      let { text, nodeArgs, exitCode } = await run({ filters: ["cart", "emp"] });

      t.same(nodeArgs, [["examples/cart/empty.example.js"]]);
      t.includes(text, "> node examples/cart/empty.example.js");
      t.equal(exitCode, 3);
    });

    s.test("can have several words in any order", async t => {
      let { nodeArgs } = await run({ filters: ["emp cart"] });
      t.same(nodeArgs, [["examples/cart/empty.example.js"]]);
    });

    s.test("don't match the location itself", async t => {
      let { text } = await run({ locations: ["examples/cart"], filters: ["cart"] });
      t.equal(text, 'No examples match "cart"\n');
    });

    s.test("are relative to each of several locations", async t => {
      let { text } = await run({ locations: ["examples/cart", "examples/price.example.js"], filters: ["c"] });
      t.equal(text, "examples/cart/checkout\nexamples/price\n");
    });

    s.test("use the outermost location when they overlap", async t => {
      let { text } = await run({ locations: ["examples/cart", "examples"], filters: ["cart"] });
      t.equal(text, "examples/cart/checkout\nexamples/cart/empty\n");
    });

    s.test("fail when nothing matches", async t => {
      let { text, exitCode } = await run({ filters: ["cart", "missing"] });

      t.equal(text, 'No examples match "cart missing"\n');
      t.equal(exitCode, 1);
    });
  });

  s.describe("in a terminal", s => {
    s.test("runs picked examples until nothing is picked", async t => {
      let selectNext = picker => picker.selectNext();
      let { text, nodeArgs, exitCode } = await run({ isInteractive: true, picks: [selectNext, selectNext] });

      t.same(nodeArgs, [["examples/cart/empty.example.js"], ["examples/price.example.js"]]);
      t.includes(text, "Exit code: 3");
      t.equal(exitCode, 0);
    });

    s.test("keeps the picked example selected after running it", async t => {
      let { nodeArgs } = await run({ isInteractive: true, picks: [picker => picker.selectNext(), () => {}] });
      t.same(nodeArgs, [["examples/cart/empty.example.js"], ["examples/cart/empty.example.js"]]);
    });

    s.test("stops when an example is interrupted", async t => {
      let { nodeArgs } = await run({ isInteractive: true, isInterrupted: true, picks: [() => {}, () => {}] });
      t.same(nodeArgs, [["examples/cart/checkout.example.js"]]);
    });
  });

  s.test("loads setup file before the example", async t => {
    let { nodeArgs } = await run({ filters: ["price"], setupFile: "setup.js" });
    t.same(nodeArgs, [["--import", "./setup.js", "examples/price.example.js"]]);
  });

  s.test("runs examples as separate processes", t => {
    let { stdout, status } = spawnSync(process.execPath, [path.join(rootDir, "run-checkout.js")], { encoding: "utf8" });

    t.equal(stdout, "cart is ready\n");
    t.equal(status, 3);
  });
});
