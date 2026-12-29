import { jutest } from "jutest-stable";
import { TestTree } from "#test-run/data/test-tree/index";
import { resolveTestNames } from "#test-run/mutation-runner/mutation-case/resolve-test-names";
import { buildTestTree } from "#tests/support/build-test-tree.js";

let file = '/project/cart.test.js';

function resolveName(name, testNames) {
  let { tests, problems } = resolveTestNames([{ file, names: [name] }], { testTree: buildTestTree(file, testNames) });
  return problems.length > 0 ? { problems } : tests[0].names[0];
}

jutest.describe("resolveTestNames", s => {
  s.test("finds test by any ending of its full name", t => {
    let testNames = [["Cart", "#total", "includes discount"], ["Cart", "#add", "adds item"]];

    t.equal(resolveName("includes discount", testNames), "Cart#total includes discount");
    t.equal(resolveName("#total includes discount", testNames), "Cart#total includes discount");
    t.equal(resolveName("Cart#total includes discount", testNames), "Cart#total includes discount");
  });

  s.test("doesn't match incomplete names", t => {
    let testNames = [["Cart", "#total", "includes discount"]];

    for (let name of ["discount", "includes", "total includes discount", "Cart includes discount"]) {
      t.same(resolveName(name, testNames), {
        problems: [`"${name}" was not found in ${file}, similar tests:\n    Cart#total includes discount`],
      });
    }
  });

  s.test("prefers test with the exact full name", t => {
    t.equal(resolveName("is empty", [["Cart", "is empty"], ["is empty"]]), "is empty");
  });

  s.test("reports names that match different tests", t => {
    t.same(resolveName("is empty", [["Cart", "is empty"], ["User", "is empty"], ["User", "is valid"]]), {
      problems: [`"is empty" matches 2 tests in ${file}, use a longer name:\n    Cart is empty\n    User is empty`],
    });
  });

  s.test("accepts tests with the same full name", t => {
    t.equal(resolveName("is empty", [["Cart", "is empty"], ["Cart", "is empty"]]), "Cart is empty");
  });

  s.test("suggests tests with the most words in common first", t => {
    t.same(resolveName("adds new item", [["removes item"], ["Adds item"], ["is empty"]]), {
      problems: [`"adds new item" was not found in ${file}, similar tests:\n    Adds item\n    removes item`],
    });
  });

  s.test("limits number of suggestions", t => {
    let testNames = [1, 2, 3, 4, 5, 6].map(number => [`adds item ${number}`]);
    let { problems: [problem] } = resolveName("adds item", testNames);

    t.includes(problem, "adds item 5");
    t.excludes(problem, "adds item 6");
  });

  s.test("only searches in the given file", t => {
    let testTree = TestTree.merge(
      buildTestTree('/project/user.test.js', [["is valid"]]),
      buildTestTree(file, [["is empty"]]),
    );

    let { problems } = resolveTestNames([{ file, names: ["is valid"] }], { testTree });
    t.same(problems, [`"is valid" was not found in ${file}, similar tests:\n    is empty`]);
  });
});
