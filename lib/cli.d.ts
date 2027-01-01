import type { Output, ReporterDefinition, TagFilters } from "./reporters.js";

export function runCli(options?: RunCliOptions): Promise<void>;
export function runMutationsCli(options?: RunMutationsCliOptions): Promise<void>;
export function runScenariosCli(options?: RunScenariosCliOptions): Promise<void>;

export interface RunCliOptions {
  args?: string[];
  rootDir?: string;
  locations?: readonly string[];
  includeFilePatterns?: readonly string[];
  excludePaths?: readonly string[];
  includeTags?: TagFilters;
  excludeTags?: TagFilters;
  order?: 'random' | 'defined';
  seed?: number;
  setupFile?: string | null;
  testTimeout?: number;
  fileLoadTimeout?: number;
  verbose?: boolean;
  runCommand?: string;
  output?: Output;
  reporters?: readonly ReporterDefinition[];
}

export interface RunMutationsCliOptions {
  args?: string[];
  locations?: readonly string[];
  includeFilePatterns?: readonly string[];
  excludePaths?: readonly string[];
  verbose?: boolean;
  runCommand?: string;
  testRunnerConfig?: MutationTestRunnerConfig;
}

export type MutationTestRunnerConfig = Omit<RunCliOptions, 'args' | 'locations' | 'verbose'>;

export interface RunScenariosCliOptions {
  args?: string[];
  rootDir?: string;
  locations?: readonly string[];
  includeFilePatterns?: readonly string[];
  excludePaths?: readonly string[];
  setupFile?: string | null;
  runCommand?: string;
  output?: Output;
}
