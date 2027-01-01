import path from "path";
import { spawnSync } from "child_process";
import { jutest } from "jutest-stable";
import { ScenarioRunner } from "#scenario-run/index";
import { OutputMock } from "#tests/support/output-mock.js";

let rootDir = path.join(import.meta.dirname, "fixtures");

async function run({ picks=[], isInteractive=false, isInterrupted=false, ...config }={}) {
  let output = new OutputMock();
  let nodeArgs = [];
  let remainingPicks = [...picks];

  let runner = await ScenarioRunner.init({ rootDir, locations: ["scenarios"], output, ...config }, {
    isInteractive,
    pick: async picker => {
      let selectScenario = remainingPicks.shift();
      selectScenario?.(picker);
      return selectScenario ? picker.selectedScenario : null;
    },
    runNode: async args => {
      nodeArgs.push(args);
      return { exitCode: 3, isInterrupted };
    },
  });

  let { exitCode } = await runner.run();
  return { exitCode, nodeArgs, text: output.text };
}

jutest("ScenarioRunner", s => {
  s.describe("finding scenarios", s => {
    s.test("lists names of all scenarios when there is no terminal", async t => {
      let { text, nodeArgs, exitCode } = await run();

      t.equal(text, "cart/checkout\ncart/empty\nprice\n");
      t.same(nodeArgs, []);
      t.equal(exitCode, 0);
    });

    s.test("shows paths from the root directory for several locations", async t => {
      let { text } = await run({ locations: ["scenarios/cart", "scenarios/price.scenario.js"] });
      t.equal(text, "scenarios/cart/checkout\nscenarios/cart/empty\nscenarios/price\n");
    });

    s.test("runs a file given as a location", async t => {
      let { nodeArgs } = await run({ locations: ["./scenarios/price.scenario.js"] });
      t.same(nodeArgs, [["scenarios/price.scenario.js"]]);
    });

    s.test("uses configured patterns", async t => {
      let { text } = await run({ includeFilePatterns: ["price.scenario.js", "currency.js"] });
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

    s.test("run the scenario when it's the only one that matches all of them", async t => {
      let { text, nodeArgs, exitCode } = await run({ filters: ["cart", "emp"] });

      t.same(nodeArgs, [["scenarios/cart/empty.scenario.js"]]);
      t.includes(text, "> node scenarios/cart/empty.scenario.js");
      t.equal(exitCode, 3);
    });

    s.test("can have several words in any order", async t => {
      let { nodeArgs } = await run({ filters: ["emp cart"] });
      t.same(nodeArgs, [["scenarios/cart/empty.scenario.js"]]);
    });

    s.test("don't match the location itself", async t => {
      let { text } = await run({ locations: ["scenarios/cart"], filters: ["cart"] });
      t.equal(text, 'No scenarios match "cart"\n');
    });

    s.test("are relative to each of several locations", async t => {
      let { text } = await run({ locations: ["scenarios/cart", "scenarios/price.scenario.js"], filters: ["c"] });
      t.equal(text, "scenarios/cart/checkout\nscenarios/price\n");
    });

    s.test("use the outermost location when they overlap", async t => {
      let { text } = await run({ locations: ["scenarios/cart", "scenarios"], filters: ["cart"] });
      t.equal(text, "scenarios/cart/checkout\nscenarios/cart/empty\n");
    });

    s.test("fail when nothing matches", async t => {
      let { text, exitCode } = await run({ filters: ["cart", "missing"] });

      t.equal(text, 'No scenarios match "cart missing"\n');
      t.equal(exitCode, 1);
    });
  });

  s.describe("in a terminal", s => {
    s.test("runs picked scenarios until nothing is picked", async t => {
      let selectNext = picker => picker.selectNext();
      let { text, nodeArgs, exitCode } = await run({ isInteractive: true, picks: [selectNext, selectNext] });

      t.same(nodeArgs, [["scenarios/cart/empty.scenario.js"], ["scenarios/price.scenario.js"]]);
      t.includes(text, "Exit code: 3");
      t.equal(exitCode, 0);
    });

    s.test("keeps the picked scenario selected after running it", async t => {
      let { nodeArgs } = await run({ isInteractive: true, picks: [picker => picker.selectNext(), () => {}] });
      t.same(nodeArgs, [["scenarios/cart/empty.scenario.js"], ["scenarios/cart/empty.scenario.js"]]);
    });

    s.test("stops when a scenario is interrupted", async t => {
      let { nodeArgs } = await run({ isInteractive: true, isInterrupted: true, picks: [() => {}, () => {}] });
      t.same(nodeArgs, [["scenarios/cart/checkout.scenario.js"]]);
    });
  });

  s.test("loads setup file before the scenario", async t => {
    let { nodeArgs } = await run({ filters: ["price"], setupFile: "setup.js" });
    t.same(nodeArgs, [["--import", "./setup.js", "scenarios/price.scenario.js"]]);
  });

  s.test("runs scenarios as separate processes", t => {
    let { stdout, status } = spawnSync(process.execPath, [path.join(rootDir, "run-checkout.js")], { encoding: "utf8" });

    t.equal(stdout, "cart is ready\n");
    t.equal(status, 3);
  });
});
