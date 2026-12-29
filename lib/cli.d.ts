import type { Output, ReporterDefinition, TagFilters } from "./reporters.js";

export function runCli(options?: RunCliOptions): Promise<void>;
export function runMutationsCli(options?: RunMutationsCliOptions): Promise<void>;

export interface RunCliOptions {
  args?: string[];
  rootDir?: string;
  locations?: readonly string[];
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

export interface RunMutationsCliOptions {
  args?: string[];
  input?: CliInput;
  rootDir?: string;
  casesText?: string;
  setupFile?: string | null;
  testTimeout?: number;
  fileLoadTimeout?: number;
  runCommand?: string;
  output?: Output;
}

export interface CliInput extends AsyncIterable<string | Uint8Array> {
  isTTY?: boolean;
}
