import { jutest } from "jutest";
import { loadTestFile } from "./load-test-file.js";
import { TestPlan } from "./test-plan.js";

export async function loadTestPlan({ runManifest, onLoadError }) {
  let testPlan = new TestPlan();

  for (let file of runManifest.testFiles) {
    try {
      testPlan.merge(await loadTestFile(file, jutest.declarationCollector));
    } catch(error) {
      onLoadError(file, error);
    }
  }

  return testPlan;
}
