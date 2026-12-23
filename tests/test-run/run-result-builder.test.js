import { jutest } from "jutest";
import { RunResultBuilder } from "#test-run/run-result-builder";
import { Spec } from "#jutest/spec/index";
import { RuntimeEvents } from "#runtime/runtime-events";
import { TestNodeResult } from "#runtime/test-node-result";
import { TestNode, TestTree } from "#runtime/test-tree/index";
import { CallSite } from "#utils/call-site";

let fileNode = TestNode.fromFile("/project/user.test.js");
let otherFileNode = TestNode.fromFile("/project/post.test.js");
let passedTest = TestNodeResult.passed(testNode("passed test"), { duration: 1 });
let otherPassedTest = TestNodeResult.passed(testNode("other passed test"), { duration: 1 });
let failedTest = TestNodeResult.failed(testNode("failed test"), { errors: [new Error("oops")], duration: 2 });
let skippedTest = TestNodeResult.skipped(testNode("skipped test"));

function testNode(name) {
  let spec = Spec.test({ name, body: () => {}, callSite: new CallSite() });
  return TestNode.fromSpec(spec, { id: `${fileNode.id}#${name}`, parentId: fileNode.id, fullScope: spec.scope });
}

function treeWithNodes(...nodes) {
  return nodes.reduce((tree, node) => TestTree.addNode(tree, node), TestTree.empty());
}

function processEvents(events) {
  let builder = new RunResultBuilder();
  events.forEach(event => builder.processRuntimeEvent(event));

  return builder;
}

function processNodeResults(nodeResults, { testTree=TestTree.empty() }={}) {
  return processEvents([RuntimeEvents.testTreeReady(testTree, {}), ...nodeResults.map(RuntimeEvents.nodeEnd)]);
}

jutest.describe("RunResultBuilder", s => {
  s.describe("constructor", s => {
    s.test("starts with empty result", t => {
      let builder = new RunResultBuilder();

      t.same(builder.testTree, TestTree.empty());
      t.same(builder.nodeResults, {});
      t.same(builder.testResults, {});
      t.same(builder.testCounts, { total: 0, passed: 0, failed: 0, skipped: 0, notRun: 0 });
      t.same(builder.errors, []);
      t.equal(builder.success, true);
      t.same(builder.fileLoadDurations, {});
      t.same(builder.loadedSourceOverrides, []);
    });
  });

  s.describe("#processRuntimeEvent", s => {
    s.test("stores test tree and file load durations", t => {
      let testTree = treeWithNodes(fileNode);
      let builder = processEvents([RuntimeEvents.testTreeReady(testTree, { [fileNode.id]: 15 })]);

      t.same(builder.testTree, testTree);
      t.same(builder.fileLoadDurations, { [fileNode.id]: 15 });
    });

    s.test("merges test trees and file load durations of multiple events", t => {
      let builder = processEvents([
        RuntimeEvents.testTreeReady(treeWithNodes(fileNode), { [fileNode.id]: 15 }),
        RuntimeEvents.testTreeReady(treeWithNodes(otherFileNode), { [otherFileNode.id]: 20 }),
      ]);

      t.same(TestTree.findRoots(builder.testTree), [fileNode, otherFileNode]);
      t.same(builder.fileLoadDurations, { [fileNode.id]: 15, [otherFileNode.id]: 20 });
    });

    s.test("stores results of all nodes by node id", t => {
      let fileResult = TestNodeResult.passed(fileNode, { duration: 3 });
      let builder = processNodeResults([passedTest, fileResult]);

      t.same(builder.nodeResults, { [passedTest.node.id]: passedTest, [fileNode.id]: fileResult });
    });

    s.test("stores results of tests separately from files and suites", t => {
      let fileResult = TestNodeResult.passed(fileNode, { duration: 3 });
      let builder = processNodeResults([passedTest, failedTest, fileResult]);

      t.same(builder.testResults, { [passedTest.node.id]: passedTest, [failedTest.node.id]: failedTest });
    });

    s.test("adds errors with their titles", t => {
      let errorEvent = RuntimeEvents.error("File failed to load", new Error("oops"));
      let builder = processEvents([errorEvent]);

      t.same(builder.errors, [errorEvent.payload]);
    });

    s.test("stores files with loaded source overrides", t => {
      let builder = processEvents([
        RuntimeEvents.sourceOverrideLoaded("/project/user.js"),
        RuntimeEvents.sourceOverrideLoaded("/project/post.js"),
      ]);

      t.same(builder.loadedSourceOverrides, ["/project/user.js", "/project/post.js"]);
    });

    s.test("ignores node start events", t => {
      let builder = processEvents([RuntimeEvents.nodeStart(fileNode)]);

      t.same(builder.nodeResults, {});
      t.same(builder.testTree, TestTree.empty());
    });
  });

  s.describe("#finish", s => {
    s.test("returns plain run result", t => {
      let testTree = treeWithNodes(fileNode, passedTest.node);
      let fileResult = TestNodeResult.passed(fileNode, { duration: 3 });
      let errorEvent = RuntimeEvents.error("File failed to load", new Error("oops"));
      let builder = processEvents([
        errorEvent,
        RuntimeEvents.sourceOverrideLoaded("/project/user.js"),
        RuntimeEvents.testTreeReady(testTree, { [fileNode.id]: 15 }),
        RuntimeEvents.nodeEnd(passedTest),
        RuntimeEvents.nodeEnd(fileResult),
      ]);

      t.same(builder.finish({ duration: 100 }), {
        success: false,
        duration: 100,
        testCounts: { total: 1, passed: 1, failed: 0, skipped: 0, notRun: 0 },
        testTree,
        nodeResults: { [passedTest.node.id]: passedTest, [fileNode.id]: fileResult },
        testResults: { [passedTest.node.id]: passedTest },
        errors: [errorEvent.payload],
        fileLoadDurations: { [fileNode.id]: 15 },
        loadedSourceOverrides: ["/project/user.js"],
      });
    });
  });

  s.describe("#success", s => {
    s.test("is true if there are no failures", t => {
      t.equal(processNodeResults([passedTest, skippedTest]).success, true);
    });

    s.test("is false if any test failed", t => {
      t.equal(processNodeResults([passedTest, failedTest]).success, false);
    });

    s.test("is false if there were errors outside of tests", t => {
      let builder = processEvents([RuntimeEvents.nodeEnd(passedTest), RuntimeEvents.error("File failed to load")]);

      t.equal(builder.success, false);
    });
  });

  s.describe("#testCounts", s => {
    s.test("counts tests by status", t => {
      let nodeResults = [passedTest, otherPassedTest, failedTest, skippedTest];
      let testTree = treeWithNodes(fileNode, ...nodeResults.map(({ node }) => node));
      let { testCounts } = processNodeResults(nodeResults, { testTree });

      t.same(testCounts, { total: 4, passed: 2, failed: 1, skipped: 1, notRun: 0 });
    });

    s.test("counts tests without results as not run", t => {
      let testTree = treeWithNodes(fileNode, passedTest.node, failedTest.node, skippedTest.node);
      let { testCounts } = processNodeResults([passedTest], { testTree });

      t.same(testCounts, { total: 3, passed: 1, failed: 0, skipped: 0, notRun: 2 });
    });

    s.test("ignores results of files and suites", t => {
      let testTree = treeWithNodes(fileNode, passedTest.node);
      let { testCounts } = processNodeResults([passedTest, TestNodeResult.passed(fileNode, { duration: 1 })], { testTree });

      t.same(testCounts, { total: 1, passed: 1, failed: 0, skipped: 0, notRun: 0 });
    });
  });
});
