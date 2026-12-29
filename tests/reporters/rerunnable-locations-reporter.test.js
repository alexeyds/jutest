import { jutest } from "jutest-stable";
import { RerunnableLocationsReporter } from "#reporters/rerunnable-locations-reporter";
import { TestTree } from "#test-run/data/test-tree/index";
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

function reportResults(testResults, tree=testTree) {
  let output = new OutputMock();
  let reporter = new RerunnableLocationsReporter({ output, rootDir: '/project', runCommand: 'bin/test' });

  reporter.onRunEnd({ testTree: tree, testResults: Object.fromEntries(testResults.map(result => [result.node.id, result])) });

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

      t.match(text, /bin\/test \.\/user\.test\.js.*2 failed/);
      t.match(text, /bin\/test \.\/post\.test\.js.*1 failed/);
      t.equal(text.match(/bin\/test/g).length, 2);
    });

    s.test("adds sorted and unique lines of failed tests", t => {
      let nodes = [
        { ...userTest, location: { file: userFile.name, line: 12, column: 3 } },
        { ...nestedUserTest, location: { file: userFile.name, line: 4, column: 5 } },
        { ...nestedUserTest, id: 'same line test', location: { file: userFile.name, line: 4, column: 5 } },
      ];
      let tree = nodes.reduce(TestTree.addNode, [userFile, userSuite].reduce(TestTree.addNode, TestTree.empty()));
      let text = reportResults(nodes.map(node => ({ node, status: 'failed' })), tree);

      t.match(text, /bin\/test \.\/user\.test\.js:4,12.*3 failed/);
    });

    s.test("reruns the whole file if some failed tests are declared outside of it", t => {
      let text = reportResults([
        { node: { ...userTest, location: { file: userFile.name, line: 12, column: 3 } }, status: 'failed' },
        { node: { ...nestedUserTest, location: { file: '/project/helper.js', line: 4, column: 5 } }, status: 'failed' },
      ]);

      t.doesNotMatch(text, /user\.test\.js:/);
      t.match(text, /2 failed/);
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
