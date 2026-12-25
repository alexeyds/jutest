import path from "path";
import { jutest } from "jutest";
import { CaseValidationError, MutationCase } from "#mutation-runner/mutation-case/index";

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

  s.describe("::listTestFiles", s => {
    s.test("returns unique test files", t => {
      let tests = [{ file: '/a.js', names: ["one"] }, { file: '/b.js', names: ["one"] }, { file: '/a.js', names: ["two"] }];
      t.same(MutationCase.listTestFiles({ tests }), ['/a.js', '/b.js']);
    });
  });
});
