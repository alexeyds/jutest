import { jutest } from "jutest-stable";
import { TestNodeResult } from "#test-run/data/test-node-result";
import { TestNode } from "#test-run/data/test-tree/index";
import { AssertionFailure, AssertionFailedError, AssertionFailureSerializer } from "#assertions/failures/index";

let fileNode = TestNode.fromFile("/project/user.test.js");

jutest.describe("TestNodeResult", s => {
  s.describe("::passed", s => {
    s.test("builds passed result without errors", t => {
      t.same(TestNodeResult.passed(fileNode, { duration: 12 }), {
        node: fileNode,
        status: TestNodeResult.Statuses.passed,
        errors: [],
        duration: 12,
      });
    });
  });

  s.describe("::failed", s => {
    s.test("builds failed result with serialized errors", t => {
      let error = new TypeError("oops");

      t.same(TestNodeResult.failed(fileNode, { errors: [error], duration: 12 }), {
        node: fileNode,
        status: TestNodeResult.Statuses.failed,
        errors: [AssertionFailureSerializer.serializeErrorWithFailure(error)],
        duration: 12,
      });
    });

    s.test("keeps assertion failures of errors", t => {
      let failure = AssertionFailure.comparison({ operator: 'same', actual: 1, expected: 2 });
      let { errors } = TestNodeResult.failed(fileNode, { errors: [new AssertionFailedError({ failure })], duration: 12 });

      t.same(errors[0].assertionFailure, AssertionFailureSerializer.serializeFailure(failure));
    });

    s.test("keeps errors in given order", t => {
      let { errors } = TestNodeResult.failed(fileNode, { errors: [new Error("first"), "second"], duration: 12 });

      t.same(errors.map(error => error.message), ["first", "second"]);
    });

    s.test("builds failed result without errors for nodes with failed children", t => {
      t.same(TestNodeResult.failed(fileNode, { duration: 12 }).errors, []);
    });
  });

  s.describe("::skipped", s => {
    s.test("builds skipped result with zero duration", t => {
      t.same(TestNodeResult.skipped(fileNode), {
        node: fileNode,
        status: TestNodeResult.Statuses.skipped,
        errors: [],
        duration: 0,
      });
    });
  });

  s.describe("status checks", s => {
    s.test("recognize result status", t => {
      let passedResult = TestNodeResult.passed(fileNode, { duration: 1 });
      let failedResult = TestNodeResult.failed(fileNode, { duration: 1 });
      let skippedResult = TestNodeResult.skipped(fileNode);

      t.same([passedResult, failedResult, skippedResult].map(TestNodeResult.isPassed), [true, false, false]);
      t.same([passedResult, failedResult, skippedResult].map(TestNodeResult.isFailed), [false, true, false]);
      t.same([passedResult, failedResult, skippedResult].map(TestNodeResult.isSkipped), [false, false, true]);
    });
  });

  s.test("builds results that can be passed between workers", t => {
    let failure = AssertionFailure.comparison({ operator: 'same', actual: { a: 1 }, expected: { a: 2 } });
    let result = TestNodeResult.failed(fileNode, { errors: [new AssertionFailedError({ failure })], duration: 12 });

    t.same(structuredClone(result), result);
  });
});
