import path from "path";
import { Output } from "#reporters/output";

export class ScenarioRunnerConfig {
  constructor({
    rootDir=process.cwd(),
    locations=['.'],
    includeFilePatterns=['*.scenario.*'],
    excludePaths=['node_modules'],
    filters=[],
    setupFile=null,
    output=Output.stderr(),
  }={}) {
    this.rootDir = path.resolve(rootDir);
    this.locations = locations;
    this.includeFilePatterns = includeFilePatterns;
    this.excludePaths = excludePaths;
    this.filters = filters;
    this.setupFile = setupFile === null ? null : path.resolve(this.rootDir, setupFile);
    this.output = output;
  }
}
