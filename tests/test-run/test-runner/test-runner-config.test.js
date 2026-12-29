import path from "path";
import { PassThrough } from "stream";
import { jutest } from "jutest-stable";
import { Output } from "#reporters/output";
import { progressReporterPreset } from "#reporters/presets";
import { TestRunnerConfig } from "#test-run/test-runner/test-runner-config";

let threeFiles = ['/project/a.js', '/project/b.js', '/project/c.js'].map(file => ({ file, lines: [] }));

function buildRunManifest(files, config) {
  return new TestRunnerConfig({ rootDir: '/project', order: 'defined', ...config }).buildRunManifest(files);
}

jutest.describe("TestRunnerConfig", s => {
  s.describe("constructor", s => {
    s.test("sets defaults", t => {
      let config = new TestRunnerConfig();

      t.equal(config.rootDir, process.cwd());
      t.same(config.locations, []);
      t.same(config.includeFilePatterns, ['*.{test,spec}.*']);
      t.same(config.excludePaths, ['node_modules']);
      t.same(config.includeTags, {});
      t.same(config.excludeTags, {});
      t.equal(config.order, 'random');
      t.equal(Number.isInteger(config.seed), true);
      t.equal(config.testTimeout, 5000);
      t.equal(config.fileLoadTimeout, 30_000);
      t.equal(config.setupFile, null);
      t.equal(config.runCommand, 'jutest');
      t.equal(config.output instanceof Output, true);
      t.equal(config.reporters, progressReporterPreset);
    });

    s.test("uses defaults for undefined params", t => {
      let config = new TestRunnerConfig({ testTimeout: undefined });
      t.equal(config.testTimeout, 5000);
    });

    s.test("resolves root directory to absolute path", t => {
      let config = new TestRunnerConfig({ rootDir: 'project' });
      t.equal(config.rootDir, path.join(process.cwd(), 'project'));
    });

    s.test("resolves setup file from root directory", t => {
      let config = new TestRunnerConfig({ rootDir: '/project', setupFile: 'tests/setup.js' });
      t.equal(config.setupFile, '/project/tests/setup.js');
    });

    s.test("only keeps seed when tests run in random order", t => {
      t.equal(new TestRunnerConfig({ order: 'random', seed: 123 }).seed, 123);
      t.equal(new TestRunnerConfig({ order: 'defined', seed: 123 }).seed, null);
    });
  });

  s.describe("#runtimeConfig", s => {
    s.test("returns params for running tests", t => {
      let params = { setupFile: '/project/setup.js', testTimeout: 100, fileLoadTimeout: 200 };
      t.same(new TestRunnerConfig(params).runtimeConfig, params);
    });

    s.test("can be passed between workers", t => {
      let { runtimeConfig } = new TestRunnerConfig();
      t.same(structuredClone(runtimeConfig), runtimeConfig);
    });
  });

  s.describe("#reporterContext", s => {
    s.test("returns details shared between reporters", t => {
      let output = new Output(new PassThrough());
      let { reporterContext } = new TestRunnerConfig({ rootDir: '/project', runCommand: 'bin/test', output });

      t.same(Object.keys(reporterContext).sort(), ['output', 'rootDir', 'runCommand']);
      t.equal(reporterContext.output, output);
      t.equal(reporterContext.rootDir, '/project');
      t.equal(reporterContext.runCommand, 'bin/test');
    });
  });

  s.describe("#buildRunManifest", s => {
    s.test("lists given files", t => {
      let { testFiles, testLines } = buildRunManifest([{ file: '/project/a.js', lines: [] }]);

      t.same(testFiles, ['/project/a.js']);
      t.same(testLines, {});
    });

    s.test("includes line numbers of files that have them", t => {
      let { testFiles, testLines } = buildRunManifest([
        { file: '/project/a.js', lines: [4, 12] },
        { file: '/project/b.js', lines: [] },
      ]);

      t.same(testFiles, ['/project/a.js', '/project/b.js']);
      t.same(testLines, { '/project/a.js': [4, 12] });
    });

    s.test("includes configured tags", t => {
      let { includeTags, excludeTags } = buildRunManifest([], { includeTags: { api: true }, excludeTags: { slow: true } });

      t.same(includeTags, { api: true });
      t.same(excludeTags, { slow: true });
    });

    s.test("keeps order of files unless it's random", t => {
      let { testFiles, seed } = buildRunManifest(threeFiles, { order: 'defined' });

      t.same(testFiles, ['/project/a.js', '/project/b.js', '/project/c.js']);
      t.equal(seed, null);
    });

    s.test("shuffles files by seed", t => {
      let orders = new Set();

      for (let seed = 0; seed < 50; seed++) {
        let runManifest = buildRunManifest(threeFiles, { order: 'random', seed });

        t.equal(runManifest.seed, seed);
        t.same(runManifest.testFiles.toSorted(), ['/project/a.js', '/project/b.js', '/project/c.js']);
        orders.add(runManifest.testFiles.join());
      }

      t.equal(orders.size, 6);
    });

    s.test("doesn't depend on project's location when shuffling", t => {
      let { testFiles } = buildRunManifest(threeFiles, { order: 'random', seed: 1 });
      let movedFiles = threeFiles.map(({ file, lines }) => ({ file: `/moved${file}`, lines }));
      let movedManifest = buildRunManifest(movedFiles, { rootDir: '/moved/project', order: 'random', seed: 1 });

      t.same(movedManifest.testFiles, testFiles.map(file => `/moved${file}`));
    });
  });
});
