import path from "path";
import { Output } from "#reporters/output";

export class ExampleRunnerConfig {
  constructor({
    rootDir=process.cwd(),
    locations=['.'],
    includeFilePatterns=['*.example.*'],
    excludePaths=['node_modules'],
    words=[],
    setupFile=null,
    output=Output.stderr(),
  }={}) {
    this.rootDir = path.resolve(rootDir);
    this.locations = locations;
    this.includeFilePatterns = includeFilePatterns;
    this.excludePaths = excludePaths;
    this.words = words;
    this.setupFile = setupFile === null ? null : path.resolve(this.rootDir, setupFile);
    this.output = output;
  }
}
