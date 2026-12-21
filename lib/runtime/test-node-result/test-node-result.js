import { AssertionFailureSerializer } from "#assertions/failures/index";

export let Statuses = {
  passed: 'passed',
  failed: 'failed',
  skipped: 'skipped',
};

export function passed(node, { duration }) {
  return buildResult({ node, status: Statuses.passed, duration });
}

export function failed(node, { errors=[], duration }) {
  let serializedErrors = errors.map(error => AssertionFailureSerializer.serializeErrorWithFailure(error));
  return buildResult({ node, status: Statuses.failed, errors: serializedErrors, duration });
}

export function skipped(node) {
  return buildResult({ node, status: Statuses.skipped, duration: 0 });
}

export function isPassed(result) {
  return result.status === Statuses.passed;
}

export function isFailed(result) {
  return result.status === Statuses.failed;
}

export function isSkipped(result) {
  return result.status === Statuses.skipped;
}

function buildResult({ node, status, errors=[], duration }) {
  return { node, status, errors, duration };
}
