import { SpecScope } from "#jutest/spec-scope/index";

let SpecTypes = {
  test: 'test',
  suite: 'suite',
};

let UNNAMED_TEST_NAME = '(unnamed)';

export class Spec {
  static Types = SpecTypes;

  static test(params) {
    return Spec.#declare(SpecTypes.test, { ...params, name: params.name || UNNAMED_TEST_NAME });
  }

  static suite(params) {
    return Spec.#declare(SpecTypes.suite, params);
  }

  static #declare(type, { name, tags, body=null, callSite, scope=SpecScope.empty() }) {
    return new Spec({ type, body, callSite, scope: scope.extend(SpecScope.named(name, tags)) });
  }

  constructor({ type, scope, body, callSite }) {
    this.type = type;
    this.scope = scope;
    this.body = body;
    this.callSite = callSite;
  }

  get name() {
    return this.scope.name;
  }

  updateScope(update) {
    return new Spec({
      type: this.type,
      scope: update(this.scope),
      body: this.body,
      callSite: this.callSite,
    });
  }

  isTest() {
    return this.type === SpecTypes.test;
  }

  isSuite() {
    return this.type === SpecTypes.suite;
  }
}
