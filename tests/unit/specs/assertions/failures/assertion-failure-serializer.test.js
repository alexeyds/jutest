import { jutest } from "jutest-stable";
import { serializeError } from "#utils/serialize-error";
import { AssertionFailure, AssertionFailedError, AssertionFailureSerializer } from "#assertions/failures/index";

let { serializeErrorWithFailure, serializeFailure, describeValue } = AssertionFailureSerializer;

class ValidationError extends Error {}

let comparisonFailure = AssertionFailure.comparison({ operator: 'same', actual: 1, expected: '1' });

jutest.describe("AssertionFailureSerializer", s => {
  s.describe("::serializeErrorWithFailure", s => {
    s.test("serializes errors without assertion failure", t => {
      let error = new TypeError("oops");

      t.same(serializeErrorWithFailure(error), { ...serializeError(error), assertionFailure: null });
    });

    s.test("serializes thrown values that are not errors", t => {
      t.same(serializeErrorWithFailure("oops"), { message: "oops", header: "oops", stack: null, assertionFailure: null });
    });

    s.test("adds serialized failure to assertion failed errors", t => {
      let error = new AssertionFailedError({ failure: comparisonFailure });

      t.same(serializeErrorWithFailure(error), { ...serializeError(error), assertionFailure: serializeFailure(comparisonFailure) });
    });

    s.test("keeps assertion failure summary in header", t => {
      let { header } = serializeErrorWithFailure(new AssertionFailedError({ failure: comparisonFailure }));

      t.equal(header, "AssertionFailedError: same assertion failed");
    });

    s.test("builds result that can be passed between workers", t => {
      let serializedError = serializeErrorWithFailure(new AssertionFailedError({ failure: comparisonFailure }));

      t.same(structuredClone(serializedError), serializedError);
    });
  });


  s.describe("::serializeFailure", s => {
    s.test("describes actual and expected values of comparison failures", t => {
      t.same(serializeFailure(comparisonFailure), {
        kind: AssertionFailure.Kinds.Comparison,
        operator: 'same',
        negated: false,
        actual: "1",
        expected: "'1'",
      });
    });

    s.test("describes expected error of error mismatch failures without thrown error", t => {
      let failure = AssertionFailure.errorMismatch({ operator: 'throws', wasErrorThrown: false, actual: undefined, expected: ValidationError });

      t.same(serializeFailure(failure), {
        kind: AssertionFailure.Kinds.ErrorMismatch,
        operator: 'throws',
        wasErrorThrown: false,
        actual: null,
        expected: "[class ValidationError extends Error]",
      });
    });

    s.test("serializes thrown error of error mismatch failures", t => {
      let error = new TypeError("oops");
      let failure = AssertionFailure.errorMismatch({ operator: 'rejects', wasErrorThrown: true, actual: error, expected: /other/ });

      t.same(serializeFailure(failure), {
        kind: AssertionFailure.Kinds.ErrorMismatch,
        operator: 'rejects',
        wasErrorThrown: true,
        actual: serializeErrorWithFailure(error),
        expected: "/other/",
      });
    });

    s.test("serializes last error of timeout failures with its assertion failure", t => {
      let lastError = new AssertionFailedError({ failure: comparisonFailure });
      let failure = AssertionFailure.timeout({ operator: 'passesEventually', timeout: 1000, lastError });

      t.same(serializeFailure(failure), {
        kind: AssertionFailure.Kinds.Timeout,
        operator: 'passesEventually',
        timeout: 1000,
        lastError: serializeErrorWithFailure(lastError),
      });
    });

    s.test("uses null last error for timeout failures without last error", t => {
      let failure = AssertionFailure.timeout({ operator: 'passesEventually', timeout: 1000, lastError: undefined });

      t.equal(serializeFailure(failure).lastError, null);
    });

    s.test("keeps message of message failures", t => {
      let failure = AssertionFailure.message({ operator: 'fail', message: 'not implemented' });

      t.same(serializeFailure(failure), { kind: AssertionFailure.Kinds.Message, operator: 'fail', message: 'not implemented' });
    });

    s.test("uses null message for message failures without message", t => {
      let failure = AssertionFailure.message({ operator: 'fail', message: undefined });

      t.equal(serializeFailure(failure).message, null);
    });

    s.test("keeps only kind and operator of unknown failures", t => {
      let failure = new AssertionFailure({ kind: 'custom', operator: 'isValid', details: () => {} });

      t.same(serializeFailure(failure), { kind: 'custom', operator: 'isValid' });
    });
  });


  s.describe("::describeValue", s => {
    s.test("describes primitives", t => {
      t.equal(describeValue(1), "1");
      t.equal(describeValue(-0), "-0");
      t.equal(describeValue(NaN), "NaN");
      t.equal(describeValue(null), "null");
      t.equal(describeValue(undefined), "undefined");
      t.equal(describeValue(Symbol("id")), "Symbol(id)");
    });

    s.test("quotes single line strings to distinguish them from other types", t => {
      t.equal(describeValue("1"), "'1'");
    });

    s.test("keeps multiline strings as is", t => {
      t.equal(describeValue("first line\nsecond line"), "first line\nsecond line");
    });

    s.test("puts each property on its own line", t => {
      t.equal(describeValue({ a: 1, b: [2] }), "{\n  a: 1,\n  b: [\n    2\n  ]\n}");
    });

    s.test("sorts object keys", t => {
      t.equal(describeValue({ b: 1, a: 2 }), describeValue({ a: 2, b: 1 }));
    });

    s.test("sorts map and set entries", t => {
      t.equal(describeValue(new Set([3, 1])), describeValue(new Set([1, 3])));
      t.equal(describeValue(new Map([['b', 1], ['a', 2]])), describeValue(new Map([['a', 2], ['b', 1]])));
    });

    s.test("describes values nested deeper than default inspect depth", t => {
      let description = describeValue({ first: { second: { third: { fourth: 'deep' } } } });

      t.includes(description, "fourth: 'deep'");
      t.excludes(description, "[Object]");
    });

    s.test("includes class names", t => {
      class User {
        name = 'John';
      }

      t.match(describeValue(new User()), /^User \{/);
    });

    s.test("describes circular references", t => {
      let user = { name: 'John' };
      user.self = user;

      t.includes(describeValue(user), "[Circular *1]");
    });

    s.test("truncates long arrays", t => {
      let description = describeValue(Array.from({ length: 150 }, (_, index) => index));

      t.includes(description, "... 50 more items");
    });

    s.test("does not include colors", t => {
      t.excludes(describeValue({ a: 1, b: 'text' }), "\u001b[");
    });
  });
});
