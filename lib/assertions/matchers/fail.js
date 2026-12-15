import { AssertionFailure } from "#assertions/failures/index";

export let fail = {
  name: 'fail',
  isAsync: false,
  run: message => ({
    passed: false,
    failure: AssertionFailure.message({ operator: 'fail', message }),
  }),
};
