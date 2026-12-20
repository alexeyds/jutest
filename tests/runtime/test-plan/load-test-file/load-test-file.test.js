import path from "path";
import { jutest } from "jutest";
import { loadTestFile } from "#runtime/test-plan/load-test-file";
import { TestNode, TestTree } from "#runtime/test-tree/index";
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

  s.test("prevents declarations after suite is loaded", async t => {
    await loadFixture('leaked-suite-api.js');
    let { leakedApi } = await import("./fixtures/leaked-suite-api.js");

    t.throws(() => leakedApi.test("late test", () => {}), /"leaky suite" has already been loaded/);
    t.throws(() => leakedApi.setup(() => {}), /"leaky suite" has already been loaded/);
  });
});
