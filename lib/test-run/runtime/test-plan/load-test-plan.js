import { jutest } from "jutest";
import { Jutest } from "#jutest/index";
import { originalTimers } from "#utils/original-timers";
import { loadTestFile } from "./load-test-file.js";
import { TestPlan } from "./test-plan.js";

export async function loadTestPlan({ runManifest, onLoadStart=() => {}, onLoadError }) {
  let testPlan = new TestPlan();
  let fileLoadDurations = {};

  for (let { file } of runManifest.testFiles) {
    onLoadStart(file);

    let startedAt = originalTimers.now();

    try {
      testPlan.merge(await loadTestFile(file, Jutest.declarationCollector(jutest)));
    } catch(error) {
      onLoadError(file, error);
    } finally {
      fileLoadDurations[file] = originalTimers.now() - startedAt;
    }
  }

  return { testPlan, fileLoadDurations };
}
