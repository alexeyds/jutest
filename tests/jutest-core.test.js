import { jutest } from "jutest";
import { Test } from "#jutest/test";
import { TestSuite } from "#jutest/test-suite";
import { SuiteBuilder } from "#jutest/suite-builder";

jutest.test("supports basic assertion", t => {
  t.assert(true);
});

jutest.test("Test#run returns failed result with the thrown error", async t => {
  let error = new Error("test body failed");
  let test = new Test("failing test", () => {
    throw error;
  });

  let result = await test.run();

  t.assert(result.status === 'failed');
  t.assert(result.error === error);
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
