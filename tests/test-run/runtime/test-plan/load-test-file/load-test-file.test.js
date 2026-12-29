import path from "path";
import { jutest } from "jutest-stable";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { loadTestFile } from "#test-run/runtime/test-plan/load-test-file";
import { declarationCollector } from "./fixtures/fixture-jutest.js";

let fixturesDir = path.join(import.meta.dirname, 'fixtures');

function loadFixture(name) {
  return loadTestFile(path.join(fixturesDir, name), declarationCollector);
}

jutest.describe("loadTestFile", s => {
  s.test("returns test plan with all nested specs", async t => {
    let { testTree, definitions } = await loadFixture('nested-suites.js');
    let [fileNode] = TestTree.findRoots(testTree);
    let [topLevelTest, userSuite] = TestTree.findChildren(testTree, fileNode);
    let [validTest, saveSuite] = TestTree.findChildren(testTree, userSuite);
    let [saveTest] = TestTree.findChildren(testTree, saveSuite);

    t.assert(TestNode.isFile(fileNode));
    t.equal(fileNode.name, path.join(fixturesDir, 'nested-suites.js'));

    t.assert(TestNode.isTest(topLevelTest));
    t.equal(topLevelTest.fullName, "top-level test");

    t.assert(TestNode.isSuite(userSuite));
    t.equal(validTest.name, "is valid");
    t.same(validTest.tags, { speed: "slow" });
    t.equal(definitions[validTest.id].scope.setups.length, 1);
    t.equal(definitions[validTest.id].scope.teardowns.length, 0);

    t.equal(saveSuite.name, "#save");
    t.equal(saveTest.fullName, "User#save saves user");
    t.same(saveTest.tags, { speed: "slow" });
    t.equal(definitions[saveTest.id].scope.setups.length, 1);
    t.equal(definitions[saveTest.id].scope.teardowns.length, 1);
  });

  s.test("loads specs without a name or a body", async t => {
    let { testTree, definitions } = await loadFixture('incomplete-specs.js');
    let [fileNode] = TestTree.findRoots(testTree);
    let [emptySuite, userSuite] = TestTree.findChildren(testTree, fileNode);
    let [unnamedSuite] = TestTree.findChildren(testTree, userSuite);
    let tests = TestTree.findChildren(testTree, unnamedSuite);

    t.assert(TestNode.isSuite(emptySuite));
    t.equal(emptySuite.name, "suite without a body");
    t.equal(definitions[emptySuite.id].body, null);
    t.same(TestTree.findChildren(testTree, emptySuite), []);

    t.equal(unnamedSuite.fullName, "User");
    t.same(tests.map(test => test.fullName), ["User is valid", "User without a body", "User (unnamed)"]);
    t.equal(definitions[tests[1].id].body, null);
  });

  s.test("prevents declarations after unnamed suite is loaded", async t => {
    await loadFixture('leaked-unnamed-suite-api.js');
    let { leakedApi } = await import("./fixtures/leaked-unnamed-suite-api.js");

    t.throws(() => leakedApi.test("late test", () => {}), /Unnamed suite has already been loaded/);
  });

  s.test("prevents declarations after suite is loaded", async t => {
    await loadFixture('leaked-suite-api.js');
    let { leakedApi } = await import("./fixtures/leaked-suite-api.js");

    t.throws(() => leakedApi.test("late test", () => {}), /"leaky suite" has already been loaded/);
    t.throws(() => leakedApi.setup(() => {}), /"leaky suite" has already been loaded/);
  });
});
