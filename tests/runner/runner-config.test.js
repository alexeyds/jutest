import path from "path";
import { PassThrough } from "stream";
import { jutest } from "jutest";
import { Output } from "#reporters/output";
import { progressReporterPreset } from "#reporters/presets";
import { RunnerConfig } from "#runner/runner-config";

jutest.describe("RunnerConfig", s => {
  s.describe("constructor", s => {
    s.test("sets defaults", t => {
      let config = new RunnerConfig();

      t.equal(config.rootDir, process.cwd());
      t.same(config.locationsToRun, []);
      t.same(config.includeTestFilePatterns, ['*.{test,spec}.*']);
      t.same(config.excludeTestPaths, ['node_modules']);
      t.equal(config.defaultTimeout, 5000);
      t.equal(config.runCommand, 'jutest');
      t.equal(config.output instanceof Output, true);
      t.equal(config.reporters, progressReporterPreset);
    });

    s.test("uses defaults for undefined params", t => {
      let config = new RunnerConfig({ defaultTimeout: undefined });
      t.equal(config.defaultTimeout, 5000);
    });

    s.test("resolves root directory to absolute path", t => {
      let config = new RunnerConfig({ rootDir: 'project' });
      t.equal(config.rootDir, path.join(process.cwd(), 'project'));
    });
  });

  s.describe("#runManifestConfig", s => {
    s.test("returns params for discovering test files", t => {
      let params = {
        rootDir: '/project',
        locationsToRun: ['tests'],
        includeTestFilePatterns: ['*.check.js'],
        excludeTestPaths: ['fixtures'],
      };

      t.same(new RunnerConfig(params).runManifestConfig, params);
    });
  });

  s.describe("#runtimeConfig", s => {
    s.test("returns params for running tests", t => {
      let config = new RunnerConfig({ defaultTimeout: 100 });
      t.same(config.runtimeConfig, { defaultTimeout: 100 });
    });

    s.test("can be passed between workers", t => {
      let { runtimeConfig } = new RunnerConfig();
      t.same(structuredClone(runtimeConfig), runtimeConfig);
    });
  });

  s.describe("#reporterContext", s => {
    s.test("returns details shared between reporters", t => {
      let output = new Output(new PassThrough());
      let { reporterContext } = new RunnerConfig({ rootDir: '/project', runCommand: 'bin/test', output });

      t.same(Object.keys(reporterContext).sort(), ['output', 'rootDir', 'runCommand']);
      t.equal(reporterContext.output, output);
      t.equal(reporterContext.rootDir, '/project');
      t.equal(reporterContext.runCommand, 'bin/test');
    });
  });
});
