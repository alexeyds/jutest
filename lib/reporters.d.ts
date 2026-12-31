import type { Tags, TagValue } from "./main.js";

export interface Reporter {
  onRunStart?(runManifest: RunManifest): void | Promise<void>;
  onTestPlanUpdate?(testTree: TestTree): void | Promise<void>;
  onTestNodeStart?(node: TestNode, testTree: TestTree): void | Promise<void>;
  onTestNodeEnd?(nodeResult: TestNodeResult, testTree: TestTree): void | Promise<void>;
  onError?(runtimeError: RuntimeError): void | Promise<void>;
  onRunEnd?(runResult: RunResult): void | Promise<void>;
}

export type ReporterClass<Options = any> = new (context: ReporterContext, options: Options) => Reporter;
export type ReporterDefinition = ReporterClass | readonly [reporterClass: ReporterClass, options?: any];

export interface ReporterContext {
  output: Output;
  rootDir: string;
  runCommand: string;
  verbose: boolean;
}

export interface Output {
  write(text: string): void;
  style(format: string | string[], text: string): string;
}

export class ProgressReporter implements Reporter {
  constructor(context: ReporterContext);
  onTestNodeEnd(nodeResult: TestNodeResult): void;
  onRunEnd(runResult: RunResult): void;
}

export class SkippedTestsReporter implements Reporter {
  constructor(context: ReporterContext);
  onRunEnd(runResult: RunResult): void;
}

export class FailedTestsReporter implements Reporter {
  constructor(context: ReporterContext);
  onRunEnd(runResult: RunResult): Promise<void>;
}

export class RunErrorsReporter implements Reporter {
  constructor(context: ReporterContext);
  onRunEnd(runResult: RunResult): Promise<void>;
}

export class SummaryReporter implements Reporter {
  constructor(context: ReporterContext);
  onRunStart(runManifest: RunManifest): void;
  onRunEnd(runResult: RunResult): void;
}

export class RerunnableLocationsReporter implements Reporter {
  constructor(context: ReporterContext);
  onRunEnd(runResult: RunResult): void;
}

export namespace reporterPresets {
  let progressReporterPreset: ReporterClass[];
}

export interface RunManifest {
  testFiles: TestFile[];
  includeTags: TagFilters;
  excludeTags: TagFilters;
  seed: number | null;
}

export interface TestFile {
  file: string;
  lines: number[];
}

export type TagFilters = Record<string, TagValue | readonly TagValue[]>;

export interface RunResult {
  success: boolean;
  duration: number;
  testCounts: TestCounts;
  testTree: TestTree;
  nodeResults: Record<string, TestNodeResult>;
  testResults: Record<string, TestNodeResult>;
  errors: RuntimeError[];
  fileLoadDurations: Record<string, number>;
  loadedSourceOverrides: string[];
}

export interface TestCounts {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  notRun: number;
}

export interface TestTree {
  rootIds: string[];
  childIds: Record<string, string[]>;
  nodes: Record<string, TestNode>;
}

export interface TestNode {
  type: 'file' | 'suite' | 'test';
  id: string;
  parentId: string | null;
  name: string;
  names: string[];
  fullName: string;
  tags: Tags;
  location: SourceLocation | null;
}

export interface SourceLocation {
  file: string;
  line: number;
  column: number;
}

export interface TestNodeResult {
  node: TestNode;
  status: 'passed' | 'failed' | 'skipped';
  errors: SerializedError[];
  duration: number;
}

export interface RuntimeError {
  title: string;
  error: SerializedError | null;
}

export interface SerializedError {
  message: string;
  header: string;
  stack: string | null;
  assertionFailure: SerializedAssertionFailure | null;
}

export type SerializedAssertionFailure =
  | SerializedComparisonFailure
  | SerializedErrorMismatchFailure
  | SerializedTimeoutFailure
  | SerializedMessageFailure;

export interface SerializedComparisonFailure {
  kind: 'comparison';
  operator: string;
  negated: boolean;
  actual: string;
  expected: string;
}

export interface SerializedErrorMismatchFailure {
  kind: 'error-mismatch';
  operator: string;
  wasErrorThrown: boolean;
  actual: SerializedError | null;
  expected: string;
}

export interface SerializedTimeoutFailure {
  kind: 'timeout';
  operator: string;
  timeout: number;
  lastError: SerializedError | null;
}

export interface SerializedMessageFailure {
  kind: 'message';
  operator: string;
  message: string | null;
}
