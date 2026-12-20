import { jutest } from "jutest";
import { Assertions } from "#assertions/index";
import { Spec } from "#jutest/spec/index";
import { runTest } from "#runtime/run-test";
import { TestNode } from "#runtime/test-node/index";
import { CallSite } from "#utils/call-site";

function createTestNode(body) {
  let spec = Spec.test({ name: "my test", body, callSite: new CallSite() });
  return TestNode.file("/project/my.test.js").addChildSpec(spec);
}

jutest.describe("runTest", s => {
  s.test("passes assertions to test body", async t => {
    let receivedAssertions;

    await runTest(createTestNode(assertions => { receivedAssertions = assertions; }));

    t.assert(receivedAssertions instanceof Assertions);
  });

  s.test("returns passed result when body succeeds", async t => {
    let result = await runTest(createTestNode(() => {}));

    t.same(result, { status: 'passed' });
  });

  s.test("returns failed result with the thrown error", async t => {
    let error = new Error("test body failed");
    let result = await runTest(createTestNode(() => { throw error; }));

    t.equal(result.status, 'failed');
    t.equal(result.error, error);
  });

  s.test("returns failed result when async body rejects", async t => {
    let error = new Error("test body failed");
    let result = await runTest(createTestNode(async () => { throw error; }));

    t.equal(result.status, 'failed');
    t.equal(result.error, error);
  });
});
