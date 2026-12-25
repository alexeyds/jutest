import { jutest } from "jutest";
import { Jutest } from "#jutest/index";
import { loadTestFile } from "./load-test-file.js";
import { TestPlan } from "./test-plan.js";

export async function loadTestPlan({ runManifest, onLoadStart=() => {}, onLoadError }) {
  let testPlan = new TestPlan();
  let fileLoadDurations = {};

  for (let file of runManifest.testFiles) {
    onLoadStart(file);

    let startedAt = performance.now();

    try {
      testPlan.merge(await loadTestFile(file, Jutest.declarationCollector(jutest)));
    } catch(error) {
      onLoadError(file, error);
    } finally {
      fileLoadDurations[file] = performance.now() - startedAt;
    }
  }

  return { testPlan, fileLoadDurations };
}
