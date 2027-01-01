import { runCli } from "jutest/cli";
import { withGeneratedTestFiles } from "../support/generate-test-files.js";

class BenchmarkReporter {
  #output;
  #title;

  constructor({ output }, { title }) {
    this.#output = output;
    this.#title = title;
  }

  onRunEnd({ success, duration, testCounts }) {
    let durationPerTest = duration / testCounts.total;
    let result = success ? `${duration.toFixed(0)}ms, ${durationPerTest.toFixed(2)}ms per test` : "run failed";

    this.#output.write(`  ${this.#title.padEnd(28)}${result}\n`);
  }
}

async function measure({ fileCount, testsPerFile }) {
  let title = `${fileCount * testsPerFile} tests, ${fileCount} ${fileCount === 1 ? "file" : "files"}:`;

  await withGeneratedTestFiles({ fileCount, testsPerFile }, rootDir => runCli({
    args: [],
    locations: ["tests"],
    rootDir,
    reporters: [[BenchmarkReporter, { title }]],
  }));
}

console.error("Time per test shouldn't grow with the number of tests\n");

console.error("More tests in one file");
await measure({ fileCount: 1, testsPerFile: 500 });
await measure({ fileCount: 1, testsPerFile: 1000 });
await measure({ fileCount: 1, testsPerFile: 2000 });

console.error("\nMore files with 10 tests");
await measure({ fileCount: 50, testsPerFile: 10 });
await measure({ fileCount: 200, testsPerFile: 10 });
await measure({ fileCount: 800, testsPerFile: 10 });
