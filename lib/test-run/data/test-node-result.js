import { AssertionFailureSerializer } from "#assertions/failures/index";

let Statuses = {
  passed: 'passed',
  failed: 'failed',
  skipped: 'skipped',
};

export let TestNodeResult = {
  Statuses,

  passed(node, { duration }) {
    return buildResult({ node, status: Statuses.passed, duration });
  },

  failed(node, { errors=[], duration }) {
    let serializedErrors = errors.map(error => AssertionFailureSerializer.serializeErrorWithFailure(error));
    return buildResult({ node, status: Statuses.failed, errors: serializedErrors, duration });
  },

  skipped(node) {
    return buildResult({ node, status: Statuses.skipped, duration: 0 });
  },

  isPassed(result) {
    return result.status === Statuses.passed;
  },

  isFailed(result) {
    return result.status === Statuses.failed;
  },

  isSkipped(result) {
    return result.status === Statuses.skipped;
  },
};

function buildResult({ node, status, errors=[], duration }) {
  return { node, status, errors, duration };
}
