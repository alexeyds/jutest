import { jutest } from "jutest";
import { Test } from "#jutest/test/index";

jutest.test("supports basic assertion", t => {
  t.assert(true);
  t.assert(throws(() => t.assert(false)));
});

jutest.test("supports equality assertion", t => {
  t.equal(1, 1);
  t.equal(NaN, NaN);
  t.assert(throws(() => t.equal(1, 2)));
  t.assert(throws(() => t.equal(0, -0)));
  t.assert(throws(() => t.equal({}, {})));
});

jutest.test("Test#run returns failed result with the thrown error", async t => {
  let error = new Error("test body failed");
  let test = new Test("failing test", () => {
    throw error;
  });

  let result = await test.run();

  t.equal(result.status, 'failed');
  t.equal(result.error, error);
});

jutest.describe("jutest.describe", s => {
  s.test("registers suite tests for the runtime", t => {
    t.assert(true);
  });

  s.describe("with nested describe", s => {
    s.test("registers nested test", t => {
      t.assert(true);
    });
  });
});

function throws(func) {
  try {
    func();
    return false;
  } catch {
    return true;
  }
}
