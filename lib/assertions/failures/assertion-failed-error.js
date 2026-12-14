export class AssertionFailedError extends Error {
  constructor(failure) {
    super();
    this.failure = failure;
  }
}
