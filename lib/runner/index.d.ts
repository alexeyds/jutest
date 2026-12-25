import type { Output, ReporterDefinition, RunResult, TagFilters } from "../reporters.js";

export class Runner {
  static init(config?: RunnerConfig): Promise<Runner>;

  constructor(config?: RunnerConfig);

  run(): Promise<RunResult>;
}

export interface RunnerConfig {
  rootDir?: string;
  locationsToRun?: readonly string[];
  includeTestFilePatterns?: readonly string[];
  excludeTestPaths?: readonly string[];
  includeTags?: TagFilters;
  excludeTags?: TagFilters;
  order?: 'random' | 'defined';
  seed?: number;
  setupFile?: string | null;
  testTimeout?: number;
  fileLoadTimeout?: number;
  runCommand?: string;
  output?: Output;
  reporters?: readonly ReporterDefinition[];
}
