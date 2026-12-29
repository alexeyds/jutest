import type { MutationRunnerConfig } from "./test-run/mutation-runner/index.js";
import type { RunnerConfig } from "./test-run/test-runner/index.js";

export function runCli(options?: RunCliOptions): Promise<void>;
export function runMutationsCli(options?: RunMutationsCliOptions): Promise<void>;

export interface RunCliOptions extends RunnerConfig {
  args?: string[];
}

export interface RunMutationsCliOptions extends MutationRunnerConfig {
  args?: string[];
  input?: CliInput;
  runCommand?: string;
}

export interface CliInput extends AsyncIterable<string | Uint8Array> {
  isTTY?: boolean;
}
