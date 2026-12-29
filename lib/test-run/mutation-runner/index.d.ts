import type { Output, RunResult, TestNodeResult } from "../../reporters.js";

export class MutationRunner {
  static init(config?: MutationRunnerConfig): Promise<MutationRunner>;

  constructor(config?: MutationRunnerConfig);

  run(): Promise<MutationRunResult | InvalidCasesResult>;
}

export interface MutationRunnerConfig {
  rootDir?: string;
  casesText?: string;
  setupFile?: string | null;
  testTimeout?: number;
  fileLoadTimeout?: number;
  output?: Output;
}

export interface MutationRunResult {
  readonly success: boolean;
  baselineRunResult: RunResult;
  mutationCaseResults: MutationCaseResult[];
}

export interface InvalidCasesResult {
  success: false;
  baselineRunResult?: undefined;
  mutationCaseResults?: undefined;
}

export interface MutationCaseResult {
  case: MutationCase;
  runResult: RunResult;
  readonly success: boolean;
  readonly mutatedFiles: MutatedFile[];
  readonly testFiles: MutationTestFile[];
}

export interface MutationCase {
  title: string;
  mutations: Mutation[];
  tests: MutationCaseTests[];
  sourceOverrides: Record<string, string>;
}

export interface Mutation {
  file: string;
  search: string;
  replace: string;
}

export interface MutationCaseTests {
  file: string;
  names: string[];
}

export interface MutatedFile {
  file: string;
  isLoaded: boolean;
}

export interface MutationTestFile {
  file: string;
  results: TestNodeResult[];
  listedTests: ListedTest[];
}

export interface ListedTest {
  name: string;
  results: TestNodeResult[];
  hasFailed: boolean;
}
