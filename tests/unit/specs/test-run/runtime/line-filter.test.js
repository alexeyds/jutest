import { jutest } from "jutest-stable";
import { Spec } from "#jutest/spec/index";
import { TestNode, TestTree } from "#test-run/data/test-tree/index";
import { LineFilter } from "#test-run/runtime/line-filter";
import { TestPlan } from "#test-run/runtime/test-plan/index";

let file = "/project/user.test.js";
let otherFile = "/project/post.test.js";

function specParams(name, declaredAt) {
  return { name, body: () => {}, callSite: { location: null, linesIn: () => declaredAt } };
}

function buildPlan() {
  let plan = new TestPlan();
  let fileNode = plan.addFile(file);
  let otherFileNode = plan.addFile(otherFile);

  plan.addSpec(Spec.test(specParams("first", [5])), fileNode);
  let suiteNode = plan.addSpec(Spec.suite(specParams("suite", [10])), fileNode);
  plan.addSpec(Spec.test(specParams("second", [15])), suiteNode);
  plan.addSpec(Spec.test(specParams("third", [20])), suiteNode);
  plan.addSpec(Spec.test(specParams("helper one", [3, 30])), fileNode);
  plan.addSpec(Spec.test(specParams("helper two", [3, 31])), fileNode);
  plan.addSpec(Spec.test(specParams("other", [5])), otherFileNode);

  return plan;
}

function selectTests(...testFiles) {
  let plan = buildPlan();
  let filter = new LineFilter(plan, { testFiles });

  return Object.values(plan.testTree.nodes)
    .filter(node => TestNode.isTest(node) && filter.matches(node))
    .map(({ name }) => name);
}

jutest.describe("LineFilter", s => {
  s.describe("#isEmpty", s => {
    s.test("is true only without any lines", t => {
      t.equal(new LineFilter(buildPlan()).isEmpty, true);
      t.equal(new LineFilter(buildPlan(), { testFiles: [{ file, lines: [] }] }).isEmpty, true);
      t.equal(new LineFilter(buildPlan(), { testFiles: [{ file, lines: [5] }] }).isEmpty, false);
    });
  });

  s.describe("#appliesTo", s => {
    s.test("is true for nodes of files with lines", t => {
      let plan = buildPlan();
      let filter = new LineFilter(plan, { testFiles: [{ file, lines: [5] }, { file: otherFile, lines: [] }] });
      let nodes = Object.values(plan.testTree.nodes);
      let [fileNode, otherFileNode] = TestTree.findRoots(plan.testTree);

      t.equal(filter.appliesTo(fileNode), true);
      t.equal(filter.appliesTo(nodes.find(({ name }) => name === "third")), true);
      t.equal(filter.appliesTo(otherFileNode), false);
      t.equal(filter.appliesTo(nodes.find(({ name }) => name === "other")), false);
    });
  });

  s.describe("#matches", s => {
    s.test("matches test declared on the line", t => {
      t.same(selectTests({ file, lines: [15] }), ["second"]);
    });

    s.test("matches nearest test above the line", t => {
      t.same(selectTests({ file, lines: [18] }), ["second"]);
      t.same(selectTests({ file, lines: [25] }), ["third"]);
    });

    s.test("matches all tests of the suite when it is the nearest one", t => {
      t.same(selectTests({ file, lines: [10] }), ["second", "third"]);
      t.same(selectTests({ file, lines: [12] }), ["second", "third"]);
    });

    s.test("matches the whole file when nothing is declared above the line", t => {
      t.same(selectTests({ file, lines: [1] }), ["first", "second", "third", "helper one", "helper two"]);
    });

    s.test("matches tests by lines of both the helper and its call", t => {
      t.same(selectTests({ file, lines: [3] }), ["helper one", "helper two"]);
      t.same(selectTests({ file, lines: [31] }), ["helper two"]);
    });

    s.test("supports multiple lines and files", t => {
      t.same(selectTests({ file, lines: [5, 20] }, { file: otherFile, lines: [5] }), ["first", "third", "other"]);
    });

    s.test("ignores files that were not loaded", t => {
      t.same(selectTests({ file: "/project/broken.test.js", lines: [5] }), []);
    });
  });
});
