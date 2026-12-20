import path from "path";
import { jutest } from "jutest";
import { loadTestFile } from "#runtime/load-test-file";
import { declarationCollector } from "./fixtures/fixture-jutest.js";

let fixturesDir = path.join(import.meta.dirname, 'fixtures');

function loadFixture(name) {
  return loadTestFile(path.join(fixturesDir, name), declarationCollector);
}

jutest.describe("loadTestFile", s => {
  s.test("returns file node with all nested specs", async t => {
    let fileNode = await loadFixture('nested-suites.js');
    let [topLevelTest, userSuite] = fileNode.children;
    let [validTest, saveSuite] = userSuite.children;
    let [saveTest] = saveSuite.children;

    t.assert(fileNode.isFile());
    t.equal(fileNode.file, path.join(fixturesDir, 'nested-suites.js'));

    t.assert(topLevelTest.isTest());
    t.equal(topLevelTest.scope.name, "top-level test");

    t.assert(userSuite.isSuite());
    t.same(userSuite.children.map(node => node.label), ["is valid", "#save"]);
    t.same(validTest.scope.tags, { speed: "slow" });
    t.equal(validTest.scope.setups.length, 1);
    t.equal(validTest.scope.teardowns.length, 0);

    t.equal(saveTest.scope.name, "User#save saves user");
    t.same(saveTest.scope.tags, { speed: "slow" });
    t.equal(saveTest.scope.setups.length, 1);
    t.equal(saveTest.scope.teardowns.length, 1);
  });

  s.test("prevents declarations after suite is loaded", async t => {
    await loadFixture('leaked-suite-api.js');
    let { leakedApi } = await import("./fixtures/leaked-suite-api.js");

    t.throws(() => leakedApi.test("late test", () => {}), /"leaky suite" has already been loaded/);
    t.throws(() => leakedApi.setup(() => {}), /"leaky suite" has already been loaded/);
  });
});
