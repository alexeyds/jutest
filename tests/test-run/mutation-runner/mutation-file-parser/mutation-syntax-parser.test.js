import { jutest } from "jutest-stable";
import { MutationSyntaxParser } from "#test-run/mutation-runner/mutation-file-parser/mutation-syntax-parser";

function buildBlock({ search="price + tax", replace="price" }={}) {
  return `<<<<<<< SEARCH\n${search}\n=======\n${replace}\n>>>>>>> REPLACE`;
}

function buildCase({ title="case", content=`Mutate: a.js\n${buildBlock()}` }={}) {
  return `# ${title}\n${content}`;
}

function buildFile({ tests="Tests:\n- a.test.js", cases=[buildCase()] }={}) {
  return [tests, ...cases].join('\n');
}

function parseEdits(blocks) {
  let { value } = MutationSyntaxParser.parse(buildFile({ cases: [buildCase({ content: `Mutate: a.js\n${blocks}` })] }));
  return value.parsedCases[0].mutations[0].edits.map(({ search, replace }) => ({ search, replace }));
}

function parseError(text) {
  let { errors: [error] } = MutationSyntaxParser.parse(text);
  return error;
}

jutest("MutationSyntaxParser", s => {
  s.describe("#parse", s => {
    s.test("parses tests and cases", t => {
      let { value } = MutationSyntaxParser.parse(`
Tests:
- tests/price.test.js

# tax is not added
Mutate: lib/price.js
<<<<<<< SEARCH
price + tax
=======
price
>>>>>>> REPLACE
`);

      t.same(value, {
        testLocations: [{ location: "tests/price.test.js", lineNumber: 3 }],
        parsedCases: [{
          title: "tax is not added",
          lineNumber: 5,
          mutations: [{
            file: "lib/price.js",
            lineNumber: 6,
            edits: [{ search: "price + tax", replace: "price", lineNumber: 7 }],
          }],
        }],
      });
    });

    s.test("parses multiple tests, cases and mutations", t => {
      let { value: { testLocations, parsedCases } } = MutationSyntaxParser.parse([
        "Tests:", "- a.test.js", "- b.test.js",
        "# first", "Mutate: a.js", buildBlock(), "Mutate: b.js", buildBlock(),
        "# second", "Mutate: c.js", buildBlock(),
      ].join('\n'));

      t.same(testLocations.map(({ location }) => location), ["a.test.js", "b.test.js"]);
      t.same(parsedCases.map(({ title }) => title), ["first", "second"]);
      t.same(parsedCases.map(({ mutations }) => mutations.map(({ file }) => file)), [["a.js", "b.js"], ["c.js"]]);
    });

    s.test("keeps everything after the dash as test location", t => {
      let { value } = MutationSyntaxParser.parse(buildFile({ tests: "Tests:\n- a.test.js:12 --exclude-tags api" }));
      t.same(value.testLocations, [{ location: "a.test.js:12 --exclude-tags api", lineNumber: 2 }]);
    });

    s.test("supports windows line endings", t => {
      let text = buildFile();
      t.same(MutationSyntaxParser.parse(text.replaceAll('\n', '\r\n')), MutationSyntaxParser.parse(text));
    });
  });

  s.describe("search blocks", s => {
    s.test("can be used multiple times for the same file", t => {
      let edits = parseEdits([buildBlock({ search: "one" }), buildBlock({ search: "two" })].join('\n\n'));
      t.same(edits, [{ search: "one", replace: "price" }, { search: "two", replace: "price" }]);
    });

    s.test("keep indentation and empty lines", t => {
      let edits = parseEdits(buildBlock({ search: "  let tax = 10;\n\n  return price;", replace: "  return 0;\n" }));
      t.same(edits, [{ search: "  let tax = 10;\n\n  return price;", replace: "  return 0;\n" }]);
    });

    s.test("can have an empty replacement", t => {
      let edits = parseEdits("<<<<<<< SEARCH\none\n=======\n>>>>>>> REPLACE");
      t.same(edits, [{ search: "one", replace: "" }]);
    });

    s.test("treat other syntax inside of them as text", t => {
      let edits = parseEdits(buildBlock({ search: "# title\nTests:", replace: "- item\nMutate: b.js" }));
      t.same(edits, [{ search: "# title\nTests:", replace: "- item\nMutate: b.js" }]);
    });

    s.test("treat indented markers as text", t => {
      let edits = parseEdits(buildBlock({ search: "  =======" }));
      t.same(edits, [{ search: "  =======", replace: "price" }]);
    });
  });

  s.describe("syntax errors", s => {
    s.test("are returned as a failed result", t => {
      let { success, errors } = MutationSyntaxParser.parse("Tests:\na.test.js");

      t.equal(success, false);
      t.same(errors, [{ lineNumber: 2, message: 'Invalid syntax: unexpected "a.test.js"' }]);
    });

    s.test("only include the first error", t => {
      let { errors } = MutationSyntaxParser.parse("one\ntwo");
      t.same(errors, [{ lineNumber: 1, message: 'Invalid syntax: unexpected "one"' }]);
    });

    s.test("include tests outside of the tests section", t => {
      t.same(parseError("- a.test.js"), { lineNumber: 1, message: 'Invalid syntax: "- a.test.js" should be under "Tests:"' });
      t.same(parseError("Tests:\n# case\n- a.test.js"), { lineNumber: 3, message: 'Invalid syntax: "- a.test.js" should be under "Tests:"' });
    });

    s.test("include misplaced and repeated tests sections", t => {
      t.same(parseError("# case\nTests:"), { lineNumber: 2, message: 'Invalid syntax: "Tests:" should be above the first case' });
      t.same(parseError("Tests:\nTests:"), { lineNumber: 2, message: 'Invalid syntax: "Tests:" can only be used once' });
    });

    s.test("include mutations without a title or file path", t => {
      t.same(parseError("Mutate: a.js"), { lineNumber: 1, message: 'Invalid syntax: "Mutate:" should be under a "# title"' });
      t.same(parseError("# case\nMutate:"), { lineNumber: 2, message: 'Invalid syntax: missing file path after "Mutate:"' });
    });

    s.test("include search blocks without a file to mutate", t => {
      let error = parseError(`# first\nMutate: a.js\n# second\n${buildBlock()}`);
      t.same(error, { lineNumber: 4, message: 'Invalid syntax: search block should be under "Mutate:"' });
    });

    s.test("include unfinished search blocks", t => {
      let start = "# case\nMutate: a.js\n<<<<<<< SEARCH\none";

      t.same(parseError(start), { lineNumber: 3, message: 'Invalid syntax: search block is missing "======="' });
      t.same(parseError(`${start}\n=======\ntwo`), { lineNumber: 3, message: 'Invalid syntax: search block is missing ">>>>>>> REPLACE"' });
    });

    s.test("include search blocks that run into the next one", t => {
      let error = parseError(`# case\nMutate: a.js\n<<<<<<< SEARCH\none\n=======\ntwo\n${buildBlock()}`);
      t.same(error, { lineNumber: 3, message: 'Invalid syntax: search block is missing ">>>>>>> REPLACE"' });
    });
  });

  s.describe("structure errors", s => {
    s.test("include missing tests", t => {
      t.same(parseError(buildCase()), { message: 'No tests are listed, add them under "Tests:"' });
      t.same(parseError(buildFile({ tests: "Tests:" })), { message: 'No tests are listed, add them under "Tests:"' });
    });

    s.test("include missing cases", t => {
      t.same(parseError(buildFile({ cases: [] })), { message: "File has no cases" });
    });

    s.test("include duplicate case titles", t => {
      let { errors } = MutationSyntaxParser.parse(buildFile({ cases: [buildCase(), buildCase({ title: "other" }), buildCase()] }));
      t.same(errors, [{ lineNumber: 17, message: 'Duplicate case title "case", first used on line 3' }]);
    });

    s.test("include cases without mutations", t => {
      let error = parseError(buildFile({ cases: [buildCase({ content: "" })] }));
      t.same(error, { caseTitle: "case", lineNumber: 3, message: "case has no mutations" });
    });

    s.test("include mutations without search blocks", t => {
      let error = parseError(buildFile({ cases: [buildCase({ content: "Mutate: a.js" })] }));
      t.same(error, { caseTitle: "case", lineNumber: 4, message: "no search blocks for a.js" });
    });

    s.test("include empty search text", t => {
      let content = "Mutate: a.js\n<<<<<<< SEARCH\n=======\none\n>>>>>>> REPLACE";
      let error = parseError(buildFile({ cases: [buildCase({ content })] }));

      t.same(error, { caseTitle: "case", lineNumber: 5, message: "search text for a.js is empty" });
    });

    s.test("include replacements that don't change anything", t => {
      let content = `Mutate: a.js\n${buildBlock({ search: "one", replace: "one" })}`;
      let error = parseError(buildFile({ cases: [buildCase({ content })] }));

      t.same(error, { caseTitle: "case", lineNumber: 5, message: "search and replace texts for a.js are the same" });
    });

    s.test("are all returned together", t => {
      let { success, errors } = MutationSyntaxParser.parse("Tests:\n# first\n# second");

      t.equal(success, false);
      t.same(errors, [
        { message: 'No tests are listed, add them under "Tests:"' },
        { caseTitle: "first", lineNumber: 2, message: "case has no mutations" },
        { caseTitle: "second", lineNumber: 3, message: "case has no mutations" },
      ]);
    });
  });
});
