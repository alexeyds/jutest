import { jutest } from "jutest-stable";
import { CaseValidationError } from "#test-run/mutation-runner/mutation-case/index";
import { parseCase } from "#test-run/mutation-runner/mutation-case/parse-case";

let searchBlock = `
<<<<<<< SEARCH
price + 10
=======
price
>>>>>>> REPLACE
`;

let mutateBlock = `Mutate: a.js${searchBlock}`;
let testBlock = "Test: a.test.js\n- first\n";

function parse(text, { title="case" }={}) {
  return parseCase({ title, lineNumber: 1, lines: text.split('\n') });
}

jutest.describe("parseCase", s => {
  s.test("parses mutations and tests", t => {
    let mutationCase = parse(`
Mutate: lib/price.js
<<<<<<< SEARCH
  let tax = 10;

  return price + tax;
=======
  return price;
>>>>>>> REPLACE

Test: tests/price.test.js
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

  s.test("parses multiple blocks in any order", t => {
    let { mutations, tests } = parse(`
Test: a.test.js
- first
Mutate: a.js
${searchBlock}
${searchBlock}
Test: b.test.js
- second
Mutate: b.js
${searchBlock}
`);

    t.same(mutations.map(({ file }) => file), ['a.js', 'a.js', 'b.js']);
    t.same(tests, [{ file: 'a.test.js', names: ["first"] }, { file: 'b.test.js', names: ["second"] }]);
  });

  s.test("doesn't require empty lines between blocks", t => {
    let { mutations, tests } = parse(mutateBlock.trim() + '\n' + testBlock.trim());

    t.equal(mutations.length, 1);
    t.equal(tests.length, 1);
  });

  s.test("keeps labels and test names inside search blocks as text", t => {
    let { mutations } = parse(`Mutate: a.js\n<<<<<<< SEARCH\nTest: b.js\n=======\n- one\n>>>>>>> REPLACE\n${testBlock}`);
    t.same(mutations, [{ file: 'a.js', search: "Test: b.js", replace: "- one" }]);
  });

  s.test("allows empty replacement", t => {
    let { mutations } = parse(`Mutate: a.js\n<<<<<<< SEARCH\none\n=======\n>>>>>>> REPLACE\n${testBlock}`);
    t.same(mutations, [{ file: 'a.js', search: "one", replace: "" }]);
  });

  s.test("throws validation errors", t => {
    t.throws(() => parse(""), CaseValidationError);
    t.throws(() => parse("a.js"), CaseValidationError);
  });

  s.test("throws when title is missing", t => {
    t.throws(() => parse(mutateBlock + testBlock, { title: null }), 'missing "# title"');
  });

  s.test("throws when there are no mutate or test blocks", t => {
    t.throws(() => parse(testBlock), 'case has no "Mutate:" blocks');
    t.throws(() => parse(mutateBlock), 'case has no "Test:" blocks');
  });

  s.test("throws when mutate block has no search blocks", t => {
    t.throws(() => parse(`Mutate: b.js\n${mutateBlock}${testBlock}`), "missing search blocks for b.js on line 2");
  });

  s.test("throws when test block has no test names", t => {
    t.throws(() => parse(`Test: b.test.js\n${mutateBlock}${testBlock}`), "missing test names for b.test.js on line 2");
  });

  s.test("throws when file path is missing", t => {
    t.throws(() => parse("Mutate:"), 'missing file path after "Mutate:" on line 2');
    t.throws(() => parse("Test:"), 'missing file path after "Test:" on line 2');
  });

  s.test("throws when search block is not finished", t => {
    t.throws(() => parse("Mutate: a.js\n<<<<<<< SEARCH\none"), 'missing "=======" for the search block on line 3');
    t.throws(() => parse("Mutate: a.js\n<<<<<<< SEARCH\none\n=======\ntwo"), 'missing ">>>>>>> REPLACE" for the search block on line 3');
  });

  s.test("throws when search block runs into the next one", t => {
    t.throws(() => parse(`Mutate: a.js\n<<<<<<< SEARCH\none\n=======\ntwo${searchBlock}`), 'missing ">>>>>>> REPLACE"');
  });

  s.test("throws when search block is not under mutate label", t => {
    t.throws(() => parse("<<<<<<< SEARCH"), 'search block on line 2 should be under "Mutate:"');
    t.throws(() => parse("Test: a.test.js\n<<<<<<< SEARCH"), 'search block on line 3 should be under "Mutate:"');
  });

  s.test("throws when test name is not under test label", t => {
    t.throws(() => parse("- first"), 'test name on line 2 should be under "Test:"');
    t.throws(() => parse("Mutate: a.js\n- first"), 'test name on line 3 should be under "Test:"');
  });

  s.test("throws on unexpected lines", t => {
    t.throws(() => parse("======="), 'unexpected "=======" on line 2');
    t.throws(() => parse("Mutate: a.js\nb.js"), 'unexpected "b.js" on line 3');
  });
});
