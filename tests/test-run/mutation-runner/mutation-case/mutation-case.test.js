import path from "path";
import { jutest } from "jutest-stable";
import { CaseValidationError, MutationCase } from "#test-run/mutation-runner/mutation-case/index";
import { buildTestTree } from "#tests/support/build-test-tree.js";

let rootDir = path.resolve(import.meta.dirname, '../fixtures');
let priceFile = path.join(rootDir, 'price.js');

function buildCaseText({ title="no tax", search="price + 10" }={}) {
  return `
# ${title}

Mutate: price.js
<<<<<<< SEARCH
  return ${search};
=======
  return price;
>>>>>>> REPLACE

Test: price-tests.js
- adds tax
`;
}

jutest.describe("MutationCase", s => {
  s.describe("::init", s => {
    s.test("builds case with source overrides from its text", async t => {
      let [mutationCase] = await MutationCase.init(buildCaseText(), { rootDir });

      t.same(mutationCase, {
        title: "no tax",
        mutations: [{ file: priceFile, search: "  return price + 10;", replace: "  return price;" }],
        tests: [{ file: path.join(rootDir, 'price-tests.js'), names: ["adds tax"] }],
        sourceOverrides: { [priceFile]: "export function addTax(price) {\n  return price;\n}\n" },
      });
    });

    s.test("builds every case from the text", async t => {
      let text = buildCaseText({ title: "first" }) + buildCaseText({ title: "second" });
      let cases = await MutationCase.init(text, { rootDir });

      t.same(cases.map(({ title }) => title), ["first", "second"]);
    });

    s.test("rejects with problems of all invalid cases", async t => {
      let text = [
        "price.js",
        buildCaseText({ title: "valid" }),
        "# unfinished",
        buildCaseText({ title: "not applicable", search: "missing" }),
      ].join('\n');

      let expectedMessage = [
        'Some mutation cases are invalid:',
        '- Line 1: missing "# title" before the case',
        '- "unfinished": case has no "Mutate:" blocks',
        `- "not applicable": Search text was not found in ${priceFile}`,
      ].join('\n');

      await t.async.rejects(MutationCase.init(text, { rootDir }), error => error.message === expectedMessage);
    });

    s.test("rejects with validation error when cases are invalid", async t => {
      await t.async.rejects(MutationCase.init("# unfinished", { rootDir }), CaseValidationError);
    });

    s.test("doesn't report unexpected errors as invalid cases", async t => {
      await t.async.rejects(MutationCase.init(buildCaseText(), { rootDir: null }), TypeError);
    });

    s.test("rejects when there are no cases", async t => {
      await t.async.rejects(MutationCase.init("", { rootDir }), "No mutation cases were given");
    });
  });

  s.describe("::resolveTestNames", s => {
    let file = '/project/cart.test.js';
    let testTree = buildTestTree(file, [["Cart", "#total", "adds tax"], ["Cart", "is empty"], ["User", "is empty"]]);

    s.test("returns cases with full names of their tests", t => {
      let mutationCase = { title: "no tax", mutations: [], tests: [{ file, names: ["adds tax"] }], sourceOverrides: {} };

      t.same(MutationCase.resolveTestNames([mutationCase], { testTree }), [
        { ...mutationCase, tests: [{ file, names: ["Cart#total adds tax"] }] },
      ]);
    });

    s.test("throws validation error with wrong names of all cases", t => {
      let cases = [
        { title: "first", tests: [{ file, names: ["missing", "adds tax", "is empty"] }] },
        { title: "second", tests: [{ file, names: ["unknown"] }] },
      ];

      let expectedMessage = [
        'Some mutation cases are invalid:',
        `- "first": "missing" was not found in ${file}`,
        `- "first": "is empty" matches 2 tests in ${file}, use a longer name:`,
        '    Cart is empty',
        '    User is empty',
        `- "second": "unknown" was not found in ${file}`,
      ].join('\n');

      t.throws(() => MutationCase.resolveTestNames(cases, { testTree }), CaseValidationError);
      t.throws(() => MutationCase.resolveTestNames(cases, { testTree }), error => error.message === expectedMessage);
    });
  });

  s.describe("::listTestFiles", s => {
    s.test("returns unique test files", t => {
      let tests = [{ file: '/a.js', names: ["one"] }, { file: '/b.js', names: ["one"] }, { file: '/a.js', names: ["two"] }];
      t.same(MutationCase.listTestFiles({ tests }), ['/a.js', '/b.js']);
    });
  });
});
