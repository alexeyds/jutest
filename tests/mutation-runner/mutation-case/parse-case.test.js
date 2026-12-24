import { jutest } from "jutest";
import { CaseValidationError } from "#mutation-runner/mutation-case/index";
import { parseCase } from "#mutation-runner/mutation-case/parse-case";

let searchBlock = `
<<<<<<< SEARCH
price + 10
=======
price
>>>>>>> REPLACE
`;

function parse(text, { title="case" }={}) {
  return parseCase({ title, lineNumber: 1, lines: text.split('\n') });
}

jutest.describe("parseCase", s => {
  s.test("parses mutations and tests", t => {
    let mutationCase = parse(`
lib/price.js
<<<<<<< SEARCH
  let tax = 10;

  return price + tax;
=======
  return price;
>>>>>>> REPLACE

tests/price.test.js
- price adds tax
- price combines tax and discount
`, { title: "tax is not added" });

    t.same(mutationCase, {
      title: "tax is not added",
      mutations: [{
        file: 'lib/price.js',
        search: "  let tax = 10;\n\n  return price + tax;",
        replace: "  return price;",
      }],
      tests: [{ file: 'tests/price.test.js', names: ["price adds tax", "price combines tax and discount"] }],
    });
  });

  s.test("parses multiple files and search blocks", t => {
    let { mutations, tests } = parse(`
a.js
${searchBlock}
${searchBlock}
b.js
${searchBlock}
a.test.js
- first
b.test.js
- second
`);

    t.same(mutations.map(({ file }) => file), ['a.js', 'a.js', 'b.js']);
    t.same(tests, [{ file: 'a.test.js', names: ["first"] }, { file: 'b.test.js', names: ["second"] }]);
  });

  s.test("allows test files without test names", t => {
    let { tests } = parse(`a.js${searchBlock}a.test.js`);
    t.same(tests, [{ file: 'a.test.js', names: [] }]);
  });

  s.test("allows empty replacement", t => {
    let { mutations } = parse("a.js\n<<<<<<< SEARCH\none\n=======\n>>>>>>> REPLACE\na.test.js");
    t.same(mutations, [{ file: 'a.js', search: "one", replace: "" }]);
  });

  s.test("throws validation errors", t => {
    t.throws(() => parse(""), CaseValidationError);
  });

  s.test("throws when title is missing", t => {
    t.throws(() => parse(`a.js${searchBlock}a.test.js`, { title: null }), 'missing "# title"');
  });

  s.test("throws when there are no mutations or test files", t => {
    t.throws(() => parse("a.test.js"), "case has no mutations");
    t.throws(() => parse(`a.js${searchBlock}`), "case has no test files");
  });

  s.test("throws when search block is not finished", t => {
    t.throws(() => parse("a.js\n<<<<<<< SEARCH\none"), 'missing "=======" for the search block on line 3');
    t.throws(() => parse("a.js\n<<<<<<< SEARCH\none\n=======\ntwo"), 'missing ">>>>>>> REPLACE" for the search block on line 3');
  });

  s.test("throws when search block runs into the next one", t => {
    t.throws(() => parse(`a.js\n<<<<<<< SEARCH\none\n=======\ntwo${searchBlock}`), 'missing ">>>>>>> REPLACE"');
  });

  s.test("throws when file path is missing", t => {
    t.throws(() => parse(searchBlock), "missing source file path");
    t.throws(() => parse("- first"), "missing test file path");
    t.throws(() => parse(`a.js${searchBlock}- first`), "missing test file path");
  });

  s.test("throws on unexpected lines", t => {
    t.throws(() => parse("======="), 'unexpected "=======" on line 2');
    t.throws(() => parse(`a.test.js\n- first${searchBlock}`), "unexpected search block after test names on line 4");
  });
});
