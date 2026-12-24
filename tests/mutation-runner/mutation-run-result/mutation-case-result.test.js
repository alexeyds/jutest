import { jutest } from "jutest";
import { Spec } from "#jutest/spec/index";
import { MutationCaseResult } from "#mutation-runner/mutation-run-result/mutation-case-result";
import { TestNodeResult } from "#runtime/test-node-result";
import { TestNode, TestTree } from "#runtime/test-tree/index";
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

    s.test("is false if listed test was not found", t => {
      let tests = [{ file, names: ["first", "missing"] }];
      t.equal(buildCaseResult({ tests, results: [failed("first")] }).success, false);
    });

    s.test("requires all tests with the same name to fail", t => {
      let tests = [{ file, names: ["first"] }];

      t.equal(buildCaseResult({ tests, results: [failed("first"), passed("first")] }).success, false);
      t.equal(buildCaseResult({ tests, results: [failed("first"), failed("first")] }).success, true);
    });

    s.test("requires any test to fail in files without test names", t => {
      let tests = [{ file, names: [] }];

      t.equal(buildCaseResult({ tests, results: [failed("first"), passed("second")] }).success, true);
      t.equal(buildCaseResult({ tests, results: [passed("first"), passed("second")] }).success, false);
      t.equal(buildCaseResult({ tests, results: [] }).success, false);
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

  s.describe("#listedTests", s => {
    s.test("returns results of every listed test", t => {
      let first = failed("first");
      let second = passed("second");
      let { listedTests } = buildCaseResult({
        tests: [{ file, names: ["second", "first"] }],
        results: [first, second, passed("not listed")],
      });

      t.same(listedTests, [
        { file, name: "second", results: [second] },
        { file, name: "first", results: [first] },
      ]);
    });

    s.test("includes tests without results", t => {
      let { listedTests } = buildCaseResult({
        tests: [{ file, names: ["missing"] }, { file: otherFile, names: ["first"] }],
        results: [failed("first")],
      });

      t.same(listedTests, [
        { file, name: "missing", results: [] },
        { file: otherFile, name: "first", results: [] },
      ]);
    });

    s.test("returns all results of files without test names", t => {
      let results = [failed("first"), passed("second")];
      let { listedTests } = buildCaseResult({ tests: [{ file, names: [] }], results });

      t.same(listedTests, [{ file, name: null, results }]);
    });
  });

  s.describe("#unloadedFiles", s => {
    s.test("returns mutated files that were never loaded", t => {
      t.same(buildCaseResult({ loadedSourceOverrides: [] }).unloadedFiles, [mutatedFile]);
      t.same(buildCaseResult({ loadedSourceOverrides: [mutatedFile] }).unloadedFiles, []);
    });
  });
});
