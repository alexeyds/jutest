import { jutest } from "jutest-stable";
import { Spec } from "#jutest/spec/index";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { MutationCaseResult } from "#test-run/mutation-runner/mutation-run-result/mutation-case-result";
import { CallSite } from "#utils/call-site";

let file = '/project/price.test.js';
let otherFile = '/project/user.test.js';
let mutatedFile = '/project/price.js';

let passed = name => TestNodeResult.passed(testNode(name), { duration: 1 });
let failed = name => TestNodeResult.failed(testNode(name), { errors: [new Error("oops")], duration: 1 });
let skipped = name => TestNodeResult.skipped(testNode(name));

let lastNodeId = 0;

function testNode(name) {
  let spec = Spec.test({ name, body: () => {}, callSite: new CallSite() });
  return TestNode.fromSpec(spec, { id: `${file}#${lastNodeId++}`, parentId: file, fullScope: spec.scope });
}

function buildCaseResult({ tests=[], results=[], errors=[], loadedSourceOverrides=[mutatedFile] }={}) {
  let nodes = [TestNode.fromFile(file), ...results.map(({ node }) => node)];
  let testTree = nodes.reduce((tree, node) => TestTree.addNode(tree, node), TestTree.empty());
  let testResults = Object.fromEntries(results.map(result => [result.node.id, result]));

  return new MutationCaseResult({
    case: { title: "case", mutations: [], tests, sourceOverrides: { [mutatedFile]: "" } },
    runResult: { testTree, testResults, errors, loadedSourceOverrides },
  });
}

jutest.describe("MutationCaseResult", s => {
  s.describe("constructor", s => {
    s.test("stores case and its run result", t => {
      let mutationCase = { title: "case", mutations: [], tests: [], sourceOverrides: {} };
      let runResult = { errors: [] };
      let mutationCaseResult = new MutationCaseResult({ case: mutationCase, runResult });

      t.equal(mutationCaseResult.case, mutationCase);
      t.equal(mutationCaseResult.runResult, runResult);
    });
  });

  s.describe("#success", s => {
    s.test("is true if all listed tests failed", t => {
      let tests = [{ file, names: ["first", "second"] }];
      let results = [failed("first"), failed("second"), passed("not listed")];

      t.equal(buildCaseResult({ tests, results }).success, true);
    });

    s.test("is false if any listed test did not fail", t => {
      let tests = [{ file, names: ["first", "second"] }];

      t.equal(buildCaseResult({ tests, results: [failed("first"), passed("second")] }).success, false);
      t.equal(buildCaseResult({ tests, results: [failed("first"), skipped("second")] }).success, false);
    });

    s.test("is false if listed test did not run", t => {
      let tests = [{ file, names: ["first", "missing"] }];
      t.equal(buildCaseResult({ tests, results: [failed("first")] }).success, false);
    });

    s.test("requires all tests with the same name to fail", t => {
      let tests = [{ file, names: ["first"] }];

      t.equal(buildCaseResult({ tests, results: [failed("first"), passed("first")] }).success, false);
      t.equal(buildCaseResult({ tests, results: [failed("first"), failed("first")] }).success, true);
    });

    s.test("is false if run had errors", t => {
      let tests = [{ file, names: ["first"] }];
      let errors = [{ title: "Run stopped", error: null }];

      t.equal(buildCaseResult({ tests, results: [failed("first")], errors }).success, false);
    });

    s.test("is false if mutated file was not loaded", t => {
      let tests = [{ file, names: ["first"] }];
      t.equal(buildCaseResult({ tests, results: [failed("first")], loadedSourceOverrides: [] }).success, false);
    });
  });

  s.describe("#mutatedFiles", s => {
    s.test("returns mutated files and whether they were loaded", t => {
      t.same(buildCaseResult({ loadedSourceOverrides: [mutatedFile] }).mutatedFiles, [{ file: mutatedFile, isLoaded: true }]);
      t.same(buildCaseResult({ loadedSourceOverrides: [] }).mutatedFiles, [{ file: mutatedFile, isLoaded: false }]);
    });
  });

  s.describe("#testFiles", s => {
    s.test("returns results of the whole file and of every listed test", t => {
      let first = failed("first");
      let second = passed("second");
      let notListed = passed("not listed");
      let { testFiles } = buildCaseResult({
        tests: [{ file, names: ["second", "first"] }],
        results: [first, second, notListed],
      });

      t.same(testFiles, [{
        file,
        results: [first, second, notListed],
        listedTests: [
          { name: "second", results: [second], hasFailed: false },
          { name: "first", results: [first], hasFailed: true },
        ],
      }]);
    });

    s.test("includes tests without results", t => {
      let first = failed("first");
      let { testFiles } = buildCaseResult({
        tests: [{ file, names: ["missing"] }, { file: otherFile, names: ["first"] }],
        results: [first],
      });

      t.same(testFiles, [
        { file, results: [first], listedTests: [{ name: "missing", results: [], hasFailed: false }] },
        { file: otherFile, results: [], listedTests: [{ name: "first", results: [], hasFailed: false }] },
      ]);
    });

    s.test("combines tests listed for the same file", t => {
      let { testFiles } = buildCaseResult({
        tests: [{ file, names: ["first"] }, { file, names: ["second", "first"] }],
      });

      t.equal(testFiles.length, 1);
      t.same(testFiles[0].listedTests.map(({ name }) => name), ["first", "second"]);
    });
  });
});
