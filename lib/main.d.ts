import type { AssertionsFromMatchers, ExpectedError, Matcher } from "./assertions.js";

export let jutest: Jutest;

export interface Jutest<Assigns = any> extends Describe<Assigns>, SpecDeclarationAPI<Assigns> {
  configureNewInstance: <InstanceAssigns = Assigns>(
    configure: (instanceApi: ScopeDeclarationAPI<InstanceAssigns>) => void,
  ) => Jutest<InstanceAssigns>;
}

export interface SuiteAPI<Assigns = any> extends SpecDeclarationAPI<Assigns>, ScopeDeclarationAPI<Assigns> {}

export interface SpecDeclarationAPI<Assigns = any> {
  test: Test<Assigns>;
  xtest: DeclareTest<Assigns>;
  describe: Describe<Assigns>;
  xdescribe: DeclareSuite<Assigns>;
}

export interface ScopeDeclarationAPI<Assigns = any> {
  addName: (name: string) => void;
  addTags: (tags: Tags) => void;
  extendAssertions: (matchers: readonly Matcher[]) => void;
  setup: (setupFunction: SetupFunction<Assigns>) => void;
  teardown: (teardownFunction: TeardownFunction<Assigns>) => void;
  assertBeforeTest: (assertion: TestBody<Assigns>) => void;
  assertAfterTest: (assertion: TestBody<Assigns>) => void;
}

export interface Test<Assigns = any> extends DeclareTest<Assigns> {
  skip: DeclareTest<Assigns>;
}

export interface Describe<Assigns = any> extends DeclareSuite<Assigns> {
  skip: DeclareSuite<Assigns>;
}

export interface DeclareTest<Assigns = any> {
  (name: string, body?: TestBody<Assigns>): void;
  (name: string, tags: Tags, body?: TestBody<Assigns>): void;
  (tags: Tags, body?: TestBody<Assigns>): void;
  (body?: TestBody<Assigns>): void;
}

export interface DeclareSuite<Assigns = any> {
  <SuiteAssigns = Assigns>(name: string, body?: SuiteBody<SuiteAssigns>): void;
  <SuiteAssigns = Assigns>(name: string, tags: Tags, body?: SuiteBody<SuiteAssigns>): void;
  <SuiteAssigns = Assigns>(tags: Tags, body?: SuiteBody<SuiteAssigns>): void;
  <SuiteAssigns = Assigns>(body?: SuiteBody<SuiteAssigns>): void;
}

export type SuiteBody<Assigns = any> = (suiteApi: SuiteAPI<Assigns>) => unknown;
export type TestBody<Assigns = any> = (assertions: Assertions, assigns: Assigns) => unknown;
export type SetupFunction<Assigns = any> = (assigns: Assigns, context: SetupContext) => unknown;
export type TeardownFunction<Assigns = any> = (assigns: Assigns, context: TeardownContext) => unknown;

export interface SetupContext {
  tags: Tags;
  onCleanup: (cleanup: () => unknown) => void;
}

export interface TeardownContext {
  tags: Tags;
}

export type Tags = ReservedTags & { [name: string]: TagValue };
export type TagValue = string | number | boolean;

export interface ReservedTags {
  timeout?: number;
  skip?: boolean;
}

export interface Assertions {
  assert: (actual: unknown) => void;
  refute: (actual: unknown) => void;
  equal: (actual: unknown, expected: unknown) => void;
  notEqual: (actual: unknown, expected: unknown) => void;
  same: (actual: unknown, expected: unknown) => void;
  notSame: (actual: unknown, expected: unknown) => void;
  includes: (actual: string | object, expected: unknown) => void;
  excludes: (actual: string | object, expected: unknown) => void;
  match: (actual: string, pattern: RegExp) => void;
  doesNotMatch: (actual: string, pattern: RegExp) => void;
  throws: (func: () => unknown, expected?: ExpectedError) => void;
  fail: (message?: string) => never;
  async: AsyncAssertions;
  extend<CustomMatcher extends Matcher>(matchers: readonly CustomMatcher[]): this & AssertionsFromMatchers<CustomMatcher>;
}

export interface AsyncAssertions {
  rejects: (promiseOrFunc: PromiseLike<unknown> | (() => unknown), expected?: ExpectedError) => Promise<void>;
  passesEventually: (func: () => unknown, options?: PassesEventuallyOptions) => Promise<void>;
}

export interface PassesEventuallyOptions {
  timeout?: number;
  interval?: number;
}
