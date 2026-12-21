import { jutest } from "jutest";
import { RerunnableLocationsReporter } from "#reporters/rerunnable-locations-reporter";
import { TestTree } from "#runtime/test-tree/index";
import { OutputMock } from "#tests/support/output-mock.js";

let userFile = { id: '/project/user.test.js', parentId: null, name: '/project/user.test.js' };
let postFile = { id: '/project/post.test.js', parentId: null, name: '/project/post.test.js' };
let userSuite = { id: 'user suite', parentId: userFile.id };
let userTest = { id: 'user test', parentId: userFile.id };
let nestedUserTest = { id: 'nested user test', parentId: userSuite.id };
let postTest = { id: 'post test', parentId: postFile.id };

let testTree = [userFile, postFile, userSuite, userTest, nestedUserTest, postTest].reduce(
  (tree, node) => TestTree.addNode(tree, node),
  TestTree.empty()
);

function reportResults(testResults) {
  let output = new OutputMock();
  let reporter = new RerunnableLocationsReporter({ output, rootDir: '/project', runCommand: 'bin/test' });

  reporter.onRunEnd({ testTree, testResults: Object.fromEntries(testResults.map(result => [result.node.id, result])) });

  return output.text;
}

jutest.describe("RerunnableLocationsReporter", s => {
  s.describe("#onRunEnd", s => {
    s.test("writes nothing if there are no failed tests", t => {
      let text = reportResults([
        { node: userTest, status: 'passed' },
        { node: postTest, status: 'skipped' },
      ]);

      t.equal(text, "");
    });

    s.test("writes rerun command once for each file with failed tests", t => {
      let text = reportResults([
        { node: userTest, status: 'failed' },
        { node: nestedUserTest, status: 'failed' },
        { node: postTest, status: 'failed' },
      ]);

      t.equal(text, [
        "Failed tests:",
        "",
        "<red>bin/test ./user.test.js</red> <cyan># 2 failed</cyan>",
        "<red>bin/test ./post.test.js</red> <cyan># 1 failed</cyan>",
        "",
        "",
      ].join('\n'));
    });

    s.test("ignores files without failed tests", t => {
      let text = reportResults([
        { node: userTest, status: 'passed' },
        { node: postTest, status: 'failed' },
      ]);

      t.excludes(text, "user.test.js");
      t.includes(text, "post.test.js");
    });
  });
});
