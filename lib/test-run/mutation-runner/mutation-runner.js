import { MutationRunnerConfig } from "./mutation-runner-config.js";

export class MutationRunner {
  static async init(config) {
    return new MutationRunner(config);
  }

  constructor(config) {
    this.config = new MutationRunnerConfig(config);
  }

  async run() {
    return { success: false };
  }
}
