export interface Matcher {
  name: string;
  isAsync: boolean;
  run: (...args: any[]) => MatcherResult | Promise<MatcherResult>;
}

export interface MatcherResult {
  passed: boolean;
  failure: AssertionFailure | null;
}

export type AssertionsFromMatchers<CustomMatcher extends Matcher> = SyncAssertionsFromMatchers<CustomMatcher> & {
  async: AsyncAssertionsFromMatchers<CustomMatcher>;
};

export type SyncAssertionsFromMatchers<CustomMatcher extends Matcher> = {
  [Current in CustomMatcher as Current["isAsync"] extends true ? never : Current["name"]]: (
    ...args: Parameters<Current["run"]>
  ) => void;
};

export type AsyncAssertionsFromMatchers<CustomMatcher extends Matcher> = {
  [Current in CustomMatcher as Current["isAsync"] extends false ? never : Current["name"]]: (
    ...args: Parameters<Current["run"]>
  ) => Promise<void>;
};

export class ComparisonMatcher<Name extends string = string, Args extends any[] = any[]> {
  readonly name: Name;
  readonly isAsync: false;

  constructor(name: Name, options: ComparisonMatcherOptions<Args>);

  run(...args: Args): MatcherResult;
  negate<NegatedName extends string>(name: NegatedName): ComparisonMatcher<NegatedName, Args>;
}

export interface ComparisonMatcherOptions<Args extends any[] = any[]> {
  compare: (...args: Args) => unknown;
  describe?: (...args: Args) => { actual: unknown; expected: unknown };
  negated?: boolean;
}

export class ErrorMatcher<Name extends string = string, Expected = any, IsAsync extends boolean = false> {
  static async<Name extends string, Expected = any>(
    name: Name,
    options: { match: ErrorMatch<Expected> },
  ): ErrorMatcher<Name, Expected, true>;

  readonly name: Name;
  readonly isAsync: IsAsync;

  constructor(name: Name, options: { match: ErrorMatch<Expected>; isAsync?: IsAsync });

  run(
    subject: IsAsync extends true ? PromiseLike<unknown> | (() => unknown) : () => unknown,
    expected?: Expected,
  ): IsAsync extends true ? Promise<MatcherResult> : MatcherResult;
}

export type ErrorMatch<Expected = any> = (error: any, expected: Expected) => unknown;

export type ExpectedError =
  | string
  | RegExp
  | ErrorClass
  | ErrorPredicate
  | object
  | number
  | bigint
  | boolean
  | symbol
  | null;

export type ErrorClass = abstract new (...args: any[]) => unknown;
export type ErrorPredicate = (error: any) => unknown;

export type AssertionFailureKind = 'comparison' | 'error-mismatch' | 'timeout' | 'message';

export interface AssertionFailureAttributes {
  kind: AssertionFailureKind;
  operator: string;
  negated?: boolean;
  wasErrorThrown?: boolean;
  actual?: unknown;
  expected?: unknown;
  timeout?: number;
  lastError?: unknown;
  message?: string;
}

export interface AssertionFailure extends AssertionFailureAttributes {}

export class AssertionFailure {
  static readonly Kinds: {
    readonly Comparison: 'comparison';
    readonly ErrorMismatch: 'error-mismatch';
    readonly Timeout: 'timeout';
    readonly Message: 'message';
  };

  static comparison(attributes: {
    operator: string;
    negated?: boolean;
    actual: unknown;
    expected: unknown;
  }): AssertionFailure;

  static errorMismatch(attributes: {
    operator: string;
    wasErrorThrown: boolean;
    actual?: unknown;
    expected?: unknown;
  }): AssertionFailure;

  static timeout(attributes: { operator: string; timeout: number; lastError?: unknown }): AssertionFailure;
  static message(attributes: { operator: string; message?: string }): AssertionFailure;

  constructor(attributes: AssertionFailureAttributes);
}

export class AssertionFailedError extends Error {
  static isAssertionFailedError(error: unknown): error is AssertionFailedError;

  name: 'AssertionFailedError';
  failure: AssertionFailure;

  constructor(attributes: { failure: AssertionFailure });
}

export class AssertionArgumentError extends TypeError {
  static isAssertionArgumentError(error: unknown): error is AssertionArgumentError;

  name: 'AssertionArgumentError';
}

export namespace predicates {
  function doesErrorMatch(error: unknown, expected?: ExpectedError): boolean;
  function doesInclude(actual: string | object, expected: unknown): boolean;
  function doesMatch(actual: string, pattern: RegExp): boolean;
  function isSame(actual: unknown, expected: unknown): boolean;
}
