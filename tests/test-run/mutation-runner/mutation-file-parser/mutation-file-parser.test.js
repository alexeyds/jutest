import path from "path";
import { jutest } from "jutest-stable";
import { MutationFileParser } from "#test-run/mutation-runner/mutation-file-parser/index";
import { MutationRunnerConfig } from "#test-run/mutation-runner/mutation-runner-config";
import { Result } from "#utils/result";

let rootDir = path.join(import.meta.dirname, "fixtures");
let priceTests = path.join(rootDir, "tests/price-tests.js");
let discountTests = path.join(rootDir, "tests/discount-tests.js");

function parse(name) {
  let config = new MutationRunnerConfig({ testRunnerConfig: { rootDir, includeFilePatterns: ["*-tests.js"] } });
  return MutationFileParser.parse(path.join(rootDir, name), config);
}

jutest.describe("MutationFileParser.parse", s => {
  s.test("returns cases and test files", async t => {
    let result = await parse("test-file.txt");

    t.same(result, Result.success({
      file: path.join(rootDir, "test-file.txt"),
      parsedCases: [{
        title: "no tax",
        lineNumber: 4,
        mutations: [{
          file: "price.js",
          lineNumber: 5,
          edits: [{ search: "tax = 10", replace: "tax = 0", lineNumber: 6 }],
        }],
      }],
      testFiles: [{ file: priceTests, lines: [3] }],
    }));
  });

  s.test("finds test files in directories by test runner's config", async t => {
    let { value } = await parse("test-directory.txt");
    t.same(value.testFiles, [{ file: discountTests, lines: [] }, { file: priceTests, lines: [] }]);
  });

  s.test("fails with lines of all test locations without files", async t => {
    let file = path.join(rootDir, "missing-test.txt");
    let result = await parse("missing-test.txt");

    t.same(result, Result.failure([
      { file, lineNumber: 3, message: `Can't read ${path.join(rootDir, "tests/missing-tests.js")} (ENOENT)` },
      { file, lineNumber: 4, message: "No files were found in sources" },
    ]));
  });

  s.test("fails when the file is invalid", async t => {
    let result = await parse("invalid-syntax.txt");
    t.same(result, Result.failure([{
      file: path.join(rootDir, "invalid-syntax.txt"),
      lineNumber: 1,
      message: 'Invalid syntax: unexpected "price.js"',
    }]));
  });

  s.test("fails when the file can't be read", async t => {
    let result = await parse("missing.txt");
    t.same(result, Result.failure([{ file: path.join(rootDir, "missing.txt"), message: "Can't read the file (ENOENT)" }]));
  });
});
